// Classic scripts share one browser scope. Parse files individually first,
// then lint their shared globals in the same order as the boot loader.
import { Linter } from 'eslint';
import js from '@eslint/js';
import globals from 'globals';
import fs from 'node:fs';
import { Script } from 'node:vm';

const bootstrap = fs.readFileSync('js/app.js', 'utf8');
const names = bootstrap.match(/const scripts=\[([^\]]+)\]/)[1].match(/[a-z-]+/g);
const files = ['app', ...names, 'cloud-sync'].map(name => name + '.js');
const other = fs.readdirSync('js').filter(f => f.endsWith('.js') && !files.includes(f));
if (other.length) throw Error('Unregistered scripts: ' + other.join(', '));

let source = '';
const locations = [];
for (const file of files) {
  const code = fs.readFileSync('js/' + file, 'utf8');
  new Script(code, {filename:file});
  locations.push({file, first:source.split('\n').length});
  source += code + '\n';
}
const issues = new Linter().verify(source, {
  languageOptions: { ecmaVersion:'latest', sourceType:'script', globals:globals.browser },
  rules: js.configs.recommended.rules
});
for (const issue of issues) {
  const {file, first} = locations.findLast(loc => loc.first <= issue.line);
  console.error(file, issue.line - first + 1, issue.ruleId, issue.message);
}
console.log(files.length + ' scripts, ' + issues.length + ' findings');
process.exitCode = Number(issues.length > 0);
