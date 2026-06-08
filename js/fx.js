/* =========================================================================
   Harvest Hollow — Visual FX: toasts, floating rewards, confetti, particles
   ========================================================================= */
(function (global) {
  "use strict";

  const FX = {
    toast(msg, type = "info") {
      const wrap = document.getElementById("toastWrap");
      if (!wrap) return;
      const el = document.createElement("div");
      el.className = "toast toast-" + type;
      el.innerHTML = msg;
      wrap.appendChild(el);
      requestAnimationFrame(() => el.classList.add("show"));
      setTimeout(() => {
        el.classList.remove("show");
        setTimeout(() => el.remove(), 350);
      }, 2200);
    },

    // Floating reward text at a screen point (e.g. "+18 🪙")
    float(text, x, y, cls = "") {
      const layer = document.getElementById("fxLayer") || document.body;
      const rect = layer.getBoundingClientRect();
      const el = document.createElement("div");
      el.className = "float-reward " + cls;
      el.textContent = text;
      el.style.left = (x - rect.left) + "px";
      el.style.top = (y - rect.top) + "px";
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1300);
    },

    // little burst of particles at a point inside fxLayer
    burst(x, y, color = "#ffd84d", count = 10) {
      const layer = document.getElementById("fxLayer");
      if (!layer) return;
      const rect = layer.getBoundingClientRect();
      for (let i = 0; i < count; i++) {
        const p = document.createElement("div");
        p.className = "particle";
        const ang = (Math.PI * 2 * i) / count + Math.random();
        const dist = 24 + Math.random() * 36;
        p.style.left = (x - rect.left) + "px";
        p.style.top = (y - rect.top) + "px";
        p.style.background = color;
        p.style.setProperty("--dx", Math.cos(ang) * dist + "px");
        p.style.setProperty("--dy", Math.sin(ang) * dist + "px");
        layer.appendChild(p);
        setTimeout(() => p.remove(), 800);
      }
    },

    confetti() {
      const layer = document.getElementById("toastWrap") || document.body;
      const colors = ["#ff7a9c", "#ffd84d", "#8fd14f", "#4fc3f7", "#c77dff", "#ff914d"];
      for (let i = 0; i < 60; i++) {
        const c = document.createElement("div");
        c.className = "confetti";
        c.style.left = Math.random() * 100 + "%";
        c.style.background = colors[i % colors.length];
        c.style.animationDelay = Math.random() * 0.4 + "s";
        c.style.transform = `rotate(${Math.random() * 360}deg)`;
        layer.appendChild(c);
        setTimeout(() => c.remove(), 2600);
      }
    },

    levelUp(level, note) {
      this.confetti();
      const host = document.getElementById("toastWrap");
      const el = document.createElement("div");
      el.className = "levelup-banner";
      el.innerHTML = `<div class="lu-ring"><span>LV</span><b>${level}</b></div>
        <div class="lu-txt"><strong>Level Up!</strong><p>${note || ""}</p></div>`;
      host.appendChild(el);
      requestAnimationFrame(() => el.classList.add("show"));
      setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 2800);
    }
  };

  global.FX = FX;
})(window);
