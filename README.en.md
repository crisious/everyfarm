# Leaf Island Story

[한국어](README.md) · **English** · [中文](README.zh-CN.md) · [日本語](README.ja.md)

**Leaf Island Online · Browser-Based Multiplayer Cozy Island Life Game**

A cozy web game where you mingle with villagers in a warm island town and craft your own daily life through foraging, fishing, farming, and a 3-day schedule training loop. Invite friends to your island with just an invite code—no installation or dedicated server required.

[Play in Browser](https://crisious.github.io/everyfarm/) · [Gameplay Flow](#gameplay-flow) · [Island Content & Controls](#island-content-and-controls) · [Local Setup & Structure](#local-setup-and-structure)

![Town plaza of Leaf Island Story showing cherry blossom trees, villagers, top menu, bottom tool slots, and world map.](docs/images/game-overview.png)

## Gameplay Flow

1. **Explore the island, forage, and decorate your home.** Shake trees for fruit, fish by the river or ocean pier, catch butterflies, and plant flowers to brighten the village. Inside `My Home` (`내 집`), freely arrange 4 wallpapers, 3 floorings, and 8 pieces of indoor furniture.
2. **Boost your performance with 3-day schedule training.** Combine lessons, part-time jobs, and rest in `Training` (`육성`) to grow Stamina, Intellect, Sensitivity, Charm, Sociability, and Grace. Your stats affect every island activity—fishing, gathering, farming, the arena, contests, festival stages, music hall performances, shops, and villager friendships—and you can check active bonuses anytime in the `Stat Effects` (`능력 효과`) tab.
3. **Invite friends and play together in real time.** Open `Multi` (`멀티`) → `Open My Island (Create Invite Code)` in the top-right to share an invite link. Roam together, chat, use emotes, plant flowers, arrange furniture, and set off celebratory fireworks with no server setup.

## Island Content and Controls

- **East Farm 8-Chapter Story Quest (`Q`)**: Harvest, water crops, catch butterflies, pick fruit, and fulfill deliveries alongside farmkeeper Bori. Clearing Chapter 3 unlocks delivery orders that pay better than the shop, and earning reputation raises your Farmer Rank.
- **Seasonal Festival Grounds (`F`)**: Switch freely between the Spring Cherry Blossom Festival, Summer Fireworks Festival, Autumn Maple Harvest, and Winter Snowflake Festival at any time. Complete at least 3 of the 5 seasonal stamp-card missions to take the stage for medals and festival fame.
- **West Desert Arena Spectate & Sparring (`V`)**: Visit the West Desert Arena to watch exhibition bouts every 28 seconds with live commentary, a follow camera (`C`), winner predictions (`A`/`D`), and cheering (`Space`), or enter a sparring match yourself. Spectating can only start while you are inside the arena; elsewhere, the top `Arena Spectate` button appears dimmed and explains how to reach the arena when clicked.
- **South Island Music Hall (`M`)**: At the music hall at the end of the pier in the South Archipelago, buy and learn six instruments from the musician Sora: djembe, xylophone, ukulele, ocarina, handbells, and harp. Press the `1`–`5` keys or the on-screen pads as falling notes reach the line to play six songs and earn audience tips, stats, and skill based on your grade. Each instrument draws on one stat (Stamina, Intellect, Sensitivity, Charm, Sociability, or Grace) that widens its timing window, and there is also free play without a beat plus a jam bonus when you play together with friends.
- **Built-in Audio**: Includes synthesized background music and sound effects that adapt to seasons as well as indoor and outdoor spaces, plus the sounds of six instruments.

| Category | Controls |
| --- | --- |
| Move / Action | `WASD` or click on screen/minimap to move · `Space` / `E` to interact |
| Tool Slots | `1` Hand/Talk · `2` Fishing Rod · `3` Bug Net · `4` Watering Can · `5` Plant Flowers · `6` Place Furniture |
| Menu Shortcuts | `Q` Farm Quests · `F` Seasonal Festival · `V` Arena Spectate (in arena only, `C` toggle camera) · `M` Island Music Hall (in the South Archipelago; `1`–`5` pads while playing, `Esc` to stop) |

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
- [`docs/arena_view.js`](docs/arena_view.js) · [`docs/arena_show.js`](docs/arena_show.js) · [`docs/audio.js`](docs/audio.js): Arena spectate/sparring presentation and synthesized BGM/SFX and instrument sounds
