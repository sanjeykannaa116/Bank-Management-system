# Developer Intelligence

A skill library that grows on its own, plus a skill-selection engine for AI coding agents.

| File | Role |
|---|---|
| `MASTER.md` | **Agents read this first.** The orchestration workflow. |
| `SKILLS.md` / `skills-index.json` | Auto-generated index (human-readable and machine-readable). |
| `skills/<category>/*.md` | Skill files (template: `skills/_TEMPLATE.md`). |
| `KNOWLEDGE_BUDGET.md` | Today's 1,000-line budget and the deferred queue. |
| `DAILY_REPORT.md` | Results of the last research run. |
| `CHANGELOG.md` | History of library changes. |
| `.state/` | Budget and queue state (committed so CI runs can share it). |

## Commands (Python 3.10+, standard library only)
```bash
python -m tools.devintel scan                 # daily research cycle (respects budget)
python -m tools.devintel index                # rebuild SKILLS.md
python -m tools.devintel select "your request"  # rank skills + list gaps
python -m tools.devintel budget               # refresh KNOWLEDGE_BUDGET.md
python -m unittest discover -s tests          # tests
```
Set `GITHUB_TOKEN` to raise the GitHub API rate limit.

## Scheduling
`.github/workflows/daily-intel.yml` runs at `30 18 * * *` UTC (**00:00 Asia/Kolkata**). It runs the tests, then the scan, and commits results to `skill-sets`. Note that GitHub only runs scheduled workflows from the **default branch**. To get the nightly run, merge this workflow into `main` (it still checks out and pushes to `skill-sets`), or trigger it manually with *Run workflow*.

## How the budget works
Every writer debits lines **before** it appends them, and nothing is ever replaced or deleted, so the 1,000-new-lines-per-IST-day cap can't be bypassed. Overflow goes to `.state/queue.json`, ranked by score, and gets first claim on the next day's budget.

## Honest limits
- The scanner reads repository **metadata and README headings** only. It never runs or copies repository code. It files each find as an *unverified lead* under the best-matching skill. Writing deep, verified skill content (patterns, code, pitfalls) is an agent/human curation step: follow `MASTER.md` §4.
- The selector ranks skills by keyword relevance × confidence × freshness. It is a starting point, and the agent still applies judgement (MASTER.md §2).
- Seed library: 7 fully written skills focused on this banking app's stack. Other categories start as auto-created "ecosystem-watch" stubs and get curated over time.
