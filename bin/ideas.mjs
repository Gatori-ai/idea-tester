#!/usr/bin/env node
// Idea Tester: the command line. One case per command.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { REPO, home, listIdeas, listDemos, resolveIdea, startIdea } from '../src/store.mjs';
import { checkFile } from '../src/check.mjs';
import { PORT, listen, running } from '../src/server.mjs';

const HELP = `Idea Tester

  node bin/ideas.mjs serve [--open] [--port 4757]   the local page: every tested idea and its verdict
  node bin/ideas.mjs new --title "..."              start an idea file in ideas/ with the five sections
  node bin/ideas.mjs status                         every idea as JSON, with the tests due for a check-in
  node bin/ideas.mjs check <idea>                   what to fix in one tested idea

<idea> is a file name in ideas/ (or a sample in demo/ideas/), or a path.
Your ideas live in ideas/, which git ignores. Set IDEA_HOME to keep them somewhere else.`;

function flags(args) {
  const out = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const next = args[i + 1];
      if (next === undefined || next.startsWith('--')) out[a.slice(2)] = true;
      else out[a.slice(2)] = args[++i];
    } else out._.push(a);
  }
  return out;
}

function openUrl(url) {
  const cmd = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  try { spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true }).unref(); } catch { /* the address is printed */ }
}

const [cmd, ...rest] = process.argv.slice(2);
const f = flags(rest);

try {
  switch (cmd) {
    case 'serve': {
      let port = Number(f.port) || PORT;
      let state = await running(port);
      for (let i = 0; state === 'other' && i < 20; i++) state = await running(++port);
      const url = `http://localhost:${port}/`;
      if (state === 'same') { console.log(`Idea Tester is already running at ${url}`); if (f.open) openUrl(url); break; }
      await listen(port);
      console.log(`Idea Tester is running at ${url}\nYour ideas: ${home()}\nThe page works while this process runs. Press Ctrl+C to stop it.`);
      if (f.open) openUrl(url);
      break;
    }
    case 'new': {
      const file = startIdea(typeof f.title === 'string' ? f.title : f._.join(' '));
      console.log(`Started ${path.relative(REPO, file) || file}. Fill in the summary block and the five sections, then run check.`);
      break;
    }
    case 'status': {
      const row = (i) => { const c = checkFile(i.file); return { name: i.name, kind: i.kind, title: i.title, verdict: i.verdict, test: i.test, testDue: i.testDue, result: i.result, checkIn: i.checkIn, ok: c.ok, errors: c.errors.length }; };
      const ideas = listIdeas().map(row);
      console.log(JSON.stringify({ home: home(), checkInsDue: ideas.filter((i) => i.checkIn).map((i) => i.name), ideas, samples: listDemos().map(row) }, null, 2));
      break;
    }
    case 'check': {
      const file = resolveIdea(f._[0]);
      const r = checkFile(file);
      for (const e of r.errors) console.log(`  fix   ${e}`);
      for (const w of r.warnings) console.log(`  read  ${w}`);
      console.log(r.ok ? (r.warnings.length ? `  Nothing to fix. ${r.warnings.length} notes to read. Verdict ${r.verdict}.` : `  Clean. Verdict ${r.verdict}.`) : `  ${r.errors.length} to fix.`);
      process.exitCode = r.ok ? 0 : 1;
      break;
    }
    case undefined: case 'help': case '--help': case '-h':
      console.log(HELP); break;
    default:
      console.log(`There is no "${cmd}" command.\n\n${HELP}`); process.exitCode = 1;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
