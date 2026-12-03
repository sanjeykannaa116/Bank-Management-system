"""CLI:  python -m tools.devintel {scan|index|select|budget}"""
from __future__ import annotations

import argparse
import sys

from . import config, index, selector, writer
from .budget import Budget, ist_now
from .scanner import scan


def write_reports(result: dict, budget: Budget, total_found: int) -> None:
    now = ist_now().strftime("%Y-%m-%d %H:%M %Z")
    (config.LIB_ROOT / "KNOWLEDGE_BUDGET.md").write_text(budget.render(), encoding="utf-8")
    rep = ["# Daily Report", "", f"Run: {now}", "",
           f"- Repositories evaluated: {total_found}",
           f"- New references added: {len(result['added'])}",
           f"- Deferred to queue (budget): {len(result['deferred'])}",
           f"- Skipped as duplicates: {result['skipped_duplicates']}",
           f"- Budget used: {budget.state.lines_added}/{budget.state.daily_max}", "", "## Added"]
    rep += [f"- {d.full_name} → `{rel}`" for d, rel in result["added"]] or ["- none"]
    (config.LIB_ROOT / "DAILY_REPORT.md").write_text("\n".join(rep) + "\n", encoding="utf-8")
    if result["added"]:
        log = config.LIB_ROOT / "CHANGELOG.md"
        entry = f"\n## {ist_now().date()} (auto scan)\n- Added {len(result['added'])} GitHub references; " \
                f"{len(result['deferred'])} deferred.\n"
        log.write_text(log.read_text(encoding="utf-8") + entry if log.exists() else "# Changelog\n" + entry,
                       encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="devintel")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("scan", help="run the daily GitHub research cycle")
    s.add_argument("--no-readme", action="store_true")
    sub.add_parser("index", help="rebuild SKILLS.md and skills-index.json")
    sel = sub.add_parser("select", help="rank skills for a project request")
    sel.add_argument("request", nargs="+")
    sel.add_argument("--top", type=int, default=8)
    sub.add_parser("budget", help="show/refresh KNOWLEDGE_BUDGET.md")
    a = ap.parse_args(argv)

    if a.cmd == "scan":
        budget = Budget()
        found = scan(with_readme=not a.no_readme)
        result = writer.apply(found, budget)
        write_reports(result, budget, len(found))
        index.build()
        print(f"added={len(result['added'])} deferred={len(result['deferred'])} "
              f"used={budget.state.lines_added}/{budget.state.daily_max}")
    elif a.cmd == "index":
        print(f"indexed {len(index.build())} skills")
    elif a.cmd == "select":
        print(selector.select(" ".join(a.request), top=a.top).report())
    elif a.cmd == "budget":
        b = Budget()
        (config.LIB_ROOT / "KNOWLEDGE_BUDGET.md").write_text(b.render(), encoding="utf-8")
        print(b.render())
    return 0


if __name__ == "__main__":
    sys.exit(main())
