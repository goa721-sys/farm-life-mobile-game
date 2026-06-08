# 🌾 Harvest Hollow — Cozy Farm Life

A polished, original mobile-style **farm management game prototype** built with
plain HTML, CSS, and JavaScript — no build step, no dependencies, no third-party
game assets. You inherit a small countryside farm and restore it into a thriving
farm village.

> 100% original work: original title, UI, characters, art style, copy, and
> systems. No real game names, logos, layouts, maps, or proprietary mechanics
> are used. Visuals are drawn with CSS/SVG and platform emoji.

## ▶️ How to play

Open `index.html` in any modern browser (desktop or mobile). No server needed.

```
# optional: serve it locally
python3 -m http.server 8000
# then visit http://localhost:8000
```

The game is framed as a phone screen and is fully touch/click friendly.

### Core loop
1. **Pick a seed** — tap an empty tilled plot (or the seed tray) and choose a crop.
2. **Plant** — tap a plot to plant the selected seed (costs 1 energy).
3. **Water** — tap a growing crop to water it 💧 (faster growth + double yield).
4. **Wait & harvest** — a progress ring shows growth; tap when it's ready ✨.
5. **Store & sell** — harvest goes to your **Barn**; sell for coins or save it.
6. **Complete orders** — fulfil villager requests on the **Order Board** and
   ship them with the **Delivery Hub** truck 🚚.
7. **Craft** — turn crops into jam, flour, butter, crates & sauce in the **Workshop**.
8. **Level up** — earn XP to unlock new crops, animals, buildings & bigger rewards.
9. **Expand** — clear locked farmland to grow even more.

## 🎮 Features in this first playable version

- **4×3 crop grid** with 6 starting plots + expandable locked land
- **5 crops**: Radish, Strawberry, Corn, Potato, Tomato (staged growth visuals)
- Planting, watering, growth timers, harvesting, double-yield for watered crops
- **Barn inventory** with sell / sell-all
- **Seed Shop** + handy gem items (water-all, energy pack)
- **Workshop** with 5 recipes and timed crafting slots
- **Order Board** with procedurally generated villager orders + delivery truck
- **Hollow Village / Market** screen with stalls, NPCs and a delivery hub
- **Harvest Album** collection screen
- **HUD**: level, XP bar, coins, gems, energy, weather, time-of-day
- Service rails: mail, daily gifts, seasonal events, delivery hub (with live-service placeholders)
- Coins + XP economy, level-up rewards, energy regen over time
- Day/night tint cycle + dynamic weather (rain auto-waters crops)
- **Local save** (localStorage) with auto-save and reset
- Juicy FX: floating rewards, particle bursts, confetti, level-up banners, toasts

## 🗂️ Project structure

```
index.html        # screens, HUD, dock, modal host
css/styles.css    # all cozy/premium styling, animations, FX
js/data.js        # crops, animals, products, buildings, level curve, config
js/state.js       # game state, save/load, economy + XP helpers
js/fx.js          # toasts, floating numbers, particles, confetti, level-up
js/farm.js        # farm scene + plot grid rendering & plant/water/harvest
js/ui.js          # HUD, screens (shop/barn/craft/orders/town/album), modals
js/game.js        # main loop, order generation, day/weather cycle, boot
```

## 🔮 Built to expand (live-service ready)

The structure intentionally leaves room for future online/seasonal features,
surfaced today as UI placeholders:

- Friend visits, co-op farms & farm community
- Seasonal events + limited-time crops/decorations
- Market rankings & leaderboards
- **Delivery Hub** designed to later connect to real partner-farm produce
  coupons, seasonal produce boxes, or reservation links — no real delivery is
  implemented in this prototype.

## 💎 Monetization direction (not pay-to-win)

Designed for cosmetic/convenience monetization only: decorations, skins,
storage expansion, convenience boosts, a season pass, optional ads, and
limited-time event items. Core farming progression is always earnable in-game.
