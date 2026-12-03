"""Master skill-selection engine: classify a request and rank relevant skills."""
from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path

from . import config

CONF_WEIGHT = {"high": 1.0, "medium": 0.7, "low": 0.35}
STOP = {"a", "an", "the", "and", "or", "for", "with", "to", "of", "in", "on", "me", "my", "i", "build", "create",
        "make", "app", "application", "want", "need", "using", "should", "that", "is", "be", "it", "new"}


@dataclass
class Selection:
    project_types: list[str]
    ranked: list[tuple[float, dict]]
    gaps: list[str] = field(default_factory=list)

    def report(self) -> str:
        lines = [f"Project type(s): {', '.join(self.project_types) or 'general'}", "", "Selected skills:"]
        for sc, s in self.ranked:
            lines.append(f"  {sc:5.2f}  {s['path']}  ({s['confidence']}, verified {s['last_verified'] or 'never'})")
        lines += ["", "Knowledge gaps (research before implementing):"] + [f"  - {g}" for g in self.gaps or ["none"]]
        return "\n".join(lines)


def words(text: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9+#.-]+", text.lower()) if w not in STOP}


def classify_project(text: str) -> list[str]:
    low = text.lower()
    hits = []
    for name, (triggers, _) in config.PROJECT_TYPES.items():
        n = sum(1 for t in triggers if re.search(rf"\b{re.escape(t)}\b", low))
        if n:
            hits.append((n, name))
    return [n for _, n in sorted(hits, reverse=True)]


def freshness(verified: str, today: date) -> float:
    try:
        age = (today - date.fromisoformat(verified)).days
    except ValueError:
        return 0.5
    return 1.0 if age <= 90 else 0.8 if age <= 365 else 0.5


def select(request: str, index_path: Path | None = None, top: int = 8, today: date | None = None) -> Selection:
    index_path = index_path or (config.LIB_ROOT / "skills-index.json")
    skills = json.loads(index_path.read_text(encoding="utf-8"))
    today = today or date.today()
    req = words(request)
    types = classify_project(request)
    wanted = {t for pt in types for t in config.PROJECT_TYPES[pt][1]}
    by_slug = {s["slug"]: s for s in skills}

    scored: dict[str, float] = {}
    for s in skills:
        vocab = set(s["tags"]) | set(s["slug"].split("-")) | words(s["description"])
        direct = len(req & vocab)
        typed = 1.5 if (s["slug"] in wanted or set(s["tags"]) & wanted) else 0
        relevance = direct + typed
        if relevance == 0:
            continue  # never select a skill merely because it exists
        scored[s["slug"]] = relevance * CONF_WEIGHT.get(s["confidence"], 0.5) * freshness(s["last_verified"], today)

    # Pull in declared dependencies of strong picks at a discount.
    for slug, sc in list(scored.items()):
        for dep in by_slug[slug]["related"]:
            if dep in by_slug and dep not in scored:
                scored[dep] = round(sc * 0.4, 3)

    ranked = sorted(((round(v, 2), by_slug[k]) for k, v in scored.items()), key=lambda x: x[0], reverse=True)[:top]
    have = set(by_slug) | {t for s in skills for t in s["tags"]}
    gaps = sorted(w for w in wanted if w not in have)
    return Selection(types, ranked, gaps)
