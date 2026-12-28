# Leaf Island Story

[한국어](README.md) · **English** · [中文](README.zh-CN.md) · [日本語](README.ja.md)

**Leaf Island Online · Browser-Based Multiplayer Cozy Island Life Game**

A cozy web game where you mingle with villagers in a warm island town and craft your own daily life through foraging, fishing, farming, and a 3-day schedule training loop. Invite friends to your island with just an invite code—no installation or dedicated server required.

[Play in Browser](https://crisious.github.io/everyfarm/) · [Gameplay Flow](#gameplay-flow) · [Island Content & Controls](#island-content-and-controls) · [Local Setup & Structure](#local-setup-and-structure)

![Town plaza of Leaf Island Story showing cherry blossom trees, villagers, top menu, bottom tool slots, and world map.](docs/images/game-overview.png)

## Gameplay Flow

1. **Explore the island, forage, and decorate your home.** Shake trees for fruit, fish by the river or ocean pier, catch butterflies, and plant flowers to brighten the village. Inside `My Home` (`내 집`), freely arrange 4 wallpapers, 3 floorings, and 8 pieces of indoor furniture.
2. **Boost your performance with 3-day schedule training.** Combine lessons, part-time jobs, and rest in `Training` (`육성`) to grow Stamina, Intellect, Sensitivity, Charm, Sociability, and Grace. Your stats affect every island activity—fishing, gathering, farming, the arena, contests, festival stages, music hall performances, shops, and villager friendships—and you can check active bonuses anytime in the `Stat Effects` (`능력 효과`) tab.
3. **Invite friends and play together in real time.** Open `Multi` (`멀티`; on a phone, `Menu` (`메뉴`) → `Multi`) → `Open My Island (Create Invite Code)` in the top-right to share an invite link. Roam together, chat, use emotes, plant flowers, arrange furniture, and set off celebratory fireworks with no server setup.

## Island Content and Controls

- **East Farm 8-Chapter Story Quest (`Q`)**: Harvest, water crops, catch butterflies, pick fruit, and fulfill deliveries alongside farmkeeper Bori. Clearing Chapter 3 unlocks delivery orders that pay better than the shop, and earning reputation raises your Farmer Rank.
- **Seasonal Festival Grounds (`F`)**: Switch freely between the Spring Cherry Blossom Festival, Summer Fireworks Festival, Autumn Maple Harvest, and Winter Snowflake Festival at any time. Complete at least 3 of the 5 seasonal stamp-card missions to take the stage for medals and festival fame.
- **West Desert Arena Spectate & Sparring (`V`)**: Visit the West Desert Arena to watch exhibition bouts every 28 seconds with live commentary, a follow camera (`C`), winner predictions (`A`/`D`), and cheering (`Space`), or enter a sparring match yourself. Spectating can only start while you are inside the arena; elsewhere, the top `Arena Spectate` button appears dimmed and explains how to reach the arena when clicked.
- **South Island Music Hall (`M`)**: At the music hall at the end of the pier in the South Archipelago, buy and learn six instruments from the musician Sora: djembe, xylophone, ukulele, ocarina, handbells, and harp. Press the `1`–`5` keys or the on-screen pads as falling notes reach the line to play six songs and earn audience tips, stats, and skill based on your grade. Each instrument draws on one stat (Stamina, Intellect, Sensitivity, Charm, Sociability, or Grace) that widens its timing window, and there is also free play without a beat plus a jam bonus when you play together with friends.
- **Leaf Journal (`T` Today's Tasks · `B` Collection)**: Open it with the `Journal` (`수첩`) button at the top. Five new tasks appear every day at 5 a.m.; each one you finish earns 1 Leaf Stamp, and finishing all five adds 2 bonus stamps. The collection has 36 entries—12 fish, 8 butterflies, 12 crops, and 4 fruits and flowers—and donating them to the curator Sol at the Leaf Museum in the Northern Snow Mountains fills the exhibits, with a reward each time you complete a set. Spend your stamps in the `Stamp Exchange` (`스탬프 교환`) tab on 4 limited furniture items and 4 cosmetic parts.
- **The 300-Day Recital and Ending Album (`L`)**: From day 300 of training you can hold your recital, and it is up to you whether to hold it now or put it off. Depending on the stats you have raised and what you have done, you reach one of 14 endings—Leaf Island Village Chief, Arena Master, Forest Atelier Painter, and more—and the endings you have seen and your past records stay in the journal's `Album` (`앨범`) tab across generations. Discovering a new ending earns bells and stamps, and when you start a new generation, the endings you have found add a legacy bonus to your starting stats. You can also keep living on the same island after the recital.
- **Contest Rivals**: Each of the four contests (Art & Music, Charm & Grace, Stamina & Martial Arts, Knowledge Quiz) has its own named rival: Arin, Sei, Danu, and Rumi. The reply you give after a match (friendship or rivalry) builds your bond, from strangers all the way to best friends or lifelong rivals, and each new bond stage brings a gift of bells and stats. You never lose anything by losing a match.
- **Expeditions (`X`)**: From the journal's `Adventure` (`모험`) tab, set out on one of four expeditions: the Snow Mountain Cave, the Desert Ruins, the Deep Forest, and the Shipwreck. Start from that region's trailhead and you pass five steps (path, path, camp, path, guardian), with each choice button showing its success chance worked out from your current stats. You get 3 supplies, refilled every day at 5 a.m., and failing costs only stamina, so every material you have picked up stays with you. Reach the end and the chest holds bells, materials, and a chance at one of twelve expedition treasures.
- **Meteor Nights (`N`)**: They come three times a week (always on Saturday), from 7 p.m. to 5 a.m. in real local time. Press `Make a Wish` (`소원 빌기`) while a shooting star is passing and you are outdoors, up to 5 wishes a night, and the next day that many star pieces lie on the village beach. If a friend beside you uses the sparkle emote, the wish becomes a shared one and brings one more star piece (up to 2 a night).
- **Crafting & Cooking (`K`)**: Turn expedition materials, star pieces, crops, fish, and fruit into 13 recipes. The 7 lunch boxes raise the success chance of your choices for one expedition, and the 6 pieces of furniture (3 outdoor, 3 indoor) can be placed on the island and in your home. You know a few recipes from the start and learn the rest through play—setting out, camping, making wishes—and spare materials can be sold.
- **Villager Stories (`R` villager window · `G` the journal's Villagers tab)**: The four animal villagers (Bamtori, Boksil, Mochi, and Dubu) say things that fit the season, the time of day, your friendship, and what you did lately, and they ask small favors plus longer stories that open as friendship grows. You can hold two requests at a time; none of them expire, and dropping one costs nothing. Each villager accepts one gift a day (the tastes you discover are noted in the journal), and on their real-calendar birthday there is a birthday party (a late greeting still works for five days). Act at a villager's front door to visit their home. On Tuesdays, Thursdays, Saturdays, and Sundays a traveling visitor (a peddler, a carpenter, a guide, or a cook) stands east of the village plaza. Click or tap a villager or visitor, or press `R` next to them, to open their window.
- **Keeping Your Save and Add to Home Screen**: Progress is stored only in your browser (no account, no server). In the `Profile` (`프로필`) window (on a phone, `Menu` (`메뉴`) → `Profile`), `Export / Import Save` (`저장 내보내기 · 가져오기`) lets you take your save out as a file or as text and bring it into another browser or device. Before importing, the game shows your current save and the incoming one side by side, and it first keeps a copy of the current save in its save archive. On a phone you can add the game to your home screen as an icon. On iPhone and iPad, Safari may delete a site's data after 7 days without a visit, and an app added to the home screen has its own separate storage and starts with an empty island, so export your save in Safari first and then import it inside the home-screen app.
- **First-Play Guide**: A new island shows a short seven-step guide as a single line, from walking to opening the journal. You can turn it off or back on in the journal's `Villagers` (`주민`) tab.
- **Built-in Audio**: Includes synthesized background music and sound effects that adapt to seasons as well as indoor and outdoor spaces, plus the sounds of six instruments.

| Category | Controls |
| --- | --- |
| Move / Action | `WASD` or click on screen/minimap to move · `Space` / `E` to interact |
| Tool Slots | `1` Hand/Talk · `2` Fishing Rod · `3` Bug Net · `4` Watering Can · `5` Plant Flowers · `6` Place Furniture |
| Menu Shortcuts | `Q` Farm Quests · `F` Seasonal Festival · `V` Arena Spectate (in arena only, `C` toggle camera) · `M` Island Music Hall (in the South Archipelago; `1`–`5` pads while playing, `Esc` to stop) · `T` Today's Tasks · `B` Collection · `L` Album · `X` Expeditions · `N` Meteor Night · `K` Crafting & Cooking · `G` Villagers tab (Leaf Journal) · `R` window of the villager or visitor next to you |

## Local Setup and Structure

As a static web application, the [`docs/`](docs/) directory is deployed directly to GitHub Pages. To run it locally, serve `docs/` with any static file server and visit `http://127.0.0.1:8000`.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

- [`docs/index.html`](docs/index.html) · [`docs/style.css`](docs/style.css): Game canvas and top/bottom HUD layout
- [`docs/game.js`](docs/game.js) · [`docs/balance.js`](docs/balance.js): World exploration, gathering, interior customization, 3-day training schedule, and stat calculations
- [`docs/multiplayer.js`](docs/multiplayer.js): Invite-code-based real-time multiplayer synchronization
- [`docs/farm_quest.js`](docs/farm_quest.js) · [`docs/festival.js`](docs/festival.js): East Farm 8-chapter quest/delivery system and four-season festival stage
- [`docs/music.js`](docs/music.js): South island music hall instruments, songs, timing judgement, and rewards
- [`docs/collection.js`](docs/collection.js) · [`docs/daily.js`](docs/daily.js): Leaf Journal collection and museum, daily tasks, and stamp exchange
- [`docs/ending.js`](docs/ending.js) · [`docs/rival.js`](docs/rival.js): The 300-day recital's 14 endings, album, and legacy bonus, plus contest rival bonds
- [`docs/explore.js`](docs/explore.js) · [`docs/starnight.js`](docs/starnight.js) · [`docs/craft.js`](docs/craft.js): The four expeditions' steps, events, and treasures, meteor night dates and wishes, and the materials and 13 recipes
- [`docs/story.js`](docs/story.js): Villager stories (lines, requests, gifts, birthdays, home visits, traveling visitors) and the first-play guide
- [`docs/save_guard.js`](docs/save_guard.js): Keeps the original of a save that cannot be read, tells the player, and restores the last good save; also save export and import
- [`docs/manifest.webmanifest`](docs/manifest.webmanifest) · [`docs/icons/`](docs/icons/): App info and icons used when the game is added to a home screen
- [`docs/arena_view.js`](docs/arena_view.js) · [`docs/arena_show.js`](docs/arena_show.js) · [`docs/audio.js`](docs/audio.js): Arena spectate/sparring presentation and synthesized BGM/SFX and instrument sounds
