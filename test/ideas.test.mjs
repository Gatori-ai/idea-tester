import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'idea-test-'));
process.env.IDEA_HOME = scratch;

const { REPO, DEMO, parse, startIdea, listIdeas, listDemos, resolveIdea, slugify } = await import('../src/store.mjs');
const { checkText, checkFile } = await import('../src/check.mjs');
const { listen } = await import('../src/server.mjs');

const sample = fs.readFileSync(path.join(DEMO, '2026-12-01-monthly-breathwork-membership.md'), 'utf8');
const swap = (key, value) => sample.replace(new RegExp(`^${key}:.*$`, 'm'), `${key}: ${value}`);

test('the summary block is read', () => {
  const { data, title } = parse(sample);
  assert.equal(title, 'A monthly breathwork membership');
  assert.equal(data.verdict, 'SHRINK');
  assert.equal(data.calendar, 'CRACKS');
  assert.equal(data.test_due, '2026-12-08');
});

test('every sample checks clean', () => {
  const files = fs.readdirSync(DEMO).filter((f) => f.endsWith('.md'));
  assert.equal(files.length, 3);
  for (const f of files) assert.deepEqual(checkFile(path.join(DEMO, f)).errors, [], f);
});

test('the verdict has to follow the marks', () => {
  assert.ok(checkText(swap('verdict', 'BUILD')).errors.some((e) => /BUILD needs every answer/.test(e)));
  const three = swap('mirror', 'CRACKS');
  assert.ok(checkText(three).errors.some((e) => /3 answers cracked/.test(e)));
  assert.ok(checkText(swap('verdict', 'PARK')).errors.some((e) => /two answers cracked/.test(e)));
  assert.ok(checkText(swap('verdict', 'DROP')).ok);
  assert.ok(checkText(swap('verdict', 'MAYBE')).errors.some((e) => /BUILD, SHRINK, PARK or DROP/.test(e)));
  assert.ok(checkText(swap('buyer', 'PROBABLY')).errors.some((e) => /^buyer:/.test(e)));
});

test('the test needs a date within seven days and something at stake', () => {
  assert.ok(checkText(swap('test_due', '2026-12-20')).errors.some((e) => /19 days out/.test(e)));
  assert.ok(checkText(swap('test_due', '2026-11-20')).errors.some((e) => /before the test date/.test(e)));
  assert.ok(checkText(swap('test', '')).errors.some((e) => /cheapest true test/.test(e)));
  assert.ok(checkText(swap('test', 'Run a survey of followers')).warnings.some((w) => /survey/.test(w)));
});

test('missing pieces are named', () => {
  assert.ok(checkText(sample.replace(/<!--[\s\S]*?-->/, '')).errors.some((e) => /summary block is missing/.test(e)));
  assert.ok(checkText(sample.replace('## 3. Independence', '## Three')).errors.some((e) => /Independence" is missing/.test(e)));
  assert.ok(checkText(sample.replace('Buyers stop', 'We delve and buyers stop').replace('Graduates of *Steady* ask', 'We delve: graduates of *Steady* ask')).warnings.some((w) => /delve/.test(w)));
});

test('new starts a file a fresh check rejects until it is filled', () => {
  const file = startIdea('Start a YouTube breath series', '2026-12-08');
  assert.equal(path.basename(file), '2026-12-08-start-a-youtube-breath-series.md');
  assert.match(fs.readFileSync(file, 'utf8'), /test_due: 2026-12-15/);
  assert.equal(checkFile(file).ok, false);
  assert.throws(() => startIdea('Start a YouTube breath series', '2026-12-08'), /already exists/);
  assert.equal(slugify('Café & Kiln!'), 'cafe-and-kiln');
});

test('check-ins come due when the test date passes with no result', () => {
  const file = path.join(scratch, '2026-01-01-old-idea.md');
  fs.writeFileSync(file, swap('test_due', '2026-01-05').replace(/^date:.*$/m, 'date: 2026-01-01'));
  const old = listIdeas().find((i) => i.name === '2026-01-01-old-idea');
  assert.equal(old.checkIn, true);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^result:.*$/m, 'result: Nine preorders'));
  assert.equal(listIdeas().find((i) => i.name === '2026-01-01-old-idea').checkIn, false);
  assert.equal(listDemos().find((i) => i.name.endsWith('retreat-for-steady-graduates')).verdict, 'BUILD');
  assert.equal(resolveIdea('2026-12-03-certify-other-breathwork-coaches'), path.join(DEMO, '2026-12-03-certify-other-breathwork-coaches.md'));
});

test('the server lists ideas and serves one, and nothing else', async () => {
  const server = await listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const list = await (await fetch(`${base}/api/ideas`)).json();
    assert.equal(list.demos.length, 3);
    assert.ok(list.ideas.some((i) => i.name === '2026-12-08-start-a-youtube-breath-series' && !i.ok));
    const one = await (await fetch(`${base}/api/idea?kind=demo&name=2026-12-03-certify-other-breathwork-coaches`)).json();
    assert.match(one.text, /# Certify other breathwork coaches/);
    assert.equal((await fetch(`${base}/api/idea?kind=demo&name=..%2F..%2Fpackage`)).status, 404);
    assert.equal((await fetch(`${base}/`)).status, 200);
    assert.equal((await fetch(`${base}/package.json`)).status, 404);
    assert.equal((await (await fetch(`${base}/api/ping`)).json()).name, 'idea-tester');
  } finally {
    server.close();
  }
});

test('the command line runs', () => {
  const run = (...a) => spawnSync(process.execPath, [path.join(REPO, 'bin', 'ideas.mjs'), ...a], { encoding: 'utf8', env: { ...process.env, IDEA_HOME: scratch } });
  assert.match(run('help').stdout, /Idea Tester/);
  assert.equal(run('check', '2026-11-28-retreat-for-steady-graduates').status, 0);
  assert.equal(run('check', '2026-12-08-start-a-youtube-breath-series').status, 1);
  const status = JSON.parse(run('status').stdout);
  assert.ok(status.checkInsDue.includes('2026-01-01-old-idea') === false);
  assert.equal(status.samples.length, 3);
  assert.equal(run('nonsense').status, 1);
});

test('PROMPT.md carries the method word for word', () => {
  const method = fs.readFileSync(path.join(REPO, 'rules', 'five-questions.md'), 'utf8').split('\n').slice(2).join('\n').trim();
  assert.ok(fs.readFileSync(path.join(REPO, 'PROMPT.md'), 'utf8').includes(method), 'PROMPT.md has drifted from rules/five-questions.md');
});

test('shipped files are ASCII', () => {
  for (const f of ['web/index.html', 'AGENTS.md', 'PROMPT.md', 'rules/five-questions.md', ...fs.readdirSync(DEMO).map((x) => `demo/ideas/${x}`)]) {
    assert.ok(!/[^\x00-\x7f]/.test(fs.readFileSync(path.join(REPO, f), 'utf8')), `${f} has a non-ASCII character`);
  }
});
