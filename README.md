# BotArena

[![make.fun](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/meishaonuyuzhouwudi219-lang/makefun-botarena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/meishaonuyuzhouwudi219-lang/makefun-botarena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

A replayable duel arena for sealed-bid delivery bots. Everything (engine, six bots plus three version variants, five screens) is in one self-contained file, `game/index.html`: inline CSS and JS, no network requests, no external fonts, scripts or images.

## How to open

- Open `game/index.html` directly in a desktop browser, or
- run `node serve.ts` (Node 22) and visit <http://localhost:8080>.

URL parameters: `?seed=123` sets the default seed; `?tab=replay|leaderboard|compare|developer` opens a tab. Screenshot mode `?shot=arena|replay|leaderboard|compare&seed=42` preselects a screen in a fixed state (arena stepped to order 14 of playing 1, replay on an explained order, leaderboard and comparison already computed). Default pairing is Taktik vs Marge on seed 42.

## Rules

- A duel is **30 delivery orders** generated from a numeric seed with `mulberry32`. Each order has a size of 1-5 capacity units and a price ceiling of 8-28 points.
- Each bot starts each playing with **24 capacity units**.
- For every order both bots see size, ceiling, their own remaining capacity, orders left and the scores, and each submits one **sealed integer bid** or passes (`null`).
- A bid is valid only if `bid > 3 * size` (the cost), `bid <= ceiling` and `capacity >= size`. Invalid bids count as a pass and are logged as invalid with the reason.
- **The lowest valid bid wins. On equal bids, Seat A wins ties.** The winner spends `size` capacity and earns `bid - 3 * size`. With no valid bid the order goes to nobody.
- The same 30 orders are played **twice with seats swapped** (bot A in seat A, then in seat B). Capacity resets to 24 for the second playing. The higher total over both playings wins the duel; equal totals are a draw.

## Bot interface

A bot is an object `{ id, name, version, desc, bid(state) }`. `bid` gets a frozen state object and returns an integer or `null`:

| field | meaning |
|---|---|
| `size`, `ceiling` | the order |
| `cost`, `minBid` | `3 * size`, `cost + 1` |
| `capacity`, `startCapacity` | own remaining capacity, 24 |
| `ordersLeft` | orders left in this playing, including this one |
| `orderIndex`, `orderNumber`, `totalOrders` | 0-based, 1-based position, 30 |
| `myScore`, `oppScore` | scores in this playing so far |
| `seat`, `playing` | `"A"`/`"B"`, 1/2 |
| `seed`, `costPerUnit` | duel seed, 3 |

Exceptions, non-integers and rule-breaking bids are recorded as invalid (with reason) and treated as a pass.

Built-in bots: **Sprint** (low bids, volume), **Marge** (margin, ceiling - 1), **Taktik** (adapts margin to capacity vs. expected demand from orders left), **Zufall-fix** (pseudo-random from hash(seed, order index), deliberately naive so it shows invalid bids), **Sparsam** (only 3+ points per unit, conserves capacity), **Endspurt** (saves capacity for 18 orders, then undercuts). Variants for comparison: Sprint v1.1, Taktik v1.1, Marge v1.1.

## How to add a bot

Add an object to the `BOTS` array in `game/index.html`:

```js
{ id:'halbzeit@1.0', family:'Halbzeit', name:'Halbzeit', version:'v1.0', color:'#7fe3e0',
  desc:'Asks for half of the available margin.',
  bid(s){
    if (s.capacity < s.size || s.minBid > s.ceiling) return null;
    return s.cost + Math.max(1, Math.round((s.ceiling - s.cost) / 2));
  } }
```

Add `variant:true` to make it a version variant (shown in the comparison picker, left out of the league by default). For quick experiments, the Developer tab has an editor that registers a session-only "Custom dev" bot.

## Determinism and the hash

Orders come only from the seed, and bots are pure functions of the state (Zufall-fix derives its "randomness" from the seed and order index), so a (seed, bot A, bot B) triple always produces the same duel. The canonical duel log is JSON with a fixed key order: format, rules, seed, bots, the 30 orders, both playings with every step (bids, status, reason, winner, why, profit, capacities, scores), totals and result. The **log hash** is the 32-bit FNV-1a of `JSON.stringify(canonicalLog)` in 8 hex digits. The `hash` field of an exported file is not part of the hashed text. Seed and hash are shown large on the Arena and Replay screens, so two people can confirm they saw the same duel. On import the app checks every order against the rules again and, for known bots, re-runs the duel and compares hashes.

## Screens

1. **Arena**: pick bots and seed (or a random seed), then Play / Pause / Step forward / Step back / Reset / To end. Shows the current order, both revealed bids, the winner and why, capacity bars, running scores, a 60-step timeline with the seat swap marked, and the order log.
2. **Replay**: load by seed and bot pair, or from the session's finished duels or imports. Step through all 60 orders, each with an explanation (lower bid, seat A tie priority, only valid bid with the invalid reason, no valid bid).
3. **Leaderboard**: round robin of all league bots, every pair over N seeds (default 10), each duel with both seat orders. W/D/L, points (3/1/0), average score, orders won, invalid bids, plus a head-to-head matrix. Recompute button.
4. **Version comparison**: version X vs Y against the same 3 opponents on the same seeds. Per-opponent scores, total difference, and every order whose outcome changed (opponent, seed, playing, order #, X outcome vs Y outcome).
5. **Developer**: interface docs and example bot, custom bot editor, JSON export (textarea + download) and import (validated, loads into Replay).

## License

MIT, see `LICENSE`.
