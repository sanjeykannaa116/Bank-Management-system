"""Turn discoveries into skill-file additions, strictly within the daily budget."""
from __future__ import annotations

from pathlib import Path

from . import config
from .budget import Budget, ist_now
from .scanner import Discovery, pick_skill
from .skillfile import known_repos, new_skill_text


def reference_block(d: Discovery, today: str) -> list[str]:
    """Original summary of a repo (metadata only; no copied prose beyond the 1-line description)."""
    meta = ", ".join(x for x in [d.language, d.license and f"license {d.license}", f"★{d.stars:,}"] if x)
    out = [f"- **[{d.full_name}]({d.url})** — {d.description or 'no description'} <!-- repo:{d.full_name} -->",
           f"  - Meta: {meta}; seen {today}; topics: {', '.join(d.topics[:6]) or 'n/a'}"]
    if d.headings:
        out.append(f"  - Docs cover: {'; '.join(d.headings[:6])}")
    out.append("  - Status: unverified lead — review before relying on it.")
    return out


def apply(discoveries: list[Discovery], budget: Budget, skills_dir: Path | None = None) -> dict:
    skills_dir = skills_dir or config.SKILLS_DIR
    today = ist_now().date().isoformat()
    existing = known_repos(skills_dir)
    # Pending queue items first (oldest research gets its turn), then today's finds.
    queued = [Discovery(**q) for q in budget.queue()]
    budget.set_queue([])
    added, deferred, skipped = [], [], 0
    for d in sorted(queued + discoveries, key=lambda x: x.score, reverse=True):
        if d.full_name in existing:
            skipped += 1
            continue
        d.skill = d.skill or pick_skill(d)
        path = skills_dir / (d.category or "misc") / f"{d.skill}.md"
        block = reference_block(d, today)
        created = not path.exists()
        body = new_skill_text(d.skill, d.category or "misc", today) if created else ""
        if not created and "## GitHub references" not in path.read_text(encoding="utf-8"):
            block.insert(0, "\n## GitHub references")  # counts as 2 new lines
            body = "\n"
        cost = len(block) + body.count("\n")
        if not budget.can_spend(cost):
            budget.defer(d.to_dict())
            deferred.append(d.full_name)
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        rel = str(path.relative_to(skills_dir.parent))
        budget.spend(cost, rel, created)
        with path.open("a", encoding="utf-8") as fh:
            if created:
                fh.write(body)
            fh.write("\n".join(block) + "\n")
        existing.add(d.full_name)
        added.append((d, rel))
    return {"added": added, "deferred": deferred, "skipped_duplicates": skipped}
