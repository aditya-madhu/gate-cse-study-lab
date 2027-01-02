"""Responsive and accessibility regression checks. No Google account or persistent user data."""
import os
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright
from audit import site

ROOT = Path(__file__).resolve().parents[1]
SIZES = [(1366, 'light'), (390, 'dark'), (768, 'light')]
SCAN = """async () => {
  const runOnly={type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']};
  const report=await axe.run(document,{runOnly});
  return report.violations.flatMap(v=>v.nodes.map(n=>[v.id, n.target, n.failureSummary]));
}"""
SEED = """() => {
  for(let i=0;i<8;i++){
    const r=ensure(Q[i]);
    r.attempts=[{id:'e'+i,correct:i%3!==0,answer:'C',seconds:30+i*20,
      date:new Date(Date.now()-i*86400000).toISOString(),marks:0,maxMarks:1}];
    r.bookmarked=i%2===0;
  }
  save();
}"""


def verify():
    failures = []
    output = os.getenv('SCREENSHOT_DIR')
    if output:
        Path(output).mkdir(parents=True, exist_ok=True)
    with site() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        page = browser.new_page()
        page.on('pageerror', lambda error: failures.append(str(error)))
        page.route('**/cloud-sync.js*', lambda route: route.abort())
        page.goto(url + 'tests/mobile.html')
        page.click('#run')
        page.wait_for_function("document.querySelector('#run').disabled === false", timeout=180000)
        summary = page.inner_text('#report')
        print(summary, flush=True)
        if 'checks • 0 possible overflows' not in summary:
            failures.append(summary)
        page.goto(url)
        page.wait_for_selector('.study-hero')
        page.add_script_tag(path=str(ROOT/'node_modules/axe-core/axe.min.js'))
        page.evaluate(SEED)
        views = page.eval_on_selector_all('#nav button', 'bs=>bs.map(b=>b.dataset.view)')
        views += ['bankLibrary','bankMistakes','bankHistory','bankBookmarks','bankSetup','bankQuiz']
        for width, theme in SIZES:
            page.set_viewport_size({'width':width,'height':860})
            page.evaluate('(th)=>{state.theme=th;state.bankSession=null}', theme)
            for view in views:
                if view == 'bankSetup':
                    page.evaluate("async()=>{await loadBank('DE');bankSetup('DE')}")
                    page.wait_for_selector('#bankLecture')
                elif view == 'bankQuiz':
                    page.evaluate("async()=>startSession(await loadBank('DE'),false,'Super 1500 · DE')")
                else:
                    page.evaluate('v=>setView(v)', view)
                name = f'{width}-{view}'
                if page.evaluate('document.documentElement.scrollWidth>innerWidth'):
                    failures.append(name + ' overflow')
                if output:
                    page.screenshot(path=str(Path(output)/(name+'.png')))
                for violation in page.evaluate(SCAN):
                    failures.append((name, violation))
            print(f'{width}px • {len(views)} screens • {len(failures)} cumulative issues', flush=True)
        browser.close()
    if failures:
        raise AssertionError(failures)


if __name__ == '__main__':
    verify()
