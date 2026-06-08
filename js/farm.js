/* =========================================================================
   Harvest Hollow — Farm scene rendering & plot interaction
   ========================================================================= */
(function (global) {
  "use strict";
  const D = global.GameData;
  const S = global.State;

  const Farm = {
    selectedSeed: null,

    /* ---------- build the static scenery (buildings, animals, decor) ---- */
    renderScene() {
      const layer = document.getElementById("decorLayer");
      // Decor described as % positions for a soft top-down countryside.
      const decor = [
        // buildings
        { cls: "b-farmhouse", x: 7,  y: 6,  ic: "🏡", label: "Farmhouse", building: "farmhouse" },
        { cls: "b-shop",      x: 70, y: 4,  ic: "🏪", label: "Seed Shop", building: "seedshop", screen: "shop" },
        { cls: "b-board",     x: 41, y: 3,  ic: "📋", label: "Orders", building: "orderboard", screen: "orders" },
        { cls: "b-workshop",  x: 86, y: 22, ic: "🏭", label: "Workshop", building: "workshop", screen: "craft" },
        { cls: "b-hub",       x: 4,  y: 60, ic: "🚚", label: "Delivery", building: "deliveryhub", modal: "delivery" },
        { cls: "b-greenhouse",x: 88, y: 50, ic: "🏛️", label: "Greenhouse", building: "greenhouse" },
        // nature / animals / decorations
        { cls: "d-pond",   x: 70, y: 74, ic: "🦆", label: "Pond" },
        { cls: "d-tree",   x: 20, y: 20, ic: "🌳" },
        { cls: "d-tree2",  x: 30, y: 8,  ic: "🍎" },
        { cls: "d-cow",    x: 55, y: 66, ic: "🐄", anim: "graze" },
        { cls: "d-chick",  x: 47, y: 78, ic: "🐔", anim: "graze" },
        { cls: "d-sheep",  x: 62, y: 60, ic: "🐑", anim: "graze" },
        { cls: "d-dog",    x: 18, y: 50, ic: "🐕", anim: "bounce" },
        { cls: "d-flowers",x: 36, y: 88, ic: "🌷" },
        { cls: "d-flowers2",x: 80, y: 88, ic: "🌻" },
        { cls: "d-crate",  x: 12, y: 78, ic: "📦" },
        { cls: "d-scarecrow", x: 92, y: 70, ic: "🧑‍🌾" }
      ];

      layer.innerHTML = "";
      decor.forEach(d => {
        const el = document.createElement("button");
        el.className = "decor " + d.cls + (d.anim ? " anim-" + d.anim : "");
        el.style.left = d.x + "%";
        el.style.top = d.y + "%";
        el.innerHTML = `<span class="decor-ic">${d.ic}</span>` +
          (d.label ? `<span class="decor-tag">${d.label}</span>` : "");
        if (d.screen) el.addEventListener("click", () => global.UI.openScreen(d.screen));
        else if (d.modal) el.addEventListener("click", () => global.UI.openModal(d.modal));
        else el.addEventListener("click", () => FX.toast(`${d.label || "Cozy spot"} 💚`));
        if (d.building) el.dataset.building = d.building;
        layer.appendChild(el);
      });
      this.refreshBuildings();
    },

    refreshBuildings() {
      const lvl = S.data.level;
      document.querySelectorAll("[data-building]").forEach(el => {
        const b = D.BUILDINGS[el.dataset.building];
        const locked = b && lvl < b.unlockLevel;
        el.classList.toggle("locked", !!locked);
      });
    },

    /* ---------- build the crop plot grid -------------------------------- */
    renderGrid() {
      const grid = document.getElementById("plotGrid");
      grid.style.setProperty("--cols", D.GRID_COLS);
      grid.innerHTML = "";
      S.data.plots.forEach(p => {
        const cell = document.createElement("button");
        cell.className = "plot";
        cell.dataset.id = p.id;
        cell.addEventListener("click", (e) => this.onPlotTap(p.id, e));
        grid.appendChild(cell);
      });
      this.updateGrid();
    },

    /* ---------- per-tick visual refresh of all plots -------------------- */
    updateGrid() {
      const now = Date.now();
      S.data.plots.forEach(p => {
        const cell = document.querySelector('.plot[data-id="' + p.id + '"]');
        if (!cell) return;

        if (!p.unlocked) {
          cell.className = "plot locked";
          cell.innerHTML = `<span class="plot-lock">🔒</span><span class="plot-expand">Expand</span>`;
          return;
        }
        if (!p.crop) {
          cell.className = "plot empty" + (this.selectedSeed ? " plantable" : "");
          cell.innerHTML = `<span class="soil"></span>`;
          return;
        }

        const crop = D.CROPS[p.crop];
        const elapsed = (now - p.plantedAt) / 1000;
        const ratio = Math.min(1, elapsed / crop.grow);
        const ready = ratio >= 1;
        const stage = ready ? crop.stages : Math.max(1, Math.ceil(ratio * crop.stages));
        const scale = 0.45 + 0.55 * ratio;

        cell.className = "plot growing" + (ready ? " ready" : "") + (p.watered ? " watered" : " dry");
        const remain = Math.max(0, Math.ceil(crop.grow - elapsed));
        cell.innerHTML = `
          <span class="soil ${p.watered ? "wet" : ""}"></span>
          <span class="crop-sprite stage-${stage}" style="transform:scale(${scale.toFixed(2)})">${crop.emoji}</span>
          ${ready
            ? `<span class="ready-pop">✨</span>`
            : `<span class="grow-ring"><svg viewBox="0 0 36 36"><circle class="gr-bg" cx="18" cy="18" r="15"/><circle class="gr-fg" cx="18" cy="18" r="15" stroke-dasharray="${(ratio*94.2).toFixed(1)} 94.2"/></svg><span class="grow-time">${fmt(remain)}</span></span>`}
          ${(!p.watered && !ready) ? `<span class="need-water">💧</span>` : ""}
        `;
      });
    },

    /* ---------- tap handling -------------------------------------------- */
    onPlotTap(id, ev) {
      const p = S.data.plots[id];
      const px = ev ? ev.clientX : window.innerWidth / 2;
      const py = ev ? ev.clientY : window.innerHeight / 2;

      if (!p.unlocked) { this.tryExpand(id); return; }

      // empty plot
      if (!p.crop) {
        if (!this.selectedSeed) { global.UI.openSeedTray(); return; }
        this.plant(id, this.selectedSeed, px, py);
        return;
      }

      const crop = D.CROPS[p.crop];
      const elapsed = (Date.now() - p.plantedAt) / 1000;
      const ready = elapsed >= crop.grow;

      if (ready) { this.harvest(id, px, py); return; }

      // growing: water it
      if (!p.watered) { this.water(id, px, py); }
      else { FX.toast(`${crop.name} is growing… ${fmt(Math.ceil(crop.grow - elapsed))} left ⏳`); }
    },

    plant(id, seedId, x, y) {
      const crop = D.CROPS[seedId];
      if (S.data.level < crop.unlockLevel) { FX.toast(`Reach level ${crop.unlockLevel} to plant ${crop.name} 🔒`, "warn"); return; }
      if (S.invCount("seed_" + seedId) <= 0) { FX.toast(`No ${crop.name} seeds. Visit the Shop 🛒`, "warn"); return; }
      if (!S.spendEnergy(1)) { FX.toast("Out of energy 😴 (regenerates over time)", "warn"); return; }

      S.removeItem("seed_" + seedId, 1);
      const p = S.data.plots[id];
      p.crop = seedId; p.plantedAt = Date.now(); p.watered = false;
      S.data.seenCrops[seedId] = true;
      FX.burst(x, y, crop.color, 8);
      FX.float("planted!", x, y, "neutral");
      this.updateGrid();
      global.UI.refreshHUD();
      global.UI.refreshSeedTray();
      S.save();
    },

    water(id, x, y) {
      if (!S.spendEnergy(1)) { FX.toast("Out of energy 😴", "warn"); return; }
      const p = S.data.plots[id];
      p.watered = true;
      // watering gives a small grow speed bonus by shifting plantedAt back
      const crop = D.CROPS[p.crop];
      p.plantedAt -= crop.grow * 0.12 * 1000;
      FX.burst(x, y, "#5fc8ff", 10);
      FX.float("💧", x, y, "water");
      this.updateGrid();
      global.UI.refreshHUD();
      S.save();
    },

    harvest(id, x, y) {
      const p = S.data.plots[id];
      const crop = D.CROPS[p.crop];
      const yield_ = p.watered ? 2 : 1; // watered crops yield more
      S.addItem(crop.id, yield_);
      S.data.cropsHarvested += yield_;
      const lv = S.addXp(crop.xp);
      FX.burst(x, y, crop.color, 14);
      FX.float(`+${yield_} ${crop.emoji}`, x, y, "harvest");
      FX.float(`+${crop.xp} XP`, x, y - 24, "xp");
      p.crop = null; p.plantedAt = 0; p.watered = false;
      this.updateGrid();
      global.UI.refreshHUD();
      global.UI.refreshOrderRail();
      lv.forEach(r => { FX.levelUp(r.level, r.unlock.note); Farm.refreshBuildings(); });
      S.save();
    },

    tryExpand(id) {
      const cost = 200 + S.data.plots.filter(p => p.unlocked).length * 120;
      global.UI.confirm(
        `Expand farmland?`,
        `Clear this plot of land for <b>${cost} 🪙</b> and grow more crops.`,
        () => {
          if (!S.spendCoins(cost)) { FX.toast("Not enough coins 🪙", "warn"); return; }
          S.data.plots[id].unlocked = true;
          this.updateGrid();
          global.UI.refreshHUD();
          FX.toast("New farmland cleared! 🌱", "good");
          FX.confetti();
          S.save();
        }
      );
    }
  };

  function fmt(s) {
    if (s >= 60) { const m = Math.floor(s / 60); return m + "m" + String(s % 60).padStart(2, "0"); }
    return s + "s";
  }

  global.Farm = Farm;
})(window);
