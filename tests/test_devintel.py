import os
import shutil
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        shutil.copytree(REPO / "developer-intelligence" / "skills", self.tmp / "skills")
        from tools.devintel import config
        self.config = config
        self._old = (config.LIB_ROOT, config.SKILLS_DIR, config.STATE_DIR)
        config.LIB_ROOT, config.SKILLS_DIR, config.STATE_DIR = self.tmp, self.tmp / "skills", self.tmp / ".state"

    def tearDown(self):
        self.config.LIB_ROOT, self.config.SKILLS_DIR, self.config.STATE_DIR = self._old
        shutil.rmtree(self.tmp)


def fake_item(i, topics=("react",), lang="TypeScript", desc="A react component library"):
    return {"full_name": f"org/repo{i}", "html_url": f"https://github.com/org/repo{i}", "description": desc,
            "language": lang, "stargazers_count": 1000 + i, "topics": list(topics),
            "license": {"spdx_id": "MIT"}, "pushed_at": "2026-12-01T00:00:00Z", "fork": False, "archived": False}


def fake_fetch(items):
    def fetch(path, params=None):
        if path == "/search/repositories":
            return {"items": items}
        raise RuntimeError("no readme")
    return fetch


class BudgetTests(Base):
    def test_reset_at_ist_midnight(self):
        from tools.devintel.budget import Budget
        b = Budget(self.tmp / ".state", now=datetime(2026, 12, 3, 23, 59, tzinfo=self.config.IST))
        b.spend(900, "x.md", True)
        b2 = Budget(self.tmp / ".state", now=datetime(2026, 12, 3, 23, 59, 30, tzinfo=self.config.IST))
        self.assertEqual(b2.state.remaining, 100)
        b3 = Budget(self.tmp / ".state", now=datetime(2026, 12, 4, 0, 0, 1, tzinfo=self.config.IST))
        self.assertEqual(b3.state.remaining, 1000)

    def test_overspend_raises(self):
        from tools.devintel.budget import Budget, BudgetExceeded
        b = Budget(self.tmp / ".state")
        with self.assertRaises(BudgetExceeded):
            b.spend(1001, "x.md", True)


class ScanWriteTests(Base):
    def test_scan_filters_and_classifies(self):
        from tools.devintel.scanner import scan
        items = [fake_item(1), fake_item(2, topics=["recipes"], lang=None, desc="my cookbook"),
                 fake_item(3, desc="uncensored NSFW AI tools 18+")]
        found = scan(fetch=fake_fetch(items), with_readme=False)
        self.assertEqual([d.full_name for d in found], ["org/repo1"])
        self.assertEqual(found[0].category, "frontend")

    def test_budget_never_exceeded_and_overflow_queued(self):
        from tools.devintel import writer
        from tools.devintel.budget import Budget
        from tools.devintel.scanner import scan
        found = scan(fetch=fake_fetch([fake_item(i) for i in range(400)]), with_readme=False)
        b = Budget(self.tmp / ".state")
        before = sum(p.read_text().count("\n") for p in (self.tmp / "skills").rglob("*.md"))
        res = writer.apply(found, b)
        after = sum(p.read_text().count("\n") for p in (self.tmp / "skills").rglob("*.md"))
        self.assertLessEqual(after - before, 1000)
        self.assertEqual(after - before, b.state.lines_added)
        self.assertTrue(res["deferred"])
        self.assertEqual(len(b.queue()), len(res["deferred"]))

    def test_duplicates_skipped(self):
        from tools.devintel import writer
        from tools.devintel.budget import Budget
        from tools.devintel.scanner import scan
        found = scan(fetch=fake_fetch([fake_item(1)]), with_readme=False)
        b = Budget(self.tmp / ".state")
        writer.apply(found, b)
        res = writer.apply(scan(fetch=fake_fetch([fake_item(1)]), with_readme=False), b)
        self.assertEqual(res["skipped_duplicates"], 1)
        self.assertFalse(res["added"])

    def test_new_category_file_created(self):
        from tools.devintel import writer
        from tools.devintel.budget import Budget
        from tools.devintel.scanner import scan
        item = fake_item(7, topics=["godot", "game"], lang="GDScript", desc="2D platformer engine")
        res = writer.apply(scan(fetch=fake_fetch([item]), with_readme=False), Budget(self.tmp / ".state"))
        self.assertIn("game-development", res["added"][0][1])
        self.assertIn("org/repo7", b"".join(p.read_bytes() for p in (self.tmp / "skills").rglob("*.md")).decode())
        self.assertIn("org/repo7", Budget(self.tmp / ".state").render() + str(res))


class SelectorTests(Base):
    def setUp(self):
        super().setUp()
        from tools.devintel import index
        index.build(self.tmp)

    def test_bank_request_selects_security_and_db(self):
        from tools.devintel.selector import select
        sel = select("Add secure fund transfers between bank accounts with login and roles",
                     today=date(2026, 12, 3))
        self.assertIn("fintech", sel.project_types)
        slugs = [s["slug"] for _, s in sel.ranked]
        for want in ("secure-authentication", "authorization", "mongodb"):
            self.assertIn(want, slugs)
        self.assertIn("audit", sel.gaps)

    def test_unrelated_skills_not_forced(self):
        from tools.devintel.selector import select
        sel = select("godot platformer game with physics", today=date(2026, 12, 3))
        self.assertNotIn("mongodb", [s["slug"] for _, s in sel.ranked])
        self.assertIn("game-architecture", sel.gaps)


if __name__ == "__main__":
    os.chdir(REPO)
    unittest.main()
