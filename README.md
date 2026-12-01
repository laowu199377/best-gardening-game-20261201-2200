# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/laowu199377/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/laowu199377/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Four-Season Acres** — a turn-based gardening game. You inherit sixteen beds
and one year: 28 days across four seasons. Plant radishes, tomatoes, pumpkins
and moonberries — each on its own clock, each paying on its own schedule. Water
is the real currency: soil dries every night, rain waters for free, and a
heatwave can leave a whole bed thirsty. Each season crowns a star crop that
pays double, so the question is never just what to plant, but what the season
rewards. Aphids nibble your crops, bees bless them, and planting the same crop
side by side pays a companion bonus. Harvest into the basket, sell it at the
night market, and finish the year as rich as the soil lets you.

## Controls

- **Plant / water / harvest:** click a bed with the mouse
- **Tools:** keys 1-6 (seeds, watering can, shovel) — W for the can, X for the shovel
- **Keyboard play:** arrow keys move the bed cursor, Space uses the tool in hand
- **Buy seeds:** click a row in the seed pouch
- **End day:** click END DAY or press Enter — the basket sells, crops grow, weather rolls
- **Pause:** P — **Mute:** M — **Restart after the year ends:** R

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain canvas and vanilla
JavaScript under `game/`. The screenshots under `screenshots/` are real renders
of this game's own code, staged with `?shot=start|play|harvest|end&seed=1`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=golden-panda-13-3529&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
