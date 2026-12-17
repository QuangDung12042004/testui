/* ASA Shared UI: User Switcher (Creator Isolation) + Searchable 5-Item Dropdown */
(function () {
  const USERS = [
    { name: "Nguyễn Văn An", initials: "NA", role: "Nhân viên kinh doanh" },
    { name: "Trần Minh Quân", initials: "MQ", role: "Nhân viên kinh doanh" },
    { name: "Lê Thu Hà", initials: "TH", role: "Kế toán công nợ" }
  ];
  window.ASA_USERS = USERS;

  window.getAsaCurrentUser = function () {
    const saved = localStorage.getItem("asa_current_user_v1");
    return USERS.some(u => u.name === saved) ? saved : USERS[0].name;
  };

  window.setAsaCurrentUser = function (name) {
    if (!USERS.some(u => u.name === name)) return;
    localStorage.setItem("asa_current_user_v1", name);
    syncUserChipUI();
    if (typeof window.onAsaUserChange === "function") {
      window.onAsaUserChange(name);
    }
  };

  function removeDiacritics(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  // Inject CSS for User Switcher & Searchable 5-Item Dropdown
  const style = document.createElement("style");
  style.textContent = `
    .user-chip { position: relative; cursor: pointer; user-select: none; }
    .user-chip:hover { background: var(--bg-control-hover, #EAEEF4); }
    .user-chip-caret { width: 13px; height: 13px; color: var(--ink-secondary, #5C6778); margin-left: 2px; flex-shrink: 0; }
    .asa-user-menu {
      position: fixed; z-index: 100000; min-width: 230px; background: #FFFFFF;
      border: 1px solid rgba(15,23,42,0.09); border-radius: 14px; padding: 6px;
      box-shadow: 0 16px 40px -8px rgba(15,23,42,0.18), 0 4px 12px rgba(15,23,42,0.06);
      display: none; flex-direction: column; gap: 2px;
    }
    .asa-user-menu.open { display: flex; }
    .asa-user-menu-title {
      font-size: 11px; font-weight: 600; color: #8A94A6; padding: 6px 10px 4px;
      text-transform: uppercase; letter-spacing: 0.04em;
    }
    .asa-user-item {
      display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px;
      border: none; background: transparent; cursor: pointer; text-align: left; width: 100%;
      font-family: inherit; transition: background 0.14s ease;
    }
    .asa-user-item:hover { background: #F2F5FA; }
    .asa-user-item.active { background: #EAF3FF; }
    .asa-user-item-av {
      width: 28px; height: 28px; border-radius: 999px; background: #0066CC; color: #fff;
      font-size: 11px; font-weight: 700; display: grid; place-items: center; flex-shrink: 0;
    }
    .asa-user-item-name { font-size: 13px; font-weight: 600; color: #0F172A; line-height: 1.2; }
    .asa-user-item-role { font-size: 11px; color: #64748B; }
    .asa-user-check { margin-left: auto; color: #0066CC; font-weight: 700; font-size: 13px; }

    /* Searchable Dropdown Trigger */
    select.asa-native-hidden {
      position: absolute !important;
      opacity: 0 !important;
      pointer-events: none !important;
      width: 1px !important;
      height: 1px !important;
      margin: 0 !important;
      padding: 0 !important;
      border: 0 !important;
    }
    .asa-dd-trigger {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      font-family: inherit;
      font-size: 13.5px;
      color: var(--ink-primary, #0F172A);
      background: #FFFFFF;
      border: 1px solid var(--border-subtle, #D6DCE5);
      border-radius: 10px;
      height: 40px;
      padding: 0 12px;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
      box-sizing: border-box;
      min-width: 0;
    }
    .asa-dd-trigger:hover:not(:disabled) { border-color: #B4C0D0; }
    .asa-dd-trigger:focus { outline: none; border-color: #0066CC; box-shadow: 0 0 0 3px rgba(0,102,204,0.14); }
    .asa-dd-trigger:disabled { background: var(--bg-control, #F2F5FA); color: var(--ink-secondary, #5C6778); cursor: not-allowed; opacity: 0.8; }
    .asa-dd-trigger.is-filter {
      border: none; background: transparent; height: 100%; padding: 0 2px; border-radius: 0;
      font-size: 13px; font-weight: 500; box-shadow: none !important;
    }
    .asa-dd-trigger.is-cell {
      height: 36px; padding: 0 10px; font-size: 13px; border-radius: 9px;
    }
    .asa-dd-label {
      flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .asa-dd-label.is-placeholder { color: #8A94A6; font-weight: 400; }
    .asa-dd-chev { width: 13px; height: 13px; color: #5C6778; flex-shrink: 0; transition: transform 0.16s ease; }
    .asa-dd-trigger.open .asa-dd-chev { transform: rotate(180deg); color: #0066CC; }

    /* Searchable Dropdown Popover (Max 5 visible items, 6th scrolls) */
    .asa-dd-panel {
      position: fixed;
      z-index: 100001;
      background: #FFFFFF;
      border: 1px solid rgba(15,23,42,0.1);
      border-radius: 13px;
      box-shadow: 0 18px 42px -10px rgba(15,23,42,0.22), 0 4px 12px rgba(15,23,42,0.06);
      display: none;
      flex-direction: column;
      overflow: hidden;
      min-width: 210px;
    }
    .asa-dd-panel.open { display: flex; }
    .asa-dd-search-wrap {
      padding: 8px;
      border-bottom: 1px solid #EEF1F6;
      background: #FAFBFD;
      display: flex;
      align-items: center;
      gap: 7px;
    }
    .asa-dd-search-wrap svg { width: 14px; height: 14px; color: #8A94A6; flex-shrink: 0; }
    .asa-dd-search {
      border: 1px solid #DCE2EC;
      border-radius: 8px;
      background: #FFFFFF;
      padding: 6px 9px;
      font-family: inherit;
      font-size: 13px;
      color: #0F172A;
      width: 100%;
      outline: none;
    }
    .asa-dd-search:focus { border-color: #0066CC; box-shadow: 0 0 0 2px rgba(0,102,204,0.12); }
    .asa-dd-list {
      max-height: 190px; /* Exactly 5 items x 38px; 6th item scrolls */
      overflow-y: auto;
      padding: 4px;
    }
    .asa-dd-opt {
      height: 38px;
      min-height: 38px;
      padding: 0 10px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      color: #0F172A;
      cursor: pointer;
      user-select: none;
      transition: background 0.12s ease;
    }
    .asa-dd-opt:hover { background: #F2F5FA; }
    .asa-dd-opt.selected { background: #EAF3FF; color: #0066CC; font-weight: 600; }
    .asa-dd-opt-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
    .asa-dd-empty { padding: 14px 10px; text-align: center; font-size: 12.5px; color: #8A94A6; }
  `;
  document.head.appendChild(style);

  // ================= USER SWITCHER =================
  let userMenuEl = null;

  function syncUserChipUI() {
    const curName = window.getAsaCurrentUser();
    const u = USERS.find(x => x.name === curName) || USERS[0];
    document.querySelectorAll(".user-chip").forEach(chip => {
      const av = chip.querySelector(".user-avatar");
      const nm = chip.querySelector(".user-name");
      if (av) av.textContent = u.initials;
      if (nm) nm.textContent = u.name;
      if (!chip.querySelector(".user-chip-caret")) {
        chip.insertAdjacentHTML(
          "beforeend",
          `<svg class="user-chip-caret" viewBox="0 0 24 24" fill="none"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
        );
      }
      chip.title = "Bấm để đổi tài khoản người dùng (test phân quyền)";
    });
    if (userMenuEl) renderUserMenuItems();
  }

  function renderUserMenuItems() {
    const cur = window.getAsaCurrentUser();
    userMenuEl.innerHTML =
      `<div class="asa-user-menu-title">Tài khoản đang đăng nhập</div>` +
      USERS.map(u => `
        <button type="button" class="asa-user-item ${u.name === cur ? "active" : ""}" data-user="${u.name}">
          <span class="asa-user-item-av">${u.initials}</span>
          <span>
            <div class="asa-user-item-name">${u.name}</div>
            <div class="asa-user-item-role">${u.role}</div>
          </span>
          ${u.name === cur ? `<span class="asa-user-check">✓</span>` : ""}
        </button>
      `).join("");
    userMenuEl.querySelectorAll(".asa-user-item").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const chosen = btn.getAttribute("data-user");
        userMenuEl.classList.remove("open");
        window.setAsaCurrentUser(chosen);
      });
    });
  }

  function initUserSwitcher() {
    userMenuEl = document.createElement("div");
    userMenuEl.className = "asa-user-menu";
    document.body.appendChild(userMenuEl);
    syncUserChipUI();

    document.querySelectorAll(".user-chip").forEach(chip => {
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        closeActiveDropdown();
        const rect = chip.getBoundingClientRect();
        renderUserMenuItems();
        userMenuEl.style.top = `${rect.bottom + 8}px`;
        userMenuEl.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
        userMenuEl.classList.toggle("open");
      });
    });
  }

  // ================= SEARCHABLE 5-ITEM DROPDOWN =================
  let panelEl = null;
  let searchInputEl = null;
  let listEl = null;
  let activeSelect = null;
  let activeTrigger = null;

  function ensurePanel() {
    if (panelEl) return;
    panelEl = document.createElement("div");
    panelEl.className = "asa-dd-panel";
    panelEl.innerHTML = `
      <div class="asa-dd-search-wrap">
        <svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.9"/><path d="m21 21-4.35-4.35" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>
        <input class="asa-dd-search" type="text" placeholder="Tìm nhanh..." autocomplete="off" />
      </div>
      <div class="asa-dd-list"></div>
    `;
    panelEl.addEventListener("click", e => e.stopPropagation());
    document.body.appendChild(panelEl);
    searchInputEl = panelEl.querySelector(".asa-dd-search");
    listEl = panelEl.querySelector(".asa-dd-list");
    searchInputEl.addEventListener("input", () => renderPanelOptions(searchInputEl.value));
    searchInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const firstOpt = listEl.querySelector(".asa-dd-opt");
        if (firstOpt) firstOpt.click();
      }
    });
  }

  function closeActiveDropdown() {
    if (panelEl) panelEl.classList.remove("open");
    if (activeTrigger) activeTrigger.classList.remove("open");
    activeSelect = null;
    activeTrigger = null;
  }

  function renderPanelOptions(query) {
    if (!activeSelect || !listEl) return;
    const q = removeDiacritics((query || "").trim());
    const opts = Array.from(activeSelect.options);
    const filtered = opts.filter(o => !q || removeDiacritics(o.textContent).includes(q));
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="asa-dd-empty">Không tìm thấy kết quả phù hợp</div>`;
      return;
    }
    listEl.innerHTML = filtered.map(o => {
      const isSel = o.value === activeSelect.value;
      return `<div class="asa-dd-opt ${isSel ? "selected" : ""}" data-val="${o.value.replace(/"/g, "&quot;")}">
        <span class="asa-dd-opt-text">${o.textContent}</span>
        ${isSel ? `<span>✓</span>` : ""}
      </div>`;
    }).join("");
    listEl.querySelectorAll(".asa-dd-opt").forEach(el => {
      el.addEventListener("click", () => {
        if (!activeSelect) return;
        const val = el.getAttribute("data-val");
        activeSelect.value = val;
        updateTriggerLabel(activeSelect);
        const selRef = activeSelect;
        closeActiveDropdown();
        selRef.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  }

  function openDropdownFor(sel, trigger) {
    if (sel.disabled) return;
    if (activeSelect === sel && panelEl && panelEl.classList.contains("open")) {
      closeActiveDropdown();
      return;
    }
    if (userMenuEl) userMenuEl.classList.remove("open");
    closeActiveDropdown();
    ensurePanel();
    activeSelect = sel;
    activeTrigger = trigger;
    trigger.classList.add("open");

    searchInputEl.value = "";
    renderPanelOptions("");
    panelEl.classList.add("open");

    const rect = trigger.getBoundingClientRect();
    const panelW = Math.max(rect.width, 220);
    panelEl.style.width = `${Math.min(panelW, window.innerWidth - 24)}px`;
    const left = Math.min(rect.left, window.innerWidth - panelW - 12);
    panelEl.style.left = `${Math.max(12, left)}px`;

    const spaceBelow = window.innerHeight - rect.bottom;
    const estH = 248;
    if (spaceBelow < estH && rect.top > estH) {
      panelEl.style.top = `${Math.max(10, rect.top - Math.min(estH, panelEl.offsetHeight || estH) - 6)}px`;
    } else {
      panelEl.style.top = `${rect.bottom + 6}px`;
    }
    setTimeout(() => searchInputEl && searchInputEl.focus(), 10);
  }

  function updateTriggerLabel(sel) {
    const trig = sel._asaTrigger;
    if (!trig) return;
    const labelEl = trig.querySelector(".asa-dd-label");
    const opt = sel.options[sel.selectedIndex] || sel.options[0];
    const txt = opt ? opt.textContent : "";
    labelEl.textContent = txt || "-- Chọn --";
    labelEl.classList.toggle("is-placeholder", !sel.value && txt.startsWith("--"));
    trig.disabled = !!sel.disabled;
  }

  function enhanceOneSelect(sel) {
    if (sel._asaEnhanced || sel.classList.contains("pag-size")) return;
    sel._asaEnhanced = true;
    const isFilter = sel.classList.contains("filter-select");
    const isCell = sel.classList.contains("cell-select");

    const trig = document.createElement("button");
    trig.type = "button";
    trig.className = "asa-dd-trigger" + (isFilter ? " is-filter" : "") + (isCell ? " is-cell" : "");
    trig.innerHTML = `<span class="asa-dd-label"></span><svg class="asa-dd-chev" viewBox="0 0 24 24" fill="none"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    sel.classList.add("asa-native-hidden");
    sel.insertAdjacentElement("afterend", trig);
    sel._asaTrigger = trig;
    updateTriggerLabel(sel);

    trig.addEventListener("click", (e) => {
      e.stopPropagation();
      openDropdownFor(sel, trig);
    });
    sel.addEventListener("change", () => updateTriggerLabel(sel));

    const optObserver = new MutationObserver(() => updateTriggerLabel(sel));
    optObserver.observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
  }

  window.enhanceAsaSelects = function (root = document) {
    root.querySelectorAll("select").forEach(enhanceOneSelect);
  };

  // Patch HTMLSelectElement.prototype.value setter so programmatic .value = ... syncs trigger label
  const valDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  if (valDesc && valDesc.set) {
    Object.defineProperty(HTMLSelectElement.prototype, "value", {
      get: function () { return valDesc.get.call(this); },
      set: function (v) {
        valDesc.set.call(this, v);
        if (this._asaTrigger) updateTriggerLabel(this);
      }
    });
  }

  document.addEventListener("click", (e) => {
    closeActiveDropdown();
    if (userMenuEl) userMenuEl.classList.remove("open");

    // Click anywhere on a modal table row to toggle its checkbox effortlessly
    const row = e.target.closest && e.target.closest(".sheet-table tbody tr");
    if (row && !e.target.closest("input, button, select, a, label, textarea")) {
      const cb = row.querySelector('input[type="checkbox"].apple-check:not(:disabled)');
      if (cb) cb.click();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (panelEl && panelEl.classList.contains("open")) {
      closeActiveDropdown();
      return;
    }
    if (userMenuEl && userMenuEl.classList.contains("open")) {
      userMenuEl.classList.remove("open");
      return;
    }
    const subOpen = document.querySelector(".modal-backdrop.sub-layer.open");
    if (subOpen) {
      subOpen.classList.remove("open");
      return;
    }
    const openModals = document.querySelectorAll(".modal-backdrop.open");
    if (openModals.length > 0) {
      openModals[openModals.length - 1].classList.remove("open");
    }
  });
  window.addEventListener("resize", closeActiveDropdown);
  window.addEventListener("scroll", (e) => {
    if (panelEl && panelEl.contains(e.target)) return;
    closeActiveDropdown();
  }, true);

  function boot() {
    initUserSwitcher();
    window.enhanceAsaSelects(document);
    const bodyObs = new MutationObserver(() => window.enhanceAsaSelects(document));
    bodyObs.observe(document.body, { childList: true, subtree: true });
    const cur = window.getAsaCurrentUser();
    if (cur !== USERS[0].name && typeof window.onAsaUserChange === "function") {
      window.onAsaUserChange(cur, true);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
