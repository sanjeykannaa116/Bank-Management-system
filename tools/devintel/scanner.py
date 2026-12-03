"""GitHub intelligence scanner.

Uses only the public GitHub REST API (search + README endpoints). Repository
content is treated as untrusted *data*: it is never executed, never copied
verbatim into the library, and only metadata + extracted section headings are
used to classify and summarise it.
"""
from __future__ import annotations

import base64
import json
import math
import re
import urllib.parse
import urllib.request
from dataclasses import asdict, dataclass, field
from datetime import timedelta

from . import config
from .budget import ist_now

API = "https://api.github.com"
TECH_LANGS = {"python", "javascript", "typescript", "go", "rust", "java", "kotlin", "swift", "c", "c++", "c#",
              "dart", "ruby", "php", "scala", "elixir", "zig", "lua", "gdscript", "shell", "hcl", "vue", "svelte"}


@dataclass
class Discovery:
    full_name: str
    url: str
    description: str
    language: str | None
    stars: int
    topics: list[str] = field(default_factory=list)
    license: str | None = None
    pushed_at: str = ""
    category: str | None = None
    skill: str | None = None
    headings: list[str] = field(default_factory=list)
    score: float = 0.0

    def to_dict(self) -> dict:
        return asdict(self)


def _get(path: str, params: dict | None = None) -> dict:
    url = f"{API}{path}" + (f"?{urllib.parse.urlencode(params)}" if params else "")
    req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json",
                                               "User-Agent": "devintel-scanner"})
    if tok := config.github_token():
        req.add_header("Authorization", f"Bearer {tok}")
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())


def readme_headings(full_name: str, fetch=_get) -> list[str]:
    try:
        data = fetch(f"/repos/{full_name}/readme")
        text = base64.b64decode(data.get("content", "")).decode("utf-8", "ignore")
    except Exception:
        return []
    heads = [re.sub(r"[#*`\[\]()!]", "", h).strip() for h in re.findall(r"^#{2,3}\s+(.+)$", text, re.M)]
    return [h for h in heads if 2 < len(h) < 60][:8]


def classify(text_tokens: set[str], hint: str | None = None) -> tuple[str | None, int]:
    best, best_hits = hint, 0
    for cat, kws in config.CATEGORIES.items():
        raw = sum(1 for k in kws if k in text_tokens)
        hits = raw + (2 if cat == hint and raw else 0)
        if hits > best_hits:
            best, best_hits = cat, hits
    return best, best_hits  # hint only boosts a category that already matched


def tokens(*parts: str | None) -> set[str]:
    blob = " ".join(p for p in parts if p).lower()
    words = set(re.findall(r"[a-z0-9+#.-]+", blob))
    return words | {w.replace(".", "") for w in words}


def is_technical(d: Discovery, hits: int) -> bool:
    """Strict technical filter: must look like software engineering material."""
    if hits == 0 and (d.language or "").lower() not in TECH_LANGS:
        return False
    bad = {"awesome-list", "awesome", "books", "interview", "resume", "crypto-trading", "nsfw", "jobs", "roadmap"}
    blob = f"{d.full_name} {d.description}".lower()
    bad_text = ("nsfw", "18+", "uncensored", "porn", "awesome list", "interview questions", "free courses", "airdrop")
    return not (set(d.topics) & bad) and not any(b in blob for b in bad_text) and "awesome-" not in d.full_name.lower()


def score(d: Discovery, hits: int) -> float:
    return round(math.log10(d.stars + 1) * 10 + hits * 3 + (5 if d.license else 0), 2)


def pick_skill(d: Discovery) -> str:
    """Map a discovery to a skill slug inside its category (existing names preferred)."""
    from .skillfile import Skill  # local import avoids cycle at module load
    cat_dir = config.SKILLS_DIR / (d.category or "misc")
    toks = tokens(d.description, " ".join(d.topics), d.language)
    best, best_overlap = None, 0
    for p in cat_dir.glob("*.md"):
        s = Skill.load(p)
        overlap = len(toks & (set(s.tags) | set(s.slug.split("-"))))
        if overlap > best_overlap:
            best, best_overlap = s.slug, overlap
    if best:
        return best
    return f"{d.category}-ecosystem-watch"


def scan(fetch=_get, now=None, per_query: int = 15, with_readme: bool = True) -> list[Discovery]:
    now = now or ist_now()
    since = (now - timedelta(days=30)).date().isoformat()
    since_week = (now - timedelta(days=7)).date().isoformat()
    seen: dict[str, Discovery] = {}
    for hint, q in config.SCAN_QUERIES:
        query = q.format(since=since, since_week=since_week)
        try:
            res = fetch("/search/repositories", {"q": query, "sort": "stars", "order": "desc", "per_page": per_query})
        except Exception as exc:  # network/rate limit: keep going with what we have
            print(f"[scan] query failed ({query}): {exc}")
            continue
        for item in res.get("items", []):
            if item.get("fork") or item.get("archived") or item["full_name"] in seen:
                continue
            d = Discovery(
                full_name=item["full_name"], url=item["html_url"],
                description=(item.get("description") or "")[:200], language=item.get("language"),
                stars=item.get("stargazers_count", 0), topics=item.get("topics", []),
                license=(item.get("license") or {}).get("spdx_id"), pushed_at=item.get("pushed_at", ""),
            )
            d.category, hits = classify(tokens(d.description, " ".join(d.topics), d.language), hint)
            if not d.category or not is_technical(d, hits):
                continue
            d.score = score(d, hits)
            seen[d.full_name] = d
    ranked = sorted(seen.values(), key=lambda x: x.score, reverse=True)
    if with_readme:
        for d in ranked[:40]:
            d.headings = readme_headings(d.full_name, fetch)
    return ranked
