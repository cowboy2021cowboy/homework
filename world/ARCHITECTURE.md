# Liam's World (熊猫乐园) — architecture (v7.6)

Goal: a free-play 3D playground a 5-year-old who plays Roblox actually wants to come back to: **move, jump, collect, race, build, dress up, find pets** — with Chinese words appearing naturally in the world (exposure only, never a quiz).

```
world/
  index.html  style.css  world.js     <- what GitHub Pages serves (world.js is built)
  src/
    main.js                 wiring only: creates systems, runs the loop
    bjs.js                  the ONLY file that imports Babylon.js (swap renderer here)
    core/   loop.js         fixed 60 Hz timestep; physics never depends on frame rate
            physics.js      PURE logic (no renderer): boxes, islands, movers, spinning bars, trampolines, character controller
            input.js        keyboard + touch joystick + buttons + camera drag -> one intent object
            camera.js       smooth 3rd-person / car-chase camera
            audio.js        WebAudio sfx, device TTS for words
            save.js         per-child save (liam-world-v7:<profile>), sanitising, exposure event
    gfx/    kit.js          cached flat materials + primitives     avatar.js  panda + animation state machine
            pets.js  fx.js  confetti pool
    zones/  world.js        plaza island, home, build pad, roads, 3-stage obby in the sea, coins, signs
    systems/ vehicle.js build.js net.js(LocalNet: friendly bots; the seam for a future family room)
tests/world-physics.test.mjs   16 pure physics tests (node)
tests/world.e2e.py             browser tests (real WebGL2): autopilot finishes the whole obby, car, build, save, touch ...
```

## Why it feels different from the old games
* **Fixed-step physics + coyote time + jump buffer + variable jump height + step-up** – the same "feel" ingredients Roblox characters have.
* **Nothing punishes**: falling = bounce back to the last checkpoint (never loses progress); spinning bars knock you back, never reset; the car bumps softly and returns to the road.
* **Always something to do**: coins, 3 obby stages, trampolines, moving platforms, blinking tiles, 2 cars, 3 pets to find, wardrobe, block building, emotes, friendly bots.
* **Learning stays out of the way**: standing near a sign (跑 跳 家 车 建) speaks the word and emits `liam-world:exposure`. It is exposure, not a right/wrong answer, never recorded in the Forest.

## View and picture quality (v7.6)
* **First person is the default** (drag to look, finger right = look right, finger up = look up; paws swing in view; crosshair for building); the 👁/🎥 button (key V) switches to third person. The choice is saved in the child's save.
* Picture: MSAA, native pixel resolution (3x phones render at 1.5x), real-time soft shadows that follow the player, ACES tone mapping + contrast + vignette, gradient sky dome with sun, procedural grass and animated sea textures, smoother avatar geometry. If a device is slow the resolution drops step by step (never the game logic). `?low=1` or two failed starts = low mode (no shadows/MSAA/tone mapping).

## Learning content (v7.7)
* **听字找字 at the 字亭** (plaza, south): the voice says a character (recorded clip), four plaques stand around the pad, walk to the right one; 5 rounds. Only a *first answer the child really heard* is independent evidence (single character, skill `listening`, deduplicated, to the Forest of the active profile through `world/adapter.js`). Replays, retries, wrong-then-right and rounds with no sound are assisted and never scored; if the sound cannot play the target is ringed and the round says so.
* **字墙** inside the house: every character found on the first try is pinned (saved in the child's world save).
* **6 quests** (找到小猫 开一辆车 跳一跳 盖一个家 收集十个金币 过一关) shown as Chinese + pinyin + 🔊: word/sentence level, never scored.
* **Friendly bots greet in Chinese** (你好 欢迎 加油 谢谢) with a speech bubble and voice; signs (跑 跳 家 车 建) speak when you get close.
* Voice: recorded clips (`world/audio`, text->file map in `clips.js`; characters reuse the Hanzi Kart clips); gTTS voice is family-use only (see credits.html). No microphone is used anywhere in the world.

## Polish (v7.8)
Fountain (solid rim), windmill, lamp posts, fences, blossom trees, bushes, rocks, ~100 flowers, balloons, shoreline foam, butterflies and birds (`zones/decor.js`; repeated items are instances); panda cheeks and eye shine; house door/windows with flower boxes; glowing pad inlays; camera pulls in when a wall is behind the child; glassy HUD and a loading splash.

## Playground (v8.0)
`systems/play.js`: six toy stations east/south-east of the plaza on a tiny home-made rigid-body engine (ground circles, gravity, friction, a block "sleeps" until hit and the blocks above it wake when their support moves): bowling, block tower, cannon (lands exactly on the target ring), moon zone (`body.gscale`), banana peels and slide (`body.slip`), cannon `body.launch`. Toys reset by themselves. Nothing is scored; the six signs are word exposure only. Idea list inspired by the V6.1 prototype; no Havok or CDN.

## Character gates (v8.1)
`systems/gate.js`: each playground station is locked (🔒) until a short round: hear the station's character and pick it from 3 big cards (first answer that was really heard = one independent single-character listening event, via the adapter into the Forest), then say it after the panda and tap 👍 (no microphone, nothing recorded or scored). It never blocks for good (wrong answers replay the sound, two wrong light up the right card, ✕ closes). Open for 180 s, then asks again (spaced repetition inside play). Nothing is stored. Clips w23-w30 are Google Translate TTS (family use only).

## What he learns, coins and shops (v8.2)
- `systems/content.js`: gate/字亭 characters come from the Forest: today's route (+ what he practised today), tomorrow's due reviews and next new characters (computed on a copy, never saved), and random early characters. Audio for all 1092 curriculum characters is in `world/chars/<hex>.mp3` (Google Translate TTS, family use only; see credits).
- `systems/speak.js`: the say-it step may use the browser's SpeechRecognition. Phones/tablets only when the parent has switched ON online recognition (same `VoicePref` switch as the other games), computers use the on-device model if installed. The app never records, stores or uploads audio; tone-insensitive match; otherwise 👍.
- Coins (`wallet`, `earned`): +3/+1 gate answer, +2/+1 saying it, 字亭 rounds, +2 per star pickup. Shops (`zones/shops.js`, `systems/shop.js`): clothes, toys (live in the yard in front of the house), snacks (bag, shared with the pet), playground ticket (all stations open 8 min). Save fields added: wallet, earned, ownOutfits, ownHats, toys, food (repaired by `sanitize`).

## Parent card, garage, voices (v8.3)
`chinese.html` Parent area > Dashboard has a read-only "Panda Park" card (today's practised characters, reviews due now and tomorrow, wallet, purchases). The garage (车行) sells car paint (save fields `ownCarColors`, `carColor`). Shop voice clips w31-w36. Feeding a pet makes it hop.

## Speaking evidence (v8.4)
Forest `SKILLS` now includes `speaking`. After a gate opens (and only when listening is confirmed: parent switch ON), 60% of the time the park shows a character he already knows with no sound and no pinyin ("考考你"). A recognised first-try reading is recorded (`liam-world:speak` -> adapter -> Forest, +3 coins); wrong, unclear or retried readings are never recorded (small-child recognition is noisy), a retried success pays 1 coin.

## Data
* Save key `liam-world-v7:<profileId>` (new, separate from learning data). Corrupt / hand-edited saves are sanitised. `liam-world-boot` holds the crash counter (two failed starts -> low-resolution mode).
* Exposure event: `{id, source:'liam-world', profileId, word, skill:'exposure', correct:null, assisted:false, observedAt}`.

## Rebuild
`cd world && npm install && sh build.sh` (Babylon.js is bundled and tree-shaken, ~1.9 MB, no CDN).

## Not done (honest list)
Real multiplayer (needs a backend + parent approval; `net.js` is the seam), glTF models / skeletal animation, Havok physics, real-device tests (iPad/iPhone/Fire), frame-rate measurement on a real iPad.

## v8.5: mini map, main story, fair rides, locker
- `systems/minimap.js`: round mini map (top-left, turns with the camera) with nearby places, uncollected ⭐ and a red pin / rim arrow for the goal; tap it for the big map (north up, names, tap a place to set the goal). The goal is the current story step unless a place was tapped. A gold light beam marks the goal in the world. Pure drawing, no state of its own.
- `systems/story.js`: five chapters, 14 steps (字亭, 字门, 开口说, 小吃店, 储物柜, 售票处, 3 rides, 衣服店, 衣柜, 车, 车行, 跑酷). Each step has one character (heard, shown with pinyin, exposure only). Steps count in ANY order (`story.event(id)`), pay 2 coins once, a finished chapter pays 6 more. The story only counts deeds; Forest scoring is unchanged (hear-and-find, gates, speaking challenge). Progress = `story: [stepIds]` in the world save (sanitised: strings `[a-z0-9_]{1,24}`, max 80).
- `zones/rides.js` + `systems/rides.js`: fair in the south-east (x 6..22, z 14..31) with the ticket booth at its gate (9, 17.5). 旋转木马 (22 s), 摩天轮 (30 s), 海盗船 (22 s). Standing on a boarding pad starts the ride if a ticket is active (`play.ticketLeft() > 0`), otherwise a hint. While riding the avatar is placed on the seat each frame (input ignored); the big 下来 button always ends it. Each ride shows its character (马 / 轮 / 船).
- `zones/locker.js` + `systems/shop.js`: snacks are kept in the locker in front of the house (door swings open when you come near, badge shows what is inside). Walking into the ring (or the act button) lists the snacks; 吃 starts a 3.1 s animation (snack flies out, three bites with crumbs, hearts, hop, pet hops). The 🎒 button is gone.
- Test hooks: `__world.rides`, `story`, `map`, `lockerV`; `shop.eating`, `shop.openLocker()`.

## v9.0: islands, stations, travel map, learning-only coins
- `systems/islands.js`: five themed islands (home 🏠, park 🎡, shops 🛍️, candy 🍬, cars 🚗) that share the sea, the island body and the SAME coordinates; only one island's content is visible and solid at a time. `iso.cap(id, fn)` runs a builder and moves the new top-level meshes/nodes under `iso-<id>` (a root node: disabling it hides everything) and the new collision boxes into that island's list (swapped into `phys.boxes` on arrival; the list of the island you leave is snapshotted, so boxes added at run time are kept). Things that must stay visible everywhere (sea, island body, grass disc, foam, sky, avatar, effects) are never captured: `W.keep` lists the shared meshes from `buildWorld`/`buildDecor`.
- Each island changes the ground texture (`W.grass.material`), clear/fog colour and sky tint, and has its own decoration (`zones/islandDecor.js`). Arrival point = 6.5 m south of that island's station.
- `systems/travel.js`: every island has a station (`buildStation`); stepping on the ring at its door opens the travel map (five cards, free of charge), then a 3 s train animation and `iso.go(id)` half-way. Falling into the sea respawns at the current island's arrival point (home keeps the Obby checkpoints).
- Content: home = house, plaza, 字亭, locker, wardrobe, build pad, pets, Obby; park = 6 stations + 字门 + rides + ticket booth; shops = clothes + toys; candy = snack shop; cars = garage + cars. `SHOPS[id].island` decides; guards in `main.js` make gates/rides/learn/pickups/checkpoints/cars/locker/wardrobe/signs act only on their own island; `play.update(.., zone)` keeps the yard toys alive at home only.
- Coins: only learning pays (hear-and-find round, 字门, saying a character, speaking challenge, the three learning story steps = +3). Stars, rides, shopping, driving and the other story steps pay nothing; chapters pay no bonus.
- Story goals carry `isl`; a goal on another island makes the map point to the station ("车站 → 游乐场岛").

## v9.5: busy islands
- `zones/arcade.js` + `systems/arcade.js`: 11 game houses (every mini game, the cinema, the book shop and the Character Forest) on the island where they belong, cover picture on the front (`home/assets/<img>.webp`). The ring at the door asks; the game opens in a same-origin iframe on top of the park and the 3D loop stops. Links to `chinese.html` / `cinema.html` inside the game close it; mini games of the main app open with `chinese.html?go=<id>` and their `showMenu` is redirected.
- `systems/hunt.js`: one hear-and-find game per island (种花 抓气球 拆礼物 接糖果 开车找字), 6 rounds. Evidence and coin rules are the same as the 字亭.
- `systems/tasks.js`: daily card with five tasks per island, 6 things to find (counted aloud), two friends with two sentences each, the train. Saved as `tasks: {d, done, found, met}` and `stamps`; a new day starts a new card. Deeds only, never Forest evidence. All five = a stamp on the travel map.
- `islandDecor.js` keeps decoration away from all of these. Test: `tests/islands.e2e.py`.

## v9.8 spoken guidance (`src/systems/voice.js`)
Speaks toasts (Chinese only), coin rewards, new story tasks, an idle hint (max 4 per session, 60 s apart), the 🐼 button (goal + direction + distance) and a reply card for friends (`liam-world:friend` event from tasks.js). Uses `audio.clip` (recorded clip or device TTS); silent when sound is off or while a gate/learn/hunt/listening is active. No mic of its own; the reply 🎤 only uses `speak` when the parent switch confirmed it. No scoring, no coins, no new storage keys.
