/* =========================================================================
   Harvest Hollow — Game Data (original content, no third-party assets)
   All crops, products, buildings, animals and config live here.
   ========================================================================= */
(function (global) {
  "use strict";

  // ---- Crops -------------------------------------------------------------
  // grow = total seconds to mature. Tuned short for a snappy prototype.
  const CROPS = {
    radish: {
      id: "radish", name: "Radish", emoji: "🌶️", sprite: "radish",
      color: "#ff7a9c", seedCost: 8, sell: 18, xp: 4,
      grow: 18, stages: 3, unlockLevel: 1,
      desc: "Crisp and quick — the first crop every farmer learns."
    },
    strawberry: {
      id: "strawberry", name: "Strawberry", emoji: "🍓", sprite: "strawberry",
      color: "#ff5a6e", seedCost: 16, sell: 38, xp: 8,
      grow: 36, stages: 3, unlockLevel: 1,
      desc: "Sweet red berries the whole village adores."
    },
    corn: {
      id: "corn", name: "Corn", emoji: "🌽", sprite: "corn",
      color: "#ffce47", seedCost: 24, sell: 55, xp: 11,
      grow: 54, stages: 4, unlockLevel: 2,
      desc: "Tall golden stalks that sway in the breeze."
    },
    potato: {
      id: "potato", name: "Potato", emoji: "🥔", sprite: "potato",
      color: "#c79a5b", seedCost: 30, sell: 72, xp: 14,
      grow: 70, stages: 3, unlockLevel: 3,
      desc: "Hearty roots, perfect for hearty meals."
    },
    tomato: {
      id: "tomato", name: "Tomato", emoji: "🍅", sprite: "tomato",
      color: "#ff5d3b", seedCost: 40, sell: 96, xp: 18,
      grow: 90, stages: 4, unlockLevel: 4,
      desc: "Plump and juicy — the pride of the greenhouse."
    }
  };
  const CROP_ORDER = ["radish", "strawberry", "corn", "potato", "tomato"];

  // ---- Animal products (passive, collected over time) --------------------
  const ANIMALS = {
    chicken: { id: "chicken", name: "Chicken", emoji: "🐔", gives: "egg", produceName: "Egg", produceEmoji: "🥚", every: 40, sell: 22, xp: 5, unlockLevel: 2 },
    cow:     { id: "cow", name: "Cow", emoji: "🐄", gives: "milk", produceName: "Milk", produceEmoji: "🥛", every: 75, sell: 48, xp: 10, unlockLevel: 3 },
    sheep:   { id: "sheep", name: "Sheep", emoji: "🐑", gives: "wool", produceName: "Wool", produceEmoji: "🧶", every: 110, sell: 70, xp: 15, unlockLevel: 5 }
  };

  // ---- Processed goods (workshop) ----------------------------------------
  const PRODUCTS = {
    jam:    { id: "jam", name: "Berry Jam", emoji: "🍯", time: 30, sell: 120, xp: 22, unlockLevel: 2,
              inputs: { strawberry: 2 } },
    flour:  { id: "flour", name: "Corn Flour", emoji: "🌾", time: 40, sell: 150, xp: 26, unlockLevel: 3,
              inputs: { corn: 3 } },
    butter: { id: "butter", name: "Butter", emoji: "🧈", time: 50, sell: 190, xp: 30, unlockLevel: 4,
              inputs: { milk: 2 } },
    crate:  { id: "crate", name: "Wooden Crate", emoji: "📦", time: 25, sell: 90, xp: 16, unlockLevel: 2,
              inputs: { potato: 1, corn: 1 } },
    ketchup:{ id: "ketchup", name: "Tomato Sauce", emoji: "🥫", time: 55, sell: 230, xp: 36, unlockLevel: 5,
              inputs: { tomato: 3 } }
  };

  // All sellable / storable item lookup (crops + animal produce + products)
  function buildItemIndex() {
    const idx = {};
    CROP_ORDER.forEach(id => { const c = CROPS[id]; idx[id] = { id, name: c.name, emoji: c.emoji, sell: c.sell, kind: "crop" }; });
    Object.values(ANIMALS).forEach(a => { idx[a.gives] = { id: a.gives, name: a.produceName, emoji: a.produceEmoji, sell: a.sell, kind: "produce" }; });
    Object.values(PRODUCTS).forEach(p => { idx[p.id] = { id: p.id, name: p.name, emoji: p.emoji, sell: p.sell, kind: "product" }; });
    return idx;
  }

  // ---- Buildings (scene placement + unlock) ------------------------------
  const BUILDINGS = {
    farmhouse:  { id: "farmhouse", name: "Farmhouse", emoji: "🏡", unlockLevel: 1 },
    seedshop:   { id: "seedshop", name: "Seed Shop", emoji: "🏪", unlockLevel: 1 },
    orderboard: { id: "orderboard", name: "Order Board", emoji: "📋", unlockLevel: 1 },
    storage:    { id: "storage", name: "Storage Box", emoji: "🧰", unlockLevel: 1 },
    workshop:   { id: "workshop", name: "Workshop", emoji: "🏭", unlockLevel: 2 },
    deliveryhub:{ id: "deliveryhub", name: "Delivery Hub", emoji: "🚚", unlockLevel: 1 },
    greenhouse: { id: "greenhouse", name: "Greenhouse", emoji: "🏛️", unlockLevel: 4 }
  };

  // ---- Level curve -------------------------------------------------------
  // XP required to reach the *next* level from current level.
  function xpForLevel(level) {
    return Math.round(100 * Math.pow(1.35, level - 1));
  }

  // Rewards / unlock notices per level
  const LEVEL_UNLOCKS = {
    2: { coins: 80, gems: 1, note: "Corn seeds, Chickens & the Workshop unlocked!" },
    3: { coins: 120, gems: 1, note: "Potato seeds, Cows & Corn Flour unlocked!" },
    4: { coins: 180, gems: 2, note: "Tomato seeds, Butter & the Greenhouse unlocked!" },
    5: { coins: 260, gems: 2, note: "Sheep & Tomato Sauce unlocked!" },
    6: { coins: 340, gems: 3, note: "Bigger orders & better rewards!" }
  };

  // ---- Order templates ---------------------------------------------------
  const CUSTOMERS = [
    { name: "Granny Maple", face: "👵" },
    { name: "Chef Pepe", face: "👨‍🍳" },
    { name: "Mailman Tom", face: "👨" },
    { name: "Miss Daisy", face: "👩‍🦰" },
    { name: "Captain Reed", face: "🧑‍✈️" },
    { name: "Baker Lou", face: "🧑‍🍳" }
  ];

  global.GameData = {
    CROPS, CROP_ORDER, ANIMALS, PRODUCTS, BUILDINGS,
    CUSTOMERS, LEVEL_UNLOCKS,
    xpForLevel, buildItemIndex,
    ITEMS: buildItemIndex(),
    GRID_COLS: 4,
    GRID_ROWS: 3,
    SAVE_KEY: "harvest_hollow_save_v1",
    MAX_ENERGY_BASE: 40,
    TICK_MS: 1000
  };
})(window);
