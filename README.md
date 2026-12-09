# Bernargoat

**Name what nobody else sees.** A free, open-source, reverse-popularity trivia game for the browser. Every prompt has dozens of correct answers. Obvious ones are worth little, and the more obscure your correct answer, the more it scores.

Play it at the GitHub Pages URL for this repo. It's a static site: no build step, no server, no accounts, no ads, no trackers.

This is an original game in the same genre as *Krillion*, the viral rarity-trivia game. It has its own theme, scoring names and content, and it fixes several of Krillion's known problems (below).

---

## 1. How Krillion works

| Part | How Krillion does it |
|---|---|
| Core loop | 7 open-ended prompts ("Name a type of cloud"), one answer each |
| Timing | 3 s read lock, then a 25 s answer clock. Text in the box is auto-submitted at 0 |
| Scoring | 6 hand-assigned tiers: Plankton 10 · Too Clever 15 · Schooler 30 · Rare 60 · Deep Cut 85 · One in a Krillion 100. Points become "depth" (1 pt = 10 m) |
| Answer checking | Matches against a curated list (ignoring case and accents). Typos 1–2 letters off auto-correct. Unlisted answers go to an AI referee |
| Modes | Daily (same for all, streaks, percentile), Unlimited (seeded IDs), themed packs |
| Multiplayer | *Puffer Party*: turn-based "pass the puffer before it pops", public and private rooms, rated matchmaking |
| Meta | Streak-unlocked pixel buddies, achievements, emoji share grid |
| Business | Ads, a cookie/consent wall (300+ "partners"), paid ad removal, extras behind payment |

## 2. Flaws found

1. **The autocorrect exploit (the "James method").** Typos 1–2 letters off were silently corrected to the nearest answer, even rare ones. Players typed the same junk word into every prompt and let autocorrect find a Deep Cut. A streamer scored better than 99% of players *blindfolded*. The creator publicly said autocorrect was "getting way out of hand".
2. **No way out of a bad topic.** If nobody in the room knows anything about a prompt, you all sit through 25 dead seconds.
3. **An opaque AI referee.** Unlisted answers are judged by a black box. Players can't see why something was accepted or rejected, or what tier it got.
4. **Rejections teach nothing.** A wrong answer just fails. Common misconceptions (a pterodactyl is not a dinosaur) are a chance to teach that gets wasted.
5. **Ambiguous answers are silently decided** (e.g. "Adams" as a US president).
6. **You never see what you missed.** No full answer list after a round, so you don't learn the deep cuts.
7. **Turn-based party mode leaves people idle,** and eliminated players just watch.
8. **Rarity is static.** In a party, two people giving the same "rare" answer both get full rare points.
9. **Ads, a consent wall and paywalled extras** on a simple word game.
10. **No custom content.** Friend groups can't add their own in-jokes or class topics.
11. **Colour-only tier cues** (an accessibility gap).

## 3. What Bernargoat does differently

| # | Improvement | Fixes |
|---|---|---|
| 1 | **Topic skip vote.** During the read window (and until someone locks an answer), anyone can vote to skip. If the threshold is met, the topic is swapped. The threshold is configurable: *more than half* (default), two-thirds, everyone, or any one player. You can also set max skips per game or turn skipping off. | 2 |
| 2 | **Forgiving answer checking that can't be farmed.** Typos, plurals, surnames ("Lincoln"), short forms ("swim", "Cali"), distinctive words ("Romeo"), numbers vs. Roman numerals ("Henry 8") and extra words ("an oak *tree*", "bald eagle", "a murder of crows") are all accepted automatically, with no confirm step. Against junk-word farming: the first letter must match, obvious answers get generous typo tolerance but rare ones need closer spelling, big corrections and partial names of Star+ answers pay **60%**, and a word you already tried in an earlier round only counts if it's spelled exactly. Choose Strict / Standard / Lenient. | 1 |
| 3 | **Keep guessing.** Unlimited tries until the clock runs out by default; hosts can cap it at 1, 3 or 5. | — |
| 4 | **Room appeals instead of an AI referee.** If your answer isn't on the list, you can appeal. After the round, the rest of the room votes, and a majority accepts it as a Star. It's transparent and social. | 3 |
| 5 | **"Nope" explanations.** Common wrong answers get a one-line explanation ("A pterosaur, not a dinosaur", "Ends in -alogy!") | 4 |
| 6 | **Ambiguity hints.** "Which Adams? John or John Quincy?" doesn't cost a try. | 5 |
| 7 | **Full answer reveal.** After every round, see every accepted answer grouped by tier, with yours highlighted. | 6 |
| 8 | **Lone-star bonus.** +20 if nobody else in the room gave your answer. Rarity is relative to *your* room, not just to the list. | 8 |
| 9 | **Two party modes.** *Classic*: everyone answers at the same time, so nobody waits. *Fuse*: an original pass-the-fuse mode. The fuse shrinks 1 s per pass, there are no repeats, and you have lives. | 7 |
| 10 | **Custom topics.** Paste a prompt plus answers (optionally tiered `1:`–`5:`, aliases with `/`) and play them in any room. | 10 |
| 11 | **Challenge links.** Finish a solo game and share a link that replays the exact same prompts with the same rules, showing your score to beat. | — |
| 12 | **Shape *and* colour per tier** (moon, ringed planet, star, nebula, quasar diamond), reduced-motion support, and keyboard-only play (Enter to submit, Enter again to accept a correction). | 11 |
| 13 | **No ads, no consent wall, no accounts, no trackers.** Stats live in your browser and can be exported. | 9 |
| 14 | **The plunge.** Every answer launches into deep space with a warp starfield, a depth gauge and a distance counter (384,400 km → 12.9 billion light-years). Each rarity zone it passes gets a ping and a beat of suspense. Then it lands with a burst, sound and haptics that scale with rarity, plus a points count-up, deep-streak and first-ever badges, and a round trail in the HUD. Tap or Enter to skip. Calmer with *Reduce motion*. | — |
| 15 | **Characters and Blorb.** Each player picks an emoji character or uploads their own photo (cropped to a small square and shared only with the room). In party games, players sit in a ring around Blorb, a goo creature who swells and turns red as the clock runs down. When time runs out, Blorb fires a goo blob at whoever timed out. In Fuse, that's the player holding the fuse; in classic, it's everyone who didn't answer. | — |
| 16 | **Twisty prompts.** 108 more topics written the way the best obscurity prompts are: a constraint or angle rather than a plain category ("something that has teeth but isn't an animal", "a capital that isn't its country's largest city", "a country with a star on its flag"), plus three new categories: Everyday, Screen and Music. New categories switch on automatically for returning players. | — |
| 17 | **Pixel-arcade makeover.** A title screen with a bobbing logo, splash stickers and an arrow-key menu, over a parallax pixel world (mountains, a city with flickering windows, block ground, fireflies) that turns red when the clock runs low. Chunky bevelled panels and pixel fonts throughout, chiptune sound effects and an optional music loop. Solo got real game loops: XP and levels, coins, a 🔥 combo meter, power-ups (+10s, Scout, Double) in free play, 20 trophies, an answer codex per topic, flying coin loot, and big end-of-game banners. Dailies and challenge links stay power-up free. | — |

### Scoring

| Tier | | Points |
|---|---|---|
| 🌙 Moon | obvious | 10 |
| 🪐 Planet | solid | 25 |
| ⭐ Star | rare | 50 |
| 🌌 Nebula | deep cut | 75 |
| 💠 Quasar | one in a billion | 100 |

Plus a +20 lone-star bonus (party). Room-approved appeals score as Stars.

## 4. Tech

- `js/data.js` … `js/data10.js`: 309 topics in 10 categories, ~41,000 answers with tiers, aliases, "nope" notes and ambiguity hints. `data3.js` builds letter-rule topics ("a country with a Z", "an animal with a double letter") from the base lists, keeping their rarity tiers and explaining near-misses ("France doesn't end in A").
- `js/engine.js`: normalisation (accents, articles, `C++`/`C#`, "Sea of …"), matching, typo distance (OSA), scoring, seeded RNG, custom-topic parser.
- `js/game.js`: the host-authoritative state machine (classic + fuse, skip votes, appeals, lone-star). It can be unit-tested in Node.
- `js/net.js`: party rooms with no game server. The host's browser runs the game. Guests and host exchange small JSON messages through free public MQTT-over-WebSocket brokers (HiveMQ, EMQX, Mosquitto, with automatic fallback). The room code is the topic. (WebRTC was tried first but failed on many NATs without a TURN server.)
- `js/dive.js`: the answer-reveal animation (canvas warp, gauge, Web Audio sounds, haptics).
- `js/arena.js`: the party arena (seat ring, Blorb's inflation and goo shots).
- `js/world.js`: the pixel parallax background.
- `js/chip.js`: WebAudio chiptune sound effects and music.
- `js/meta.js`: XP, levels, coins, trophies and the answer codex (stored only in your browser).
- `js/app.js` + `css/style.css`: the UI.

Run locally:

```bash
python3 -m http.server 8765
```

### Known limitations
- Rooms use public test brokers. Anyone who knows a room code could join, and the relay isn't guaranteed. For anything serious, point `BROKERS` in `js/net.js` at your own broker.
- If the host closes their tab, the room ends. There's no host migration.
- The daily is the same per calendar day in each player's local time zone, and each device gets one go: leaving or reloading mid-run locks it in with the score so far.
