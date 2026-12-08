// Where tested ideas live, and how one is read. Each idea is one Markdown file in ideas/ with a
// summary block the tools read:
//
//   <!-- idea-test
//   date: 2026-12-08
//   verdict: SHRINK
//   buyer: HOLDS
//   ...
//   -->
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEMO = path.join(REPO, 'demo', 'ideas');

// IDEA_HOME moves the ideas folder, so tests and trials never touch a person's ideas.
export const home = () => path.resolve(process.env.IDEA_HOME || path.join(REPO, 'ideas'));

export const QUESTIONS = ['buyer', 'calendar', 'independence', 'evidence', 'mirror'];
export const MARKS = ['HOLDS', 'CRACKS', 'UNKNOWN'];
export const VERDICTS = ['BUILD', 'SHRINK', 'PARK', 'DROP'];
export const FILE = /^\d{4}-\d{2}-\d{2}-[a-z0-9][a-z0-9-]*\.md$/;

export function parse(text) {
  const m = text.match(/<!--\s*idea-test\s*\n([\s\S]*?)-->/);
  const data = {};
  if (m) {
    for (const line of m[1].split('\n')) {
      const kv = line.match(/^\s*([a-z_]+)\s*:\s*(.*?)\s*$/);
      if (kv) data[kv[1]] = kv[2];
    }
  }
  const title = (text.match(/^#\s+(.+)$/m) || [])[1] || '';
  return { found: !!m, data, title: title.trim(), body: m ? text.replace(m[0], '').trim() : text };
}

// The person's own calendar day, so a test started late in the evening keeps today's date.
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function describe(file, kind = 'idea') {
  const text = fs.readFileSync(file, 'utf8');
  const { data, title } = parse(text);
  const due = data.test_due || '';
  const open = !(data.result || '').trim();
  return {
    file,
    name: path.basename(file, '.md'),
    kind,
    title: title || path.basename(file, '.md'),
    date: data.date || '',
    verdict: (data.verdict || '').toUpperCase(),
    marks: Object.fromEntries(QUESTIONS.map((q) => [q, (data[q] || '').toUpperCase()])),
    test: data.test || '',
    testDue: due,
    result: data.result || '',
    checkIn: open && !!due && due <= today(),
  };
}

function listIn(root, kind) {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .filter((f) => FILE.test(f))
    .map((f) => describe(path.join(root, f), kind))
    .sort((a, b) => (b.date + b.name).localeCompare(a.date + a.name));
}

export const listIdeas = () => listIn(home(), 'idea');
export const listDemos = () => listIn(DEMO, 'demo');

// Finds an idea by its file name (with or without .md) among the person's ideas, then the
// samples, or takes a path.
export function resolveIdea(ref) {
  if (!ref) throw new Error('Name the idea: its file name in ideas/, or a path to it.');
  const name = ref.endsWith('.md') ? ref : `${ref}.md`;
  for (const root of [home(), DEMO]) {
    const file = path.join(root, path.basename(name));
    if (FILE.test(path.basename(name)) && fs.existsSync(file)) return file;
  }
  const given = path.resolve(ref);
  if (fs.existsSync(given) && fs.statSync(given).isFile()) return given;
  throw new Error(`No idea called "${ref}". Run "node bin/ideas.mjs status" to see them.`);
}

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '');
}

// A new idea file with the summary block and the five sections, ready to fill in.
export function startIdea(title, date = today()) {
  const slug = slugify(title);
  if (!slug) throw new Error('Give the idea a few words for its name: --title "..."');
  const file = path.join(home(), `${date}-${slug}.md`);
  if (fs.existsSync(file)) throw new Error(`${path.basename(file)} already exists.`);
  fs.mkdirSync(home(), { recursive: true });
  const due = new Date(Date.parse(`${date}T00:00:00Z`) + 7 * 864e5).toISOString().slice(0, 10);
  fs.writeFileSync(
    file,
    `# ${title}

<!-- idea-test
date: ${date}
verdict:
buyer:
calendar:
independence:
evidence:
mirror:
test:
test_due: ${due}
result:
-->

**The idea:**

## 1. The buyer

## 2. The calendar

## 3. Independence

## 4. Evidence

## 5. The mirror

## Verdict
`,
  );
  return file;
}
