/* =========================================================================
   Harvest Hollow — Game State, persistence & core economy helpers
   ========================================================================= */
(function (global) {
  "use strict";
  const D = global.GameData;

  const State = {
    data: null,

    /* ---- new game ---- */
    fresh() {
      const plots = [];
      for (let i = 0; i < D.GRID_COLS * D.GRID_ROWS; i++) {
        // first 6 plots tilled & free, rest are locked land to expand into
        plots.push({ id: i, unlocked: i < 6, crop: null, plantedAt: 0, watered: false });
      }
      return {
        version: 1,
        name: "Farmer Robin",
        level: 1,
        xp: 0,
        coins: 150,
        gems: 5,
        energy: D.MAX_ENERGY_BASE,
        maxEnergy: D.MAX_ENERGY_BASE,
        lastEnergyTs: Date.now(),
        plots,
        inventory: {},          // itemId -> count
        animals: [],            // {type, lastCollect, ready}
        crafts: [],             // {productId, startedAt, ready} active workshop jobs
        craftSlots: 2,
        orders: [],             // active order board
        completedOrders: 0,
        cropsHarvested: 0,
        seenCrops: {},          // album discovery
        weather: "sunny",
        timeOfDay: "day",
        startedAt: Date.now(),
        lastSaved: Date.now()
      };
    },

    load() {
      try {
        const raw = localStorage.getItem(D.SAVE_KEY);
        if (raw) {
          this.data = JSON.parse(raw);
          // migrate missing fields defensively
          const base = this.fresh();
          for (const k in base) if (!(k in this.data)) this.data[k] = base[k];
          return false; // not fresh
        }
      } catch (e) { console.warn("load failed", e); }
      this.data = this.fresh();
      return true; // brand new
    },

    save() {
      if (!this.data) return;
      this.data.lastSaved = Date.now();
      try { localStorage.setItem(D.SAVE_KEY, JSON.stringify(this.data)); }
      catch (e) { console.warn("save failed", e); }
    },

    reset() {
      localStorage.removeItem(D.SAVE_KEY);
      this.data = this.fresh();
      this.save();
    },

    /* ---- economy helpers ---- */
    addCoins(n) { this.data.coins = Math.max(0, this.data.coins + n); },
    addGems(n) { this.data.gems = Math.max(0, this.data.gems + n); },
    spendCoins(n) { if (this.data.coins < n) return false; this.data.coins -= n; return true; },
    spendGems(n) { if (this.data.gems < n) return false; this.data.gems -= n; return true; },

    spendEnergy(n) {
      this.refreshEnergy();
      if (this.data.energy < n) return false;
      this.data.energy -= n; return true;
    },
    refreshEnergy() {
      // +1 energy per 30s, capped
      const now = Date.now();
      const elapsed = now - (this.data.lastEnergyTs || now);
      const gained = Math.floor(elapsed / 30000);
      if (gained > 0 && this.data.energy < this.data.maxEnergy) {
        this.data.energy = Math.min(this.data.maxEnergy, this.data.energy + gained);
        this.data.lastEnergyTs = now - (elapsed % 30000);
      } else if (this.data.energy >= this.data.maxEnergy) {
        this.data.lastEnergyTs = now;
      }
    },

    /* ---- inventory ---- */
    invCount(id) { return this.data.inventory[id] || 0; },
    addItem(id, n = 1) {
      this.data.inventory[id] = (this.data.inventory[id] || 0) + n;
      this.data.seenCrops[id] = true;
    },
    removeItem(id, n = 1) {
      if ((this.data.inventory[id] || 0) < n) return false;
      this.data.inventory[id] -= n;
      if (this.data.inventory[id] <= 0) delete this.data.inventory[id];
      return true;
    },

    /* ---- xp / level ---- */
    addXp(n) {
      this.data.xp += n;
      const results = [];
      let need = D.xpForLevel(this.data.level);
      while (this.data.xp >= need) {
        this.data.xp -= need;
        this.data.level++;
        const unlock = D.LEVEL_UNLOCKS[this.data.level] || { coins: 60 + this.data.level * 20, gems: 1, note: "New rewards await!" };
        this.addCoins(unlock.coins || 0);
        this.addGems(unlock.gems || 0);
        // grow energy cap a little each level
        this.data.maxEnergy = D.MAX_ENERGY_BASE + (this.data.level - 1) * 4;
        this.data.energy = this.data.maxEnergy;
        results.push({ level: this.data.level, unlock });
        need = D.xpForLevel(this.data.level);
      }
      return results; // array of level-ups (usually 0 or 1)
    },

    xpProgress() {
      return { cur: this.data.xp, need: D.xpForLevel(this.data.level) };
    }
  };

  global.State = State;
})(window);
