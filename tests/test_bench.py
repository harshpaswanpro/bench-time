import json
import subprocess
from pathlib import Path

import pytest
import yaml

from bench.model import RULES, average, designs, learn, play, risk

ROOT = Path(__file__).resolve().parents[1]
C = yaml.safe_load((ROOT / "config.yml").read_text())
CUT = C["stop_above"]


@pytest.fixture(scope="module")
def w():
    return learn(C, range(9001, 9061))


def mean(w, rule, rigs=3, n=200):
    return average({**C, "rigs": rigs}, w, CUT, rule, range(1, n + 1))["made"]


def test_a_good_order_beats_two_more_rigs_in_order_of_arrival(w):
    assert mean(w, "weekly", 3) > 0.95 * mean(w, "first", 5)
    assert mean(w, "weekly") > 1.5 * mean(w, "first")


def test_early_stop_adds_a_little(w):
    a, b = mean(w, "weekly"), mean(w, "early")
    assert a < b < 1.12 * a


def test_score_sees_bad_motors(w):
    t = [d["tries"][0] for s in range(1, 60) for d in designs(C, s)]
    bad = [risk(w, x) for x in t if x["bad"]]
    good = [risk(w, x) for x in t if not x["bad"]]
    assert sum(bad) / len(bad) > 3 * sum(good) / len(good)


def test_no_rig_runs_two_tests_at_once(w):
    for rule in RULES:
        log = play(C, w, CUT, rule, 5)["log"]
        for r in range(C["rigs"]):
            mine = [g for g in log if g["rig"] == r]
            assert all(a["end"] <= b["start"] + 1e-9 for a, b in zip(mine, mine[1:]))


def test_every_rule_meets_the_same_motors(w):
    a = {(g["id"], g["try"]): g["how"] for g in play(C, w, CUT, "first", 8)["log"]}
    b = {(g["id"], g["try"]): g["how"] for g in play(C, w, CUT, "weekly", 8)["log"]}
    assert all(a[k] == b[k] for k in a.keys() & b.keys())


def test_web_page_gives_the_same_year(w):
    js = """import{play,RULES}from'./web/model.js';const[c,w,cut]=JSON.parse(process.argv[1]);
    console.log(JSON.stringify(RULES.map(r=>[1,2,3,77].map(s=>play(c,w,cut,r,s).made))))"""
    got = json.loads(subprocess.run(["node", "--input-type=module", "-e", js, json.dumps([C, w, CUT])],
                                    cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    for r, row in zip(RULES, got):
        for s, v in zip((1, 2, 3, 77), row):
            assert v == pytest.approx(play(C, w, CUT, r, s)["made"], rel=1e-9)
