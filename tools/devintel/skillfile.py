"""Read/write skill Markdown files with a small YAML-like front matter."""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

FRONT = re.compile(r"\A---\n(.*?)\n---\n", re.S)


def parse_front_matter(text: str) -> dict:
    m = FRONT.match(text)
    if not m:
        return {}
    meta: dict = {}
    for line in m.group(1).splitlines():
        if ":" not in line:
            continue
        key, val = line.split(":", 1)
        val = val.strip()
        if val.startswith("[") and val.endswith("]"):
            meta[key.strip()] = [v.strip() for v in val[1:-1].split(",") if v.strip()]
        else:
            meta[key.strip()] = val
    return meta


@dataclass
class Skill:
    path: Path
    name: str
    category: str
    description: str = ""
    tags: list[str] = field(default_factory=list)
    related: list[str] = field(default_factory=list)
    confidence: str = "medium"
    last_verified: str = ""
    lines: int = 0

    @property
    def slug(self) -> str:
        return self.path.stem

    @classmethod
    def load(cls, path: Path) -> "Skill":
        text = path.read_text(encoding="utf-8")
        meta = parse_front_matter(text)
        return cls(
            path=path,
            name=meta.get("name", path.stem),
            category=meta.get("category", path.parent.name),
            description=meta.get("description", ""),
            tags=meta.get("tags", []),
            related=meta.get("related", []),
            confidence=meta.get("confidence", "medium"),
            last_verified=meta.get("last_verified", ""),
            lines=text.count("\n"),
        )


def new_skill_text(slug: str, category: str, today: str) -> str:
    """Minimal skeleton for an auto-created skill (kept short to save budget)."""
    title = slug.replace("-", " ").title()
    return (
        f"---\nname: {title}\ncategory: {category}\n"
        f"description: Auto-created from GitHub research; needs human/agent curation.\n"
        f"tags: [{slug}]\nrelated: []\nconfidence: low\nlast_verified: {today}\n---\n\n"
        f"# {title}\n\n> Status: **unverified stub**. Sections 1-18 of `skills/_TEMPLATE.md` still to be written.\n\n"
        "## GitHub references\n"
    )


def known_repos(skills_dir: Path) -> set[str]:
    pat = re.compile(r"<!-- repo:([\w.-]+/[\w.-]+) -->")
    found: set[str] = set()
    for p in skills_dir.rglob("*.md"):
        found.update(pat.findall(p.read_text(encoding="utf-8")))
    return found
