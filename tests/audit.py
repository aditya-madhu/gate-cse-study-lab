"""Run with Python Playwright and Chromium. Uses a private loopback server and disposable browser state."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import threading
import unittest

from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

@contextmanager
def site():
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root))) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield 'http://127.0.0.1:%s/' % server.server_port
        finally:
            server.shutdown()
            worker.join()

class Application(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.url = cls.enterClassContext(site())
        pw = cls.enterClassContext(sync_playwright())
        cls.browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        cls.addClassCleanup(cls.browser.close)
        cls.page = cls.browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
        cls.errors = []
        cls.page.on('pageerror', lambda error: cls.errors.append(str(error)))
        cls.page.on('dialog', lambda dialog: dialog.accept())
        cls.page.route('**/cloud-sync.js*', lambda route: route.abort())
        cls.page.goto(cls.url)
        cls.page.wait_for_selector('.study-hero')
        cls.page.set_default_timeout(4000)

    def setUp(self):
        self.errors.clear()
        self.run_js("state=empty();storageKey=KEY;resetAttempt();setView('dashboard');save()")

    def run_js(self, code):
        return self.page.evaluate('async()=>{'+code+'}')

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def test_01_bank_note(self):
        self.assertEqual(self.run_js("state.library.x={title:'test',subject:'GO Test 1',bank:true,updated:1};return validateState(state).library.x.subject"), 'GO Test 1')

    def test_02_order(self):
        self.assertTrue(self.run_js("""const q=Q[0];ensure(q).attempts=[true,false].map((correct,i)=>({id:String(i),correct,date:'2025-01-0'+(2-i),answer:'A'}));
        state=validateState(state);return latest(q).correct"""))

    def test_03_invalid_mock(self):
        self.assertEqual(self.run_js("""state.mocks.x={started:1e16,deadline:2e16,updated:1,ids:[Q[0].id]};
        return Object.keys(validateState(state).mocks)"""), [])

    def test_04_quota(self):
        self.assertTrue(self.run_js("""const old=state;const set=Storage.prototype.setItem;
        try{Storage.prototype.setItem=()=>{throw Error('quota')};
        await $('restoreFile').onchange({target:{files:[{text:async()=>JSON.stringify({format:FORMAT,questionCount:Q.length,data:empty()})}]}});
        return state===old && /failed/i.test($('toast').textContent)}finally{Storage.prototype.setItem=set}"""))

    def test_05_delayed_file(self):
        self.assertTrue(self.run_js("""const old=state;
        const op=$('restoreFile').onchange({target:{files:[{text:async()=>JSON.stringify({format:FORMAT,questionCount:Q.length,data:empty()})}]}});
        storageKey='test-other';await op;return old===state"""))

    def test_07_notebook(self):
        self.assertTrue(self.run_js("""state.library.x={updated:1,title:'before',type:'Formula',body:'one'};
        setView('library');document.querySelector('[data-note-edit]').click();
        $('noteBody').value='pending';$('noteBody').dispatchEvent(new Event('input',{bubbles:true}));
        render();const preserved=$('noteBody').value==='pending';
        state.library.x={updated:2,deleted:true};$('noteSave').click();
        return preserved && state.library.x.deleted===true"""))

    def test_08_incomplete_bank_retry(self):
        self.assertTrue(self.run_js("""const original=window.fetch;
        let failed=false;
        try{window.fetch=async url=>{const rows=await (await original(url)).json();rows[0].text={};return {ok:true,json:()=>rows}};
        try{await loadBank('ALG')}catch{failed=true}}finally{window.fetch=original}
        return failed && typeof (await loadBank('ALG'))[0].text==='string'"""))

    def test_09_report(self):
        self.assertTrue(self.run_js("""setView('bank');$('goResponses').value='GO1 2026-01-02 1:B:40';await $('goImport').onclick();
        return $('bankDailyActivity').childElementCount>0 && stats(bankQuestions).attempts===1"""))

    def test_10_tasks(self):
        self.assertTrue(self.run_js("""setView('tasks');$('taskAdd').click();$('taskTitle').value='    ';$('taskSubject').value=subjects[0];
        $('taskForm').requestSubmit();return !$('taskTitle').validity.valid && !Object.keys(state.tasks).length"""))

    def test_11_expiry(self):
        self.run_js("""const now=Date.now();state.mocks.x={started:now-3000,deadline:now+200,ids:[Q[0].id],answers:{},review:{},updated:now,label:'trial'};
        setView('mock')""")
        self.page.wait_for_function('state.mocks.x.submitted')
        self.assertEqual(self.page.inner_text('[data-mock-open]'), 'View result')

    def test_12_accessible_names(self):
        self.assertTrue(self.run_js("""return [...document.querySelectorAll('g[data-day]')].every(bar=>{
          const visible=[...bar.querySelectorAll('text')].map(t=>t.textContent).join(' ');
          return bar.getAttribute('aria-label').includes(visible)
        }) && document.querySelectorAll('.subject-progress [role=img]').length===subjects.length &&
        document.querySelector('.study-ring[role=img]')?.hasAttribute('aria-label') &&
        $('themeBtn').getAttribute('aria-label').includes('Theme')"""))
        for view in ['history','bankHistory']:
            self.run_js(f"setView('{view}')")
            self.assertTrue(self.page.get_attribute('#historySubject','aria-label'))

    def test_13_review_contrast(self):
        for theme in ['light','dark']:
            ratio=self.run_js("""state.theme='%s';setView('settings');
              const el=document.createElement('span');el.className='tag review';app.append(el);
              function luminance(color){
                const channels=color.match(/[0-9]+/g).slice(0,3).map(n=>Number(n)/255)
                  .map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);
                return channels.reduce((sum,c,i)=>sum+c*[0.2126,0.7152,0.0722][i],0)
              }
              const style=getComputedStyle(el), a=luminance(style.color), b=luminance(style.backgroundColor);
              return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)""" % theme)
            self.assertGreaterEqual(ratio,4.5)

    def test_16_keyboard(self):
        self.run_js("startSession([ (await loadBank('DE'))[28] ])")
        for selector in ['#bookmarkBtn','#reviewBtn','[data-choice=A]']:
            self.page.focus(selector)
            self.page.keyboard.press('Space')
            self.assertTrue(self.page.evaluate('s=>document.activeElement.matches(s)',selector))

    def test_17_bank_setup(self):
        self.assertTrue(self.run_js("""await loadBank('DE');bankSetup('DE');await new Promise(r=>setTimeout(r));
        $('bankQuery').value='Q012';$('bankQuery').oninput();render();
        return $('bankQuery')?.value==='Q012' && $('bankMatches').textContent.startsWith('1 ')"""))

    def test_18_desktop_icons(self):
        self.page.set_viewport_size({'width':1366,'height':850})
        try:
            self.assertTrue(self.run_js("""return [...document.querySelectorAll('#nav button')].every(b=>
              b.querySelector('svg')?.getBoundingClientRect().width>0 && b.querySelector('svg path').getTotalLength()>0)"""))
        finally:
            self.page.set_viewport_size({'width':390,'height':844})

if __name__=='__main__':
    unittest.main(verbosity=2)
