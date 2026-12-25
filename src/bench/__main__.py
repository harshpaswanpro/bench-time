"""python -m bench : writes reports/, assets/rigs.png and web/data.json"""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import yaml

from .model import RULES, average, learn

ROOT = Path(__file__).resolve().parents[2]
NAMES = {"first": "First come, first tested", "big": "Biggest order first",
         "weekly": "Most motors per test week", "early": "Same, and stop bad tests early"}


def main() -> None:
    c = yaml.safe_load((ROOT / "config.yml").read_text())
    w = learn(c, range(9001, 9061))
    seeds = range(1, c["runs"] + 1)
    table = {f"{r}-{n}": average({**c, "rigs": n}, w, c["stop_above"], r, seeds) for n in range(1, 7) for r in RULES}
    (ROOT / "reports").mkdir(exist_ok=True)
    (ROOT / "assets").mkdir(exist_ok=True)
    (ROOT / "reports/results.json").write_text(json.dumps(table, indent=1))
    (ROOT / "web/data.json").write_text(json.dumps({"config": c, "score": w, "table": table}))
    fig, ax = plt.subplots(figsize=(8.4, 4.6))
    for r, col in zip(RULES, ("#8a8f98", "#5b8def", "#e07a2f", "#b3261e")):
        y = [table[f"{r}-{n}"]["made"] for n in range(1, 7)]
        ax.plot(range(1, 7), y, marker="o", lw=2, color=col, label=NAMES[r])
    ax.set(xlabel="Test rigs", ylabel="Motors made for customers in the first year (lakh)", ylim=(0, None))
    ax.set_title("Three rigs in a good order match five rigs in order of arrival", loc="left")
    ax.legend(frameon=False)
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(ROOT / "assets/rigs.png", dpi=130)
    for r in RULES:
        print(f"{NAMES[r]:34}", *(f"{table[f'{r}-{n}']['made']:6.1f}" for n in range(1, 7)))


if __name__ == "__main__":
    main()
