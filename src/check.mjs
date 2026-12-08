// The mechanical check of one tested idea. It confirms the summary block is complete, the five
// answers and the verdict agree with each other, the test has a date inside seven days, and the
// wording avoids the habits in rules/anti-ai-writing.json. A reader still judges the reasoning.
import fs from 'node:fs';
import path from 'node:path';
import { REPO, QUESTIONS, MARKS, VERDICTS, parse } from './store.mjs';

const HEADINGS = [/^##\s*1\.\s*The buyer/im, /^##\s*2\.\s*The calendar/im, /^##\s*3\.\s*Independence/im, /^##\s*4\.\s*Evidence/im, /^##\s*5\.\s*The mirror/im];
const DAY = 864e5;

export function checkText(text) {
  const errors = [];
  const warnings = [];
  const { found, data, title, body } = parse(text);
  if (!title) errors.push('The file needs a title on its first line: "# The idea in a few words".');
  if (!found) {
    errors.push('The summary block is missing. It starts with "<!-- idea-test" and ends with "-->".');
    return { ok: false, errors, warnings };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || '')) errors.push('date: write the day of the test as YYYY-MM-DD.');
  const marks = {};
  for (const q of QUESTIONS) {
    const v = (data[q] || '').toUpperCase();
    marks[q] = v;
    if (!MARKS.includes(v)) errors.push(`${q}: write HOLDS, CRACKS or UNKNOWN.`);
  }
  const verdict = (data.verdict || '').toUpperCase();
  if (!VERDICTS.includes(verdict)) errors.push('verdict: write BUILD, SHRINK, PARK or DROP.');

  const cracks = QUESTIONS.filter((q) => marks[q] === 'CRACKS').length;
  if (verdict === 'BUILD' && cracks > 0) errors.push(`verdict: BUILD needs every answer to hold, and ${cracks} cracked. SHRINK, PARK or DROP fits better.`);
  if (cracks >= 3 && verdict !== 'DROP') errors.push(`verdict: ${cracks} answers cracked, so the verdict is DROP.`);
  if (cracks === 2 && !['DROP', 'SHRINK'].includes(verdict)) errors.push('verdict: two answers cracked. DROP, or SHRINK when both cracks come from scope, price or timing.');

  if (!(data.test || '').trim()) errors.push('test: name the cheapest true test, one action with something at stake.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.test_due || '')) errors.push('test_due: write the test deadline as YYYY-MM-DD.');
  else if (/^\d{4}-\d{2}-\d{2}$/.test(data.date || '')) {
    const days = (Date.parse(data.test_due) - Date.parse(data.date)) / DAY;
    if (days < 0) errors.push('test_due: the deadline is before the test date.');
    else if (days > 7) errors.push(`test_due: the deadline is ${days} days out. Keep the test inside seven days.`);
  }
  if (/\b(survey|poll|ask (some )?friends)\b/i.test(data.test || '')) {
    warnings.push('test: a survey or opinion poll puts nothing at stake. A pre-sale, a price on a page or a direct offer tells you more.');
  }

  HEADINGS.forEach((re, i) => {
    if (!re.test(body)) errors.push(`The section "${['1. The buyer', '2. The calendar', '3. Independence', '4. Evidence', '5. The mirror'][i]}" is missing.`);
  });
  if (!/^##\s*Verdict/im.test(body)) errors.push('The "Verdict" section is missing.');

  // Each section should end its reasoning with its mark, so a reader sees it without the block.
  for (const q of QUESTIONS) {
    const label = { buyer: 'The buyer', calendar: 'The calendar', independence: 'Independence', evidence: 'Evidence', mirror: 'The mirror' }[q];
    const sec = body.match(new RegExp(`^##\\s*\\d\\.\\s*${label}[^\\n]*\\n([\\s\\S]*?)(?=^##\\s|$(?![\\s\\S]))`, 'im'));
    if (sec && marks[q] && !sec[1].includes(marks[q])) warnings.push(`"${label}" never states its mark (${marks[q]}) in the text.`);
    if (sec && sec[1].trim().split(/\s+/).length < 20) warnings.push(`"${label}" is very short. Give the reason specific to this idea.`);
  }

  // Wording, from the shared rules.
  const rules = JSON.parse(fs.readFileSync(path.join(REPO, 'rules', 'anti-ai-writing.json'), 'utf8'));
  const prose = body.replace(/```[\s\S]*?```/g, ' ').toLowerCase();
  for (const w of rules.words || []) {
    const re = new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^a-z0-9])`);
    if (re.test(prose)) warnings.push(`"${w}" reads as machine writing. See rules/anti-ai-writing.md.`);
  }
  for (const ph of rules.phrases || []) if (prose.includes(ph)) warnings.push(`"${ph}" reads as machine writing. See rules/anti-ai-writing.md.`);
  if (/[—–]/.test(text)) warnings.push('A long dash. Use a period, a comma, a colon or parentheses.');

  return { ok: errors.length === 0, errors, warnings, verdict, marks };
}

export function checkFile(file) {
  return checkText(fs.readFileSync(file, 'utf8'));
}
