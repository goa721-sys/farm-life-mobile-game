/* =========================================================================
   Harvest Hollow — UI: HUD, screens, modals, orders, shop, craft, market
   ========================================================================= */
(function (global) {
  "use strict";
  const D = global.GameData, S = global.State;

  const UI = {
    currentModal: null,

    init() {
      // dock buttons
      document.querySelectorAll(".dock-btn").forEach(b => {
        b.addEventListener("click", () => this.dockAction(b.dataset.screen));
      });
      // right rail service buttons
      document.querySelectorAll("[data-modal]").forEach(b => {
        b.addEventListener("click", () => this.openModal(b.dataset.modal));
      });
      // modal close
      document.getElementById("sheetClose").addEventListener("click", () => this.closeModal());
      document.getElementById("modalBackdrop").addEventListener("click", () => this.closeModal());
      // seed tray
      document.getElementById("seedTrayClose").addEventListener("click", () => this.closeSeedTray());
      // avatar
      document.getElementById("avatarBtn").addEventListener("click", () => this.openModal("profile"));
      // env pills
      document.getElementById("weatherPill").addEventListener("click", () => FX.toast(this.weatherText(), "info"));
      document.getElementById("timePill").addEventListener("click", () => FX.toast("The day passes gently on the farm 🌾", "info"));

      this.dockHighlight("farm");
    },

    dockAction(screen) {
      if (screen === "farm") { this.closeModal(); this.dockHighlight("farm"); return; }
      this.openScreen(screen);
    },
    dockHighlight(screen) {
      document.querySelectorAll(".dock-btn").forEach(b =>
        b.classList.toggle("active", b.dataset.screen === screen));
    },

    openScreen(screen) {
      const map = {
        shop: () => this.renderShop(),
        inventory: () => this.renderInventory(),
        craft: () => this.renderCraft(),
        orders: () => this.renderOrders(),
        town: () => this.renderTown(),
        album: () => this.renderAlbum()
      };
      if (map[screen]) { this.dockHighlight(screen); map[screen](); }
    },

    /* ================= HUD ================= */
    refreshHUD() {
      S.refreshEnergy();
      const d = S.data;
      document.getElementById("coinVal").textContent = fmtNum(d.coins);
      document.getElementById("gemVal").textContent = fmtNum(d.gems);
      document.getElementById("energyVal").textContent = `${d.energy}/${d.maxEnergy}`;
      document.getElementById("lvlBadge").textContent = d.level;
      document.getElementById("playerName").textContent = d.name;
      const xp = S.xpProgress();
      document.getElementById("xpFill").style.width = Math.min(100, (xp.cur / xp.need) * 100) + "%";
      document.getElementById("xpText").textContent = `${xp.cur}/${xp.need}`;
      // weather/time
      document.getElementById("weatherIc").textContent = ({ sunny: "☀️", cloudy: "⛅", rainy: "🌧️" })[d.weather] || "☀️";
      document.getElementById("timeIc").textContent = ({ morning: "🌅", day: "🌤️", evening: "🌇", night: "🌙" })[d.timeOfDay] || "🌤️";
      document.getElementById("timeVal").textContent = cap(d.timeOfDay);
      // delivery dot = completable orders
      const ready = d.orders.filter(o => this.orderReady(o)).length;
      const dot = document.getElementById("deliveryDot");
      dot.hidden = ready === 0; dot.textContent = ready;
    },

    weatherText() {
      return ({
        sunny: "Sunny skies — crops love the warmth ☀️",
        cloudy: "Soft clouds drift overhead ⛅",
        rainy: "Gentle rain waters your crops 🌧️"
      })[S.data.weather];
    },

    /* ================= LEFT ORDER RAIL ================= */
    refreshOrderRail() {
      const rail = document.getElementById("railLeft");
      rail.innerHTML = "";
      S.data.orders.slice(0, 3).forEach(o => {
        const ready = this.orderReady(o);
        const card = document.createElement("button");
        card.className = "quest-card" + (ready ? " ready" : "");
        const items = o.items.map(it =>
          `<span class="qc-item ${S.invCount(it.id) >= it.qty ? "ok" : ""}">${D.ITEMS[it.id].emoji}${S.invCount(it.id)}/${it.qty}</span>`).join("");
        card.innerHTML = `
          <span class="qc-face">${o.face}</span>
          <span class="qc-items">${items}</span>
          <span class="qc-reward">${o.coins}🪙</span>`;
        card.addEventListener("click", () => this.openScreen("orders"));
        rail.appendChild(card);
      });
      this.refreshHUD();
    },

    orderReady(o) { return o.items.every(it => S.invCount(it.id) >= it.qty); },

    /* ================= SEED TRAY ================= */
    openSeedTray() {
      document.getElementById("seedTray").hidden = false;
      this.refreshSeedTray();
    },
    closeSeedTray() { document.getElementById("seedTray").hidden = true; },
    refreshSeedTray() {
      const list = document.getElementById("seedTrayList");
      list.innerHTML = "";
      D.CROP_ORDER.forEach(id => {
        const c = D.CROPS[id];
        const locked = S.data.level < c.unlockLevel;
        const owned = S.invCount("seed_" + id);
        const chip = document.createElement("button");
        chip.className = "seed-chip" + (Farm.selectedSeed === id ? " sel" : "") + (locked ? " locked" : "");
        chip.innerHTML = `
          <span class="sc-emoji">${c.emoji}</span>
          <span class="sc-name">${c.name}</span>
          ${locked ? `<span class="sc-lock">Lv ${c.unlockLevel}</span>` : `<span class="sc-have">x${owned}</span>`}`;
        chip.addEventListener("click", () => {
          if (locked) { FX.toast(`Unlocks at level ${c.unlockLevel}`, "warn"); return; }
          if (owned <= 0) { FX.toast(`Buy ${c.name} seeds in the Shop 🛒`, "warn"); this.openScreen("shop"); this.closeSeedTray(); return; }
          Farm.selectedSeed = (Farm.selectedSeed === id ? null : id);
          this.refreshSeedTray(); Farm.updateGrid();
          if (Farm.selectedSeed) FX.toast(`Tap a tilled plot to plant ${c.name} ${c.emoji}`);
        });
        list.appendChild(chip);
      });
    },

    /* ================= MODALS ================= */
    openModal(kind) {
      const titles = { mail: "Mailbox", gifts: "Daily Gifts", events: "Seasonal Events",
        delivery: "Delivery Hub", profile: "Farmer Profile" };
      const builders = {
        mail: () => this.buildMail(),
        gifts: () => this.buildGifts(),
        events: () => this.buildEvents(),
        delivery: () => this.buildDelivery(),
        profile: () => this.buildProfile()
      };
      if (!builders[kind]) return;
      document.getElementById("sheetTitle").textContent = titles[kind];
      document.getElementById("sheetTabs").innerHTML = "";
      document.getElementById("sheetBody").innerHTML = builders[kind]();
      this.showSheet();
      this.bindSheet(kind);
      this.currentModal = kind;
    },

    showSheet() {
      const host = document.getElementById("modalHost");
      host.hidden = false;
      requestAnimationFrame(() => host.classList.add("open"));
    },
    closeModal() {
      const host = document.getElementById("modalHost");
      host.classList.remove("open");
      this.currentModal = null;
      setTimeout(() => { host.hidden = true; }, 260);
    },

    // generic full-screen-ish content reuses the sheet
    openSheetScreen(title, tabs, body, onBind) {
      document.getElementById("sheetTitle").textContent = title;
      document.getElementById("sheetTabs").innerHTML = tabs || "";
      document.getElementById("sheetBody").innerHTML = body;
      this.showSheet();
      if (onBind) onBind();
    },

    /* ---------- SHOP ---------- */
    renderShop() {
      const rows = D.CROP_ORDER.map(id => {
        const c = D.CROPS[id], locked = S.data.level < c.unlockLevel;
        return `<div class="store-row ${locked ? "locked" : ""}">
          <div class="sr-ic" style="--c:${c.color}">${c.emoji}</div>
          <div class="sr-info">
            <div class="sr-name">${c.name} Seeds</div>
            <div class="sr-desc">${c.desc}</div>
            <div class="sr-meta">⏱ ${fmtT(c.grow)} · sells ${c.sell}🪙 · +${c.xp}XP</div>
          </div>
          ${locked
            ? `<div class="sr-locked">🔒 Lv ${c.unlockLevel}</div>`
            : `<button class="buy-btn" data-buy="${id}"><span>${c.seedCost}</span>🪙</button>`}
        </div>`;
      }).join("");

      const boosts = `
        <div class="store-row">
          <div class="sr-ic" style="--c:#5fc8ff">💧</div>
          <div class="sr-info"><div class="sr-name">Watering Can Refill</div>
          <div class="sr-desc">Instantly water all your crops.</div></div>
          <button class="buy-btn gem" data-action="waterall"><span>2</span>💎</button>
        </div>
        <div class="store-row">
          <div class="sr-ic" style="--c:#ffd84d">⚡</div>
          <div class="sr-info"><div class="sr-name">Energy Pack +20</div>
          <div class="sr-desc">A hearty snack for a hard-working farmer.</div></div>
          <button class="buy-btn gem" data-action="energy"><span>3</span>💎</button>
        </div>`;

      this.openSheetScreen("Seed Shop", "", `<div class="store">${rows}<div class="store-divider">Handy Items</div>${boosts}</div>`, () => {
        document.querySelectorAll("[data-buy]").forEach(b =>
          b.addEventListener("click", () => this.buySeed(b.dataset.buy)));
        document.querySelectorAll("[data-action]").forEach(b =>
          b.addEventListener("click", () => this.shopAction(b.dataset.action)));
      });
    },

    buySeed(id) {
      const c = D.CROPS[id];
      if (!S.spendCoins(c.seedCost)) { FX.toast("Not enough coins 🪙", "warn"); return; }
      S.addItem("seed_" + id, 1);
      FX.toast(`Bought ${c.name} seed ${c.emoji}`, "good");
      this.refreshHUD(); this.renderShop(); this.refreshSeedTray(); S.save();
    },
    shopAction(a) {
      if (a === "waterall") {
        if (!S.spendGems(2)) { FX.toast("Not enough gems 💎", "warn"); return; }
        let n = 0;
        S.data.plots.forEach(p => { if (p.crop && !p.watered) { p.watered = true; p.plantedAt -= D.CROPS[p.crop].grow * 0.12 * 1000; n++; } });
        FX.toast(`Watered ${n} crops 💧`, "good"); Farm.updateGrid();
      } else if (a === "energy") {
        if (!S.spendGems(3)) { FX.toast("Not enough gems 💎", "warn"); return; }
        S.data.energy = Math.min(S.data.maxEnergy + 20, S.data.energy + 20);
        FX.toast("+20 Energy ⚡", "good");
      }
      this.refreshHUD(); S.save();
    },

    /* ---------- INVENTORY (Barn) ---------- */
    renderInventory() {
      const ids = Object.keys(S.data.inventory).filter(k => !k.startsWith("seed_"));
      const seeds = Object.keys(S.data.inventory).filter(k => k.startsWith("seed_"));
      let body = `<div class="inv-head">Sell your harvest for coins, or save it for orders & crafting.</div>`;

      if (!ids.length) {
        body += `<div class="empty-note">🧺 Your barn is empty. Plant and harvest crops to fill it!</div>`;
      } else {
        body += `<div class="inv-grid">` + ids.map(id => {
          const it = D.ITEMS[id], n = S.invCount(id);
          return `<div class="inv-cell">
            <div class="ic-emoji">${it.emoji}</div>
            <div class="ic-name">${it.name}</div>
            <div class="ic-count">x${n}</div>
            <button class="sell-btn" data-sell="${id}">Sell ${it.sell}🪙</button>
          </div>`;
        }).join("") + `</div>`;
        body += `<button class="sell-all-btn" id="sellAll">Sell all crops</button>`;
      }

      if (seeds.length) {
        body += `<div class="store-divider">Seed Pouch</div><div class="inv-grid small">` +
          seeds.map(sid => { const id = sid.slice(5); const c = D.CROPS[id];
            return `<div class="inv-cell tiny"><div class="ic-emoji">${c.emoji}</div><div class="ic-name">${c.name}</div><div class="ic-count">x${S.invCount(sid)}</div></div>`;
          }).join("") + `</div>`;
      }

      this.openSheetScreen("Barn Storage", "", body, () => {
        document.querySelectorAll("[data-sell]").forEach(b =>
          b.addEventListener("click", () => this.sellItem(b.dataset.sell)));
        const sa = document.getElementById("sellAll");
        if (sa) sa.addEventListener("click", () => this.sellAll());
      });
    },

    sellItem(id) {
      const it = D.ITEMS[id]; if (S.invCount(id) <= 0) return;
      S.removeItem(id, 1); S.addCoins(it.sell);
      FX.toast(`Sold ${it.name} +${it.sell}🪙`, "good");
      this.refreshHUD(); this.renderInventory(); this.refreshOrderRail(); S.save();
    },
    sellAll() {
      let total = 0;
      Object.keys(S.data.inventory).filter(k => !k.startsWith("seed_")).forEach(id => {
        const n = S.invCount(id); total += D.ITEMS[id].sell * n; S.data.inventory[id] = 0; delete S.data.inventory[id];
      });
      if (total > 0) { S.addCoins(total); FX.toast(`Sold everything +${total}🪙`, "good"); FX.confetti(); }
      this.refreshHUD(); this.renderInventory(); this.refreshOrderRail(); S.save();
    },

    /* ---------- CRAFT (Workshop) ---------- */
    renderCraft() {
      if (S.data.level < D.BUILDINGS.workshop.unlockLevel) {
        this.openSheetScreen("Workshop", "", `<div class="empty-note">🏭 The Workshop unlocks at level ${D.BUILDINGS.workshop.unlockLevel}. Keep farming!</div>`);
        return;
      }
      // active jobs
      const now = Date.now();
      let jobs = `<div class="craft-slots">`;
      for (let i = 0; i < S.data.craftSlots; i++) {
        const job = S.data.crafts[i];
        if (job) {
          const p = D.PRODUCTS[job.productId];
          const ratio = Math.min(1, (now - job.startedAt) / 1000 / p.time);
          const done = ratio >= 1;
          jobs += `<div class="craft-slot ${done ? "done" : ""}" data-slot="${i}">
            <div class="cs-emoji">${p.emoji}</div>
            ${done ? `<button class="cs-collect">Collect</button>`
              : `<div class="cs-bar"><div class="cs-fill" style="width:${ratio*100}%"></div></div><div class="cs-time">${fmtT(Math.ceil(p.time*(1-ratio)))}</div>`}
          </div>`;
        } else {
          jobs += `<div class="craft-slot empty"><span>+</span></div>`;
        }
      }
      jobs += `</div>`;

      const recipes = Object.values(D.PRODUCTS).map(p => {
        const locked = S.data.level < p.unlockLevel;
        const inputs = Object.entries(p.inputs).map(([k, v]) =>
          `<span class="ri ${S.invCount(k) >= v ? "ok" : ""}">${D.ITEMS[k].emoji}${S.invCount(k)}/${v}</span>`).join("");
        const canMake = !locked && Object.entries(p.inputs).every(([k, v]) => S.invCount(k) >= v);
        return `<div class="recipe ${locked ? "locked" : ""}">
          <div class="rc-ic">${p.emoji}</div>
          <div class="rc-info"><div class="rc-name">${p.name}</div>
            <div class="rc-in">${inputs}</div>
            <div class="rc-meta">⏱ ${fmtT(p.time)} · ${p.sell}🪙 · +${p.xp}XP</div></div>
          ${locked ? `<div class="sr-locked">🔒 Lv ${p.unlockLevel}</div>`
            : `<button class="make-btn" data-make="${p.id}" ${canMake ? "" : "disabled"}>Make</button>`}
        </div>`;
      }).join("");

      this.openSheetScreen("Workshop", "", `${jobs}<div class="store-divider">Recipes</div><div class="recipes">${recipes}</div>`, () => {
        document.querySelectorAll("[data-make]").forEach(b => b.addEventListener("click", () => this.startCraft(b.dataset.make)));
        document.querySelectorAll(".craft-slot.done .cs-collect").forEach(b =>
          b.addEventListener("click", (e) => this.collectCraft(+e.target.closest("[data-slot]").dataset.slot)));
      });
    },

    startCraft(pid) {
      const p = D.PRODUCTS[pid];
      let freeIndex = -1;
      for (let i = 0; i < S.data.craftSlots; i++) if (!S.data.crafts[i]) { freeIndex = i; break; }
      if (freeIndex === -1) { FX.toast("All workshop slots are busy 🏭", "warn"); return; }
      for (const [k, v] of Object.entries(p.inputs)) if (S.invCount(k) < v) { FX.toast(`Need more ${D.ITEMS[k].name}`, "warn"); return; }
      for (const [k, v] of Object.entries(p.inputs)) S.removeItem(k, v);
      S.data.crafts[freeIndex] = { productId: pid, startedAt: Date.now() };
      FX.toast(`Crafting ${p.name} ${p.emoji}…`, "good");
      this.refreshHUD(); this.renderCraft(); S.save();
    },
    collectCraft(slot) {
      const job = S.data.crafts[slot]; if (!job) return;
      const p = D.PRODUCTS[job.productId];
      S.addItem(p.id, 1);
      const lv = S.addXp(p.xp);
      S.data.crafts[slot] = null;
      FX.toast(`Crafted ${p.name} ${p.emoji}! +${p.xp}XP`, "good"); FX.confetti();
      this.refreshHUD(); this.renderCraft(); this.refreshOrderRail();
      lv.forEach(r => { FX.levelUp(r.level, r.unlock.note); Farm.refreshBuildings(); });
      S.save();
    },

    /* ---------- ORDERS ---------- */
    renderOrders() {
      Game.ensureOrders();
      const body = S.data.orders.length
        ? `<div class="orders-list">` + S.data.orders.map((o, i) => {
            const ready = this.orderReady(o);
            const items = o.items.map(it =>
              `<div class="oi ${S.invCount(it.id) >= it.qty ? "ok" : ""}"><span>${D.ITEMS[it.id].emoji}</span><b>${S.invCount(it.id)}/${it.qty}</b><small>${D.ITEMS[it.id].name}</small></div>`).join("");
            return `<div class="order-card ${ready ? "ready" : ""}">
              <div class="oc-head"><span class="oc-face">${o.face}</span>
                <div><div class="oc-name">${o.name}</div><div class="oc-want">wants…</div></div></div>
              <div class="oc-items">${items}</div>
              <div class="oc-foot">
                <span class="oc-reward">${o.coins}🪙 · +${o.xp}XP${o.gems ? " · " + o.gems + "💎" : ""}</span>
                <button class="ship-btn" data-ship="${i}" ${ready ? "" : "disabled"}>${ready ? "🚚 Ship" : "Collect items"}</button>
              </div></div>`;
          }).join("") + `</div>`
        : `<div class="empty-note">No orders right now — check back soon!</div>`;

      this.openSheetScreen("Order Board", "", body, () => {
        document.querySelectorAll("[data-ship]").forEach(b =>
          b.addEventListener("click", () => this.shipOrder(+b.dataset.ship)));
      });
    },

    shipOrder(i) {
      const o = S.data.orders[i]; if (!o || !this.orderReady(o)) return;
      o.items.forEach(it => S.removeItem(it.id, it.qty));
      S.addCoins(o.coins); if (o.gems) S.addGems(o.gems);
      const lv = S.addXp(o.xp);
      S.data.completedOrders++;
      S.data.orders.splice(i, 1);
      // delivery truck animation
      this.playDeliveryTruck();
      FX.toast(`Order delivered! +${o.coins}🪙 +${o.xp}XP`, "good"); FX.confetti();
      Game.ensureOrders();
      this.refreshHUD(); this.renderOrders(); this.refreshOrderRail();
      lv.forEach(r => { FX.levelUp(r.level, r.unlock.note); Farm.refreshBuildings(); });
      S.save();
    },

    playDeliveryTruck() {
      const fx = document.getElementById("fxLayer");
      const truck = document.createElement("div");
      truck.className = "delivery-truck-run";
      truck.textContent = "🚚";
      fx.appendChild(truck);
      setTimeout(() => truck.remove(), 2600);
    },

    /* ---------- TOWN / MARKET ---------- */
    renderTown() {
      const stalls = D.CROP_ORDER.slice(0, 4).map(id => {
        const c = D.CROPS[id];
        return `<div class="stall"><div class="stall-roof"></div><div class="stall-ic">${c.emoji}</div><div class="stall-name">${c.name}</div><div class="stall-price">${c.sell}🪙</div></div>`;
      }).join("");
      const npcs = D.CUSTOMERS.map(n => `<span class="npc">${n.face}</span>`).join("");
      const body = `
        <div class="town-banner">🏘️ Welcome to <b>Hollow Village</b> — sell at the market, take orders, and ship from the Delivery Hub.</div>
        <div class="market-row"><div class="market-npcs">${npcs}</div></div>
        <div class="stalls">${stalls}</div>
        <div class="store-divider">Delivery Hub</div>
        <div class="hub-card">
          <div class="hub-ic">🚚</div>
          <div class="hub-info"><b>Ship completed orders</b>
          <p>Future update: redeem real farm-fresh produce coupons & seasonal boxes from partner farms.</p></div>
          <button class="hub-btn" id="hubGoOrders">Open Orders</button>
        </div>
        <div class="store-divider">Community <span class="soon">soon</span></div>
        <div class="soon-grid">
          <div class="soon-card">👥<span>Friend Visits</span></div>
          <div class="soon-card">🏆<span>Market Ranks</span></div>
          <div class="soon-card">🎏<span>Seasonal Events</span></div>
          <div class="soon-card">🤝<span>Co-op Farms</span></div>
        </div>`;
      this.openSheetScreen("Hollow Village", "", body, () => {
        const g = document.getElementById("hubGoOrders");
        if (g) g.addEventListener("click", () => this.renderOrders());
      });
    },

    /* ---------- ALBUM ---------- */
    renderAlbum() {
      const cropCards = D.CROP_ORDER.map(id => {
        const c = D.CROPS[id], seen = S.data.seenCrops[id];
        return `<div class="album-card ${seen ? "found" : "hidden"}">
          <div class="ab-ic">${seen ? c.emoji : "❔"}</div>
          <div class="ab-name">${seen ? c.name : "???"}</div></div>`;
      }).join("");
      const prodCards = Object.values(D.PRODUCTS).map(p => {
        const seen = !!S.data.inventory[p.id] || S.data.seenCrops[p.id];
        return `<div class="album-card ${seen ? "found" : "hidden"}">
          <div class="ab-ic">${seen ? p.emoji : "❔"}</div>
          <div class="ab-name">${seen ? p.name : "???"}</div></div>`;
      }).join("");
      const found = D.CROP_ORDER.filter(id => S.data.seenCrops[id]).length;
      const body = `
        <div class="album-prog">Collection: ${found}/${D.CROP_ORDER.length} crops discovered</div>
        <div class="store-divider">Crops</div><div class="album-grid">${cropCards}</div>
        <div class="store-divider">Goods</div><div class="album-grid">${prodCards}</div>`;
      this.openSheetScreen("Harvest Album", "", body);
    },

    /* ---------- service modals ---------- */
    buildMail() {
      return `<div class="mail-list">
        <div class="mail-item"><span class="mi-ic">🎁</span><div><b>Welcome to Harvest Hollow!</b><p>Here's a starter gift to begin your farm.</p></div><button class="claim-btn" data-claim="welcome">Claim 50🪙</button></div>
        <div class="mail-item"><span class="mi-ic">📨</span><div><b>From Granny Maple</b><p>"So glad you're fixing up the old farm. The village missed it!"</p></div></div>
      </div>`;
    },
    buildGifts() {
      const claimed = localStorage.getItem("hh_daily_" + new Date().toDateString());
      return `<div class="gift-card">
        <div class="gc-big">🎁</div>
        <p>Your cozy daily gift is ${claimed ? "already claimed today." : "ready!"}</p>
        <button class="claim-btn big" data-claim="daily" ${claimed ? "disabled" : ""}>${claimed ? "Come back tomorrow" : "Claim 60🪙 + 1💎"}</button>
      </div>`;
    },
    buildEvents() {
      return `<div class="event-card">
        <div class="ev-banner">🌸 Spring Bloom Festival <span class="soon">preview</span></div>
        <p>Seasonal events bring limited crops, festival orders, decorations and leaderboards. This is a preview of the live-service event structure.</p>
        <div class="ev-rewards"><span>🌷</span><span>🏆</span><span>🎀</span><span>🧁</span></div>
        <button class="claim-btn" disabled>Starts soon</button>
      </div>`;
    },
    buildDelivery() {
      const ready = S.data.orders.filter(o => this.orderReady(o));
      return `<div class="delivery-modal">
        <div class="dm-truck">🚚</div>
        <p><b>${ready.length}</b> order(s) ready to ship.</p>
        <button class="claim-btn big" id="dmGo">${ready.length ? "Go to Order Board" : "View Orders"}</button>
        <div class="dm-note">🌱 Coming soon: ship to real partner farms & redeem seasonal produce boxes.</div>
      </div>`;
    },
    buildProfile() {
      const d = S.data;
      const days = Math.max(1, Math.floor((Date.now() - d.startedAt) / 86400000) + 1);
      return `<div class="profile">
        <div class="pf-top"><span class="pf-face">🧑‍🌾</span>
          <div><input id="nameInput" class="pf-name-input" value="${d.name}" maxlength="16"/>
          <div class="pf-lvl">Level ${d.level}</div></div></div>
        <div class="pf-stats">
          <div class="ps"><b>${fmtNum(d.coins)}</b><span>Coins</span></div>
          <div class="ps"><b>${d.gems}</b><span>Gems</span></div>
          <div class="ps"><b>${d.cropsHarvested}</b><span>Harvested</span></div>
          <div class="ps"><b>${d.completedOrders}</b><span>Orders</span></div>
          <div class="ps"><b>${days}</b><span>Day</span></div>
          <div class="ps"><b>${D.CROP_ORDER.filter(id=>d.seenCrops[id]).length}</b><span>Crops</span></div>
        </div>
        <button class="reset-btn" id="resetBtn">Reset Farm (new game)</button>
      </div>`;
    },

    bindSheet(kind) {
      document.querySelectorAll("[data-claim]").forEach(b =>
        b.addEventListener("click", () => this.claimMail(b.dataset.claim, b)));
      if (kind === "delivery") {
        const g = document.getElementById("dmGo");
        if (g) g.addEventListener("click", () => this.renderOrders());
      }
      if (kind === "profile") {
        const ni = document.getElementById("nameInput");
        if (ni) ni.addEventListener("change", () => { S.data.name = ni.value.trim() || "Farmer Robin"; this.refreshHUD(); S.save(); });
        const rb = document.getElementById("resetBtn");
        if (rb) rb.addEventListener("click", () => this.confirm("Reset farm?", "This erases your save and starts a brand new farm.", () => { S.reset(); location.reload(); }));
      }
    },

    claimMail(which, btn) {
      if (which === "welcome") { S.addCoins(50); FX.toast("+50🪙", "good"); }
      else if (which === "daily") {
        S.addCoins(60); S.addGems(1); FX.confetti(); FX.toast("Daily gift claimed! +60🪙 +1💎", "good");
        localStorage.setItem("hh_daily_" + new Date().toDateString(), "1");
      }
      btn.disabled = true; btn.textContent = "Claimed ✓";
      const md = document.getElementById("mailDot"); if (md && which === "welcome") md.remove();
      this.refreshHUD(); S.save();
    },

    /* ---------- confirm dialog ---------- */
    confirm(title, msg, onYes) {
      document.getElementById("sheetTitle").textContent = title;
      document.getElementById("sheetTabs").innerHTML = "";
      document.getElementById("sheetBody").innerHTML =
        `<div class="confirm"><p>${msg}</p><div class="confirm-btns">
          <button class="cf-no" id="cfNo">Cancel</button>
          <button class="cf-yes" id="cfYes">Confirm</button></div></div>`;
      this.showSheet();
      document.getElementById("cfNo").addEventListener("click", () => this.closeModal());
      document.getElementById("cfYes").addEventListener("click", () => { this.closeModal(); onYes && onYes(); });
    }
  };

  /* ---- formatting helpers ---- */
  function fmtNum(n) { return n >= 10000 ? (n / 1000).toFixed(1) + "k" : String(n); }
  function fmtT(s) { if (s >= 60) { const m = Math.floor(s/60); return m + "m" + (s%60? " "+(s%60)+"s":""); } return s + "s"; }
  function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

  global.UI = UI;
})(window);
