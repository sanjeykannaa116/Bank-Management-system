"""Central configuration for the developer-intelligence system."""
from __future__ import annotations

import os
from datetime import timedelta, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
LIB_ROOT = Path(os.environ.get("DEVINTEL_ROOT", REPO_ROOT / "developer-intelligence"))
SKILLS_DIR = LIB_ROOT / "skills"
STATE_DIR = LIB_ROOT / ".state"

DAILY_LINE_LIMIT = 1000
IST = timezone(timedelta(hours=5, minutes=30), "Asia/Kolkata")

# Category slug -> keywords used to route discoveries and requests.
CATEGORIES: dict[str, list[str]] = {
    "ui-ux": ["ui", "ux", "design-system", "components", "tailwind", "animation", "figma", "accessibility", "a11y", "shadcn"],
    "frontend": ["react", "vue", "angular", "svelte", "nextjs", "frontend", "javascript", "typescript", "css", "vite", "solid"],
    "backend": ["backend", "api", "server", "express", "fastapi", "django", "spring", "nestjs", "graphql", "grpc", "auth"],
    "database": ["database", "sql", "postgres", "mysql", "mongodb", "redis", "orm", "sqlite", "vector-database", "elasticsearch"],
    "mobile": ["android", "ios", "flutter", "react-native", "kotlin", "swift", "mobile", "expo"],
    "desktop": ["desktop", "electron", "tauri", "gtk", "qt", "wpf"],
    "game-development": ["game", "gamedev", "unity", "godot", "unreal", "bevy", "physics", "rendering", "shader"],
    "ai-ml": ["llm", "ai", "machine-learning", "deep-learning", "rag", "agents", "pytorch", "transformers", "embeddings", "mcp"],
    "devops": ["devops", "docker", "kubernetes", "ci", "cd", "terraform", "ansible", "github-actions", "helm", "observability"],
    "cloud": ["aws", "gcp", "azure", "serverless", "cloud", "lambda", "cloudflare"],
    "security": ["security", "vulnerability", "pentest", "oauth", "jwt", "encryption", "sast", "supply-chain"],
    "architecture": ["architecture", "microservices", "distributed", "event-driven", "ddd", "design-patterns", "system-design"],
    "testing": ["testing", "test", "e2e", "playwright", "jest", "pytest", "vitest", "fuzzing", "qa"],
    "performance": ["performance", "benchmark", "profiling", "optimization", "cache", "wasm"],
    "developer-productivity": ["cli", "devtools", "editor", "lsp", "linter", "formatter", "productivity", "terminal"],
    "automation": ["automation", "workflow", "scraping", "bot", "scheduler"],
}

# GitHub search queries run each cycle (category hint, query).
SCAN_QUERIES: list[tuple[str | None, str]] = [
    (None, "stars:>200 pushed:>{since}"),
    (None, "created:>{since_week} stars:>50"),
    ("ui-ux", "topic:design-system stars:>100 pushed:>{since}"),
    ("frontend", "topic:react stars:>300 pushed:>{since}"),
    ("backend", "topic:api stars:>300 pushed:>{since}"),
    ("database", "topic:database stars:>300 pushed:>{since}"),
    ("mobile", "topic:flutter stars:>300 pushed:>{since}"),
    ("game-development", "topic:game-engine stars:>200 pushed:>{since}"),
    ("ai-ml", "topic:llm stars:>300 pushed:>{since}"),
    ("devops", "topic:kubernetes stars:>300 pushed:>{since}"),
    ("security", "topic:security stars:>300 pushed:>{since}"),
    ("testing", "topic:testing stars:>200 pushed:>{since}"),
]

# Project type -> (trigger keywords, suggested skill tags). Suggestions, not templates.
PROJECT_TYPES: dict[str, tuple[list[str], list[str]]] = {
    "fintech": (["bank", "banking", "payment", "wallet", "ledger", "loan", "transaction", "fintech"],
                ["authentication", "authorization", "api-security", "database-design", "transactions", "audit", "testing"]),
    "ecommerce": (["shop", "store", "ecommerce", "e-commerce", "cart", "checkout", "catalog"],
                  ["frontend-architecture", "payments", "database-design", "authentication", "search", "testing"]),
    "saas": (["saas", "multi-tenant", "tenant", "subscription", "billing"],
             ["dashboard-design", "multi-tenancy", "authorization", "api-security", "monitoring"]),
    "website": (["website", "landing", "portfolio", "blog", "site"],
                ["premium-ui-design", "responsive-design", "accessibility", "seo", "web-performance"]),
    "mobile": (["mobile", "android", "ios", "app store", "flutter", "react native"],
               ["mobile-architecture", "state-management", "offline", "api-design"]),
    "game": (["game", "multiplayer", "level", "player", "physics", "sprite"],
             ["game-architecture", "rendering", "game-physics", "game-optimization"]),
    "ai": (["ai", "llm", "chatbot", "rag", "agent", "embedding", "gpt", "claude"],
           ["llm-integration", "rag", "ai-agents", "evaluation", "api-security"]),
    "devops": (["deploy", "pipeline", "ci", "kubernetes", "docker", "infrastructure", "terraform"],
               ["docker", "ci-cd", "monitoring", "infrastructure-as-code"]),
}


def github_token() -> str | None:
    return os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
