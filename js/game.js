/* =========================================================================
   Harvest Hollow — Main loop, order generation, day cycle, boot
   ========================================================================= */
(function (global) {
  "use strict";
  const D = global.GameData, S = global.State;

  const Game = {
    /* ---- order generation ---- */
    makeOrder() {
      const lvl = S.data.level;
      // pool of items the player can plausibly produce
      const pool = D.CROP_ORDER.filter(id => D.CROPS[id].unlockLevel <= lvl);
      Object.values(D.PRODUCTS).forEach(p => { if (p.unlockLevel <= lvl) pool.push(p.id); });
      Object.values(D.ANIMALS).forEach(a => { if (a.unlockLevel <= lvl) pool.push(a.gives); });

      const count = lvl < 2 ? 1 : (Math.random() < 0.45 ? 2 : 1);
      const chosen = [];
      const used = new Set();
      for (let i = 0; i < count; i++) {
        let id, tries = 0;
        do { id = pool[Math.floor(Math.random() * pool.length)]; tries++; } while (used.has(id) && tries < 8);
        used.add(id);
        const qty = 1 + Math.floor(Math.random() * (lvl < 3 ? 2 : 3));
        chosen.push({ id, qty });
      }
      // reward scales with item value
      let coins = 0, xp = 0;
      chosen.forEach(it => { const v = D.ITEMS[it.id].sell; coins += Math.round(v * it.qty * 1.6); xp += Math.round(v * it.qty * 0.12); });
      const cust = D.CUSTOMERS[Math.floor(Math.random() * D.CUSTOMERS.length)];
      const gems = Math.random() < 0.18 ? 1 : 0;
      return { id: "o" + Date.now() + Math.floor(Math.random() * 999), name: cust.name, face: cust.face, items: chosen, coins, xp, gems };
    },

    ensureOrders() {
      while (S.data.orders.length < 3) S.data.orders.push(this.makeOrder());
    },

    /* ---- ambient day/weather cycle ---- */
    advanceTime() {
      const order = ["morning", "day", "evening", "night"];
      const i = order.indexOf(S.data.timeOfDay);
      S.data.timeOfDay = order[(i + 1) % order.length];
      if (Math.random() < 0.4) {
        const w = ["sunny", "sunny", "cloudy", "rainy"];
        S.data.weather = w[Math.floor(Math.random() * w.length)];
        // rain auto-waters crops
        if (S.data.weather === "rainy") {
          S.data.plots.forEach(p => { if (p.crop && !p.watered) { p.watered = true; p.plantedAt -= D.CROPS[p.crop].grow * 0.12 * 1000; } });
          FX.toast("🌧️ Rain waters your crops!", "info");
        }
      }
      this.applySky();
      global.UI.refreshHUD();
      S.save();
    },

    applySky() {
      const sky = document.getElementById("sky");
      const device = document.getElementById("screen");
      ["t-morning", "t-day", "t-evening", "t-night"].forEach(c => device.classList.remove(c));
      device.classList.add("t-" + S.data.timeOfDay);
    },

    /* ---- main tick ---- */
    tick() {
      S.refreshEnergy();
      // visual refresh of growing crops
      if (!document.getElementById("modalHost") || document.getElementById("modalHost").hidden)
        Farm.updateGrid();
      // refresh any open craft sheet timers
      if (global.UI.currentModal == null) { /* sheet screens handled below */ }
      const title = document.getElementById("sheetTitle");
      if (!document.getElementById("modalHost").hidden && title && title.textContent === "Workshop") global.UI.renderCraft();

      global.UI.refreshHUD();
      global.UI.refreshOrderRail();
    },

    boot() {
      const isNew = S.load();
      S.refreshEnergy();
      this.ensureOrders();
      this.applySky();

      Farm.renderScene();
      Farm.renderGrid();
      global.UI.init();
      global.UI.refreshHUD();
      global.UI.refreshSeedTray();
      global.UI.refreshOrderRail();

      // give brand-new players a couple of free starter seeds
      if (isNew) {
        S.addItem("seed_radish", 3);
        S.addItem("seed_strawberry", 2);
        S.save();
        setTimeout(() => global.UI.openModal("mail"), 900);
      }

      // loops
      setInterval(() => this.tick(), D.TICK_MS);
      setInterval(() => this.advanceTime(), 45000); // gentle day cycle
      setInterval(() => S.save(), 15000);

      // hide splash
      setTimeout(() => {
        const sp = document.getElementById("splash");
        sp.classList.add("hide");
        setTimeout(() => sp.remove(), 600);
      }, 1400);

      // first-time tip
      if (isNew) setTimeout(() => FX.toast("Tap a plot, pick a seed 🌱, then water & harvest!", "info"), 2000);
    }
  };

  global.Game = Game;
  document.addEventListener("DOMContentLoaded", () => Game.boot());
})(window);
