"""Life tests on a few rigs. A design must pass before the plant can sell it."""

from __future__ import annotations

import math

import numpy as np

RULES = ["first", "big", "weekly", "early"]


class Luck:
    """The same small random generator as in web/model.js."""

    def __init__(self, seed: int):
        self.s = (seed * 2654435761) & 0xFFFFFFFF

    def u(self) -> float:
        self.s = (self.s + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.s
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = (t ^ (t + ((t ^ (t >> 7)) * (t | 61) & 0xFFFFFFFF))) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    def n(self) -> float:
        a, b = self.u(), self.u()
        return math.sqrt(-2 * math.log(1 - a)) * math.cos(2 * math.pi * b)


def designs(c: dict, seed: int) -> list[dict]:
    r, out = Luck(seed), []
    for i in range(c["designs"]):
        at = 0.0 if i < c["rigs"] else c["arrive_weeks"] * r.u()
        order = c["order_lakh"][0] * math.exp(c["order_lakh"][1] * r.n())
        weeks = c["test_weeks"][int(r.u() * len(c["test_weeks"]))]
        # the luck of up to four tries is fixed here, so every rule meets the same motors
        tries = []
        for k in range(4):
            bad = r.u() < c["fail"] * c["fail_again"] ** k
            tries.append({"bad": bad, "dies": 0.3 + 0.7 * r.u(),
                          "heat": c["signal"][0] * bad + r.n(), "shake": c["signal"][1] * bad + r.n()})
        out.append({"id": i, "at": at, "order": order, "weeks": weeks, "tries": tries, "k": 0})
    return out


def risk(w: list[float], t: dict) -> float:
    return 1 / (1 + math.exp(-(w[0] + w[1] * t["heat"] + w[2] * t["shake"])))


def learn(c: dict, seeds: range) -> list[float]:
    """Logistic regression on old tests: which motors fail, seen from the early look?"""
    t = [t for s in seeds for d in designs(c, s) for t in d["tries"][:1]]
    x = np.array([[1, a["heat"], a["shake"]] for a in t])
    y = np.array([a["bad"] for a in t], float)
    w = np.zeros(3)
    for _ in range(25):
        p = 1 / (1 + np.exp(-x @ w))
        w += np.linalg.solve(x.T @ (x * (p * (1 - p))[:, None]) + 1e-6 * np.eye(3), x.T @ (y - p))
    return w.tolist()


def play(c: dict, w: list[float], cut: float, rule: str, seed: int) -> dict:
    ds = designs(c, seed)
    free, log = [0.0] * c["rigs"], []
    wait = [(d["at"], d) for d in ds]
    while wait:
        rig = min(range(c["rigs"]), key=lambda k: (free[k], k))
        now = max(free[rig], min(a for a, _ in wait))
        if now >= c["weeks"]:
            break
        ready = [q for q in wait if q[0] <= now]

        def key(q):
            a, d = q
            if rule == "first":
                return (a, d["id"])
            if rule == "big":
                return (-d["order"], d["id"])
            return (-d["order"] / d["weeks"], d["id"])

        q = min(ready, key=key)
        wait.remove(q)
        d = q[1]
        t = d["tries"][min(d["k"], 3)]
        end, how = now + d["weeks"], "pass"
        if t["bad"]:
            end, how = now + d["weeks"] * t["dies"], "fail"
        if rule == "early" and risk(w, t) > cut:
            end, how = now + d["weeks"] * c["look_at"], "stop"
        free[rig] = end
        log.append({"id": d["id"], "rig": rig, "start": now, "end": end, "how": how, "order": d["order"], "try": d["k"]})
        if how != "pass":
            # a redesign after a wrong stop is still a new try with new luck
            d["k"] += 1
            wait.append((end + c["redesign_weeks"], d))
    made = sum(g["order"] / 52 * max(0, c["weeks"] - g["end"] - c["ramp_weeks"]) for g in log if g["how"] == "pass")
    rate = sum(g["order"] for g in log if g["how"] == "pass" and g["end"] + c["ramp_weeks"] <= c["weeks"])
    return {"made": made, "rate": min(rate, c["plant_lakh"]), "log": log,
            "tests": len(log), "passed": sum(g["how"] == "pass" for g in log)}


def average(c: dict, w: list[float], cut: float, rule: str, seeds: range) -> dict:
    r = [play(c, w, cut, rule, s) for s in seeds]
    return {k: float(np.mean([x[k] for x in r])) for k in ("made", "rate", "tests", "passed")}
