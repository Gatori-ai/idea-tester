<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-night.png">
    <img src="assets/banner.png" alt="Idea Tester. Five hard questions. One straight verdict. Brought to you by Gatori.ai" width="100%">
  </picture>
</p>

Idea Tester puts any idea through five hard questions before it costs you a week: who pays, what it costs you in time, whether it makes you freer, what you are assuming, and whether you would want the life it creates if it works. You get one straight verdict (build it, shrink it, park it or drop it) and the cheapest test that turns your biggest assumption into evidence within seven days. Seven days later, your AI assistant asks how the test went.

It works on business ideas, offers, pivots, hires, big purchases and moves.

<p align="center"><img src="assets/demo.png" alt="Three tested ideas for Maya Okafor, a made-up breathwork coach: Certify other breathwork coaches stamped PARK, A monthly breathwork membership stamped SHRINK with its test due today, and A retreat for Steady graduates stamped BUILD with its test result." width="100%"></p>

| If you are | Start with |
|---|---|
| A person who wants to test an idea | [Quick start](#quick-start) |
| An AI agent asked to test someone's idea | [AGENTS.md](AGENTS.md) |
| An AI agent asked to change this project | [AGENTS.md, "Working on the code"](AGENTS.md#working-on-the-code) |

## Quick start

**Give your assistant the link.** Open Claude Code, Codex, Cursor or any AI assistant that can run commands, and say:

> Set up github.com/Gatori-ai/idea-tester for me and test this idea: ...

Your assistant puts the folder on your computer and opens a page with three sample ideas on it. It asks at most three questions about your idea, answers the five, gives the verdict and saves the test. Your idea appears on the page with its verdict, its five marks and its test date. Nothing to download or unzip.

**Using a chat app with no files?** Copy [PROMPT.md](PROMPT.md) into a new conversation in Claude, ChatGPT or Gemini, then describe your idea. You get the same five questions and verdict, without the saved file and the 7-day check-in.

## The five questions

1. **The buyer.** Who pays, what do they stop doing the day this exists, and why now?
2. **The calendar.** How many weeks does it take at the hours you have, and what stops to make room?
3. **Independence.** Does it make you freer, or does it sit on someone else's platform and need you in person forever?
4. **Evidence.** What do you know, what do you only believe, and what is the cheapest test that settles the biggest belief in seven days?
5. **The mirror.** A year from now it worked. Do you want that day?

Each gets a mark: holds, cracks or unknown. The verdict follows rules you can read in [rules/five-questions.md](rules/five-questions.md): a build needs every answer to hold, three cracks is a drop.

## What you get

Each tested idea is one file in `ideas/`:

```
ideas/2026-12-01-monthly-breathwork-membership.md
```

It holds a summary block (the verdict, the five marks, the test and its date), a section for each question, and the verdict with the summary. When the test date passes, your assistant asks what happened, writes the result in, and updates the verdict if the evidence changes it.

## Commands

```
node bin/ideas.mjs serve --open      the page (your assistant starts it for you)
node bin/ideas.mjs new --title "..." start an idea file with the five sections
node bin/ideas.mjs status            every idea as JSON, with check-ins due
node bin/ideas.mjs check <idea>      what to fix in one tested idea
```

The check confirms the summary block is complete, the verdict follows the marks, the test is dated within seven days, every section is there, and the wording avoids the habits in [rules/anti-ai-writing.md](rules/anti-ai-writing.md).

## What is in the folder

```
AGENTS.md        how an AI agent tests an idea here
PROMPT.md        the method as one prompt for any chat app
rules/           the five questions and the anti-AI writing rules
demo/ideas/      three sample ideas
ideas/           your ideas (git ignores this folder)
bin/, src/, web/ the command line, the check, the page
test/            npm test
```

Your ideas stay on your computer. Nothing is sent anywhere except to the AI assistant you already use.

## Part of a larger system

Idea Tester is one of the free tools from Gatori, each one a part of a business run with an AI assistant. [Project Mapping System](https://github.com/Gatori-ai/project-mapping-system) maps an idea that passed. [Embed Anywhere](https://github.com/Gatori-ai/embed-anywhere) puts the test's offer page on your site. More at [gatori.ai](https://gatori.ai).

MIT license.
