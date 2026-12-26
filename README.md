# Bench time

> **Which motor goes on the test rig first?** The right order gives 53 lakh motors in a year, against 30 lakh. That is like buying two more rigs.

A motor plant is mostly empty. Customers want its motors, but every design must first pass a life test that takes weeks. There are only a few test rigs. Which design should go first?

**[Open the test chamber](https://harshpaswanpro.github.io/bench-time/)**

![Motors on test rigs in a chamber lined with foam wedges](assets/chamber.jpg)

**Run the bench for half a year.** Ten motors wait and you have three rigs. Choose the next motor each time a rig is free, and decide what to do when one gets hot. Then compare four rules over a whole year.

![Ten motors with their yearly orders and test weeks](assets/play.jpg)
![One motor gets hot after a fifth of its test](assets/hot.jpg)

## Why I made it

In December 2026 I read about an Indian motor and controller maker that supplies appliance brands. [One report](https://thedailybrief.zerodha.com/p/can-atomberg-earn-money-beyond-its) says that its plant can make about 1.4 crore motors a year and ran at about 15% of that, and that profit depends on filling it with steady orders from other companies. I asked myself what decides how fast such a plant fills. A design must be approved before it can be sold, so the test bench could be one of the limits. I do not know if it is the real one.

## What it found

34 designs arrive over half a year. Lakh motors made for customers in the first year, average of 400 simulated years:

| Which design goes next | 3 rigs | 5 rigs |
|---|---|---|
| First come, first tested | 30 | 52 |
| Biggest order first | 49 | 67 |
| Most motors per test week | 53 | 68 |
| Same, and stop bad tests early | 55 | 71 |

- **A good order is worth about two more rigs.** Three rigs that take the highest "yearly order divided by test weeks" make as many motors as five rigs that test in order of arrival.
- **The biggest order is not always the best one.** Two smaller, quicker tests can come before it.
- **The learned early stop adds little:** 2 lakh motors. It helps, but the order comes first.

![Motors made against the number of rigs](assets/rigs.png)

## How it works

- `src/bench/model.py` runs one year of tests. A design has a yearly order, a test length and a hidden result. A failed design comes back after a four-week redesign.
- The early stop is a logistic regression on heat and vibration after a fifth of the test. It learned from other simulated designs.
- Every rule meets the same motors with the same luck.
- `web/` runs the same model in the browser. A test checks that it matches Python.

```
pip install -e ".[dev]"
python -m bench        # writes reports/, assets/rigs.png and web/data.json
pytest -q
npm install && npm run build
```

## Limits

Everything except the rough plant size is made up (`config.yml`). I had no company data. Real customers may not agree to wait, some standards need the full test, and one design is usually tested on several samples at once. A real trial would start with a list of the designs that are waiting now, their orders and their test lengths.

A practice project by Harsh Paswan. Not connected to any company.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
