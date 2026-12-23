/**
 * Asia trip planner v4 - Shared core
 * docs/design/app-contract.md
 */
import { sync, mergePicks, normalizePlan, planTForConnect, mergeImportPicks, DEFAULT_START_DATE } from "./sync.js";

// --- Event Bus (contract §4) ---
const listeners = new Map();

export const bus = {
  on(event, fn) {
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event).add(fn);
    return () => {
      const set = listeners.get(event);
      if (set) {
        set.delete(fn);
        if (set.size === 0) {
          listeners.delete(event);
        }
      }
    };
  },
  emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`bus listener error on event "${event}":`, err);
      }
    }
  }
};

// --- Back button ---
// Each open screen (city detail, photo viewer, phone tab) adds one history entry.
// The browser Back button closes the latest screen instead of leaving the artifact.
const navStack = [];
export const nav = {
  // Open a screen. Opening the screen that is already on top only replaces its close function.
  open(key, closeFn) {
    const top = navStack[navStack.length - 1];
    if (top && top.key === key) { top.closeFn = closeFn; return; }
    navStack.push({ key, closeFn });
    try { history.pushState({ tripNav: navStack.length }, ""); } catch (e) {}
  },
  // Close a screen from the page (a button or Escape): go back one entry, popstate runs closeFn
  close(key, closeFn) {
    const top = navStack[navStack.length - 1];
    if (top && top.key === key) { history.back(); return; }
    const i = navStack.findIndex((x) => x.key === key);
    if (i >= 0) navStack.splice(i, 1);
    closeFn();
  },
  isOpen(key) { return navStack.some((x) => x.key === key); }
};
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    const top = navStack.pop();
    if (top) top.closeFn();
  });
}

// --- Mode detection (D2) ---
export function isWebMode() {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("web") === "1" || params.get("selftest") === "web-mode") return true;
  if (!window.claude && !params.has("selftest")) return true;
  return false;
}

// --- Utilities (contract §7) ---
export const util = {
  isWebMode,
  distanceKm(lat1, lng1, lat2, lng2) {
    if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return 0;
    const R = 6371;
    const p1 = (Number(lat1) * Math.PI) / 180;
    const p2 = (Number(lat2) * Math.PI) / 180;
    const dp = ((Number(lat2) - Number(lat1)) * Math.PI) / 180;
    const dl = ((Number(lng2) - Number(lng1)) * Math.PI) / 180;
    const a =
      Math.sin(dp / 2) * Math.sin(dp / 2) +
      Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  },

  toKRW(amount, currency) {
    if (amount == null || amount === "" || isNaN(amount)) return null;
    const num = Number(amount);
    if (!isFinite(num)) return null;
    const curr = String(currency || "").toUpperCase();
    if (curr === "KRW") return Math.round(num);
    const rate = data.rates?.toKRW?.[curr];
    if (rate == null || isNaN(rate)) return null;
    return Math.round(num * Number(rate));
  },

  addDays(isoDate, n) {
    if (!isoDate || typeof isoDate !== "string") return "";
    const parts = isoDate.split("-").map(Number);
    if (parts.length < 3 || parts.some(isNaN)) return isoDate;
    const [y, m, d] = parts;
    const dt = new Date(Date.UTC(y, m - 1, d + Number(n || 0)));
    return dt.toISOString().slice(0, 10);
  },

  daysBetween(a, b) {
    if (!a || !b) return 0;
    const [ya, ma, da] = a.split("-").map(Number);
    const [yb, mb, db] = b.split("-").map(Number);
    const utca = Date.UTC(ya, ma - 1, da);
    const utcb = Date.UTC(yb, mb - 1, db);
    return Math.round((utcb - utca) / (24 * 3600 * 1000));
  },

  formatKRW(n) {
    if (n == null || isNaN(n)) return "";
    let num = Number(n);
    if (Math.abs(num) >= 100 && Math.abs(num) < 10000) {
      num = Math.round(num / 100) * 100;
    }
    if (num >= 10000) {
      const man = num / 10000;
      const formatted = Number.isInteger(man) ? String(man) : parseFloat(man.toFixed(1)).toString();
      return `${formatted}만원`;
    }
    return `${Math.round(num).toLocaleString("ko-KR")}원`;
  },

  planDates(plan) {
    if (!plan || !Array.isArray(plan.stops) || plan.stops.length === 0) {
      return [];
    }
    const result = [];
    let currentArrive = plan.startDate || DEFAULT_START_DATE;
    for (let i = 0; i < plan.stops.length; i++) {
      const stop = plan.stops[i];
      const nights = Number(stop.nights) || 0;
      const depart = util.addDays(currentArrive, nights);
      result.push({
        key: stop.key,
        arrive: currentArrive,
        depart
      });
      const overnight = Boolean(stop.leg && stop.leg.overnight);
      currentArrive = util.addDays(depart, overnight ? 1 : 0);
    }
    return result;
  },

  el(tag, attrs = {}, ...children) {
    const element = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class" || k === "className") {
        element.className = v;
      } else if (k === "style" && typeof v === "object") {
        Object.assign(element.style, v);
      } else if (k.startsWith("on") && typeof v === "function") {
        element.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v !== null && v !== undefined && v !== false) {
        element.setAttribute(k, v === true ? "" : v);
      }
    }
    for (const child of children.flat(Infinity)) {
      if (child == null) continue;
      if (typeof child === "string" || typeof child === "number") {
        element.appendChild(document.createTextNode(String(child)));
      } else if (child instanceof Node) {
        element.appendChild(child);
      }
    }
    return element;
  },

  photoStyle(path, count) {
    if (!path || typeof path !== "string" || !path.includes("#")) {
      return { src: path || "" };
    }
    const hashIdx = path.lastIndexOf("#");
    const file = path.slice(0, hashIdx);
    // "#n/N": frame n of a pack with N frames (food and media packs hold many items)
    const [nStr, nTotal] = path.slice(hashIdx + 1).split("/");
    const n = parseInt(nStr, 10) || 0;
    const c = parseInt(nTotal, 10) || (typeof count === "number" && count > 0 ? count : 1);
    const pos = c <= 1 ? "0% 0%" : `0% ${(n / (c - 1)) * 100}%`;
    return {
      backgroundImage: `url(${file})`,
      backgroundSize: `100% ${c * 100}%`,
      backgroundPosition: pos
    };
  },

  toast
};

// --- Store (contract §5) ---
function createEmptyPlan() {
  return {
    version: 1,
    startDate: DEFAULT_START_DATE,
    budget: { dailyMiscKRW: 5000, mealsPerDay: 3 },
    stops: [],
    legs: [],
    requests: []
  };
}

function legKey(from, to) {
  return from + ">" + to;
}

function legHasData(leg) {
  if (!leg) return false;
  return Boolean(leg.mode) || (leg.hours != null && leg.hours !== "") || (leg.cost != null && leg.cost !== "") || Boolean(leg.overnight);
}

function syncLegs(plan) {
  if (!plan || !Array.isArray(plan.stops)) return;
  plan.legMemo = plan.legMemo || {};
  const makeLeg = (from, to) => {
    const saved = plan.legMemo[legKey(from, to)];
    if (saved) {
      const copy = JSON.parse(JSON.stringify(saved));
      copy.fromCityId = from;
      copy.toCityId = to;
      return copy;
    }
    return {
      fromCityId: from,
      toCityId: to,
      mode: null,
      hours: null,
      cost: null,
      currency: null,
      overnight: false
    };
  };
  const saveLegMemo = (leg) => {
    if (leg && leg.fromCityId && leg.toCityId && legHasData(leg)) {
      plan.legMemo[legKey(leg.fromCityId, leg.toCityId)] = JSON.parse(JSON.stringify(leg));
    }
  };
  const stops = plan.stops;
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    const nextStop = stops[i + 1];
    if (!nextStop) {
      if (stops.length > 1 && stop.leg) {
        saveLegMemo(stop.leg);
        stop.leg = {
          mode: null,
          hours: null,
          cost: null,
          currency: null,
          overnight: false
        };
      }
    } else {
      if (!stop.leg) {
        stop.leg = makeLeg(stop.cityId, nextStop.cityId);
      } else {
        if (stop.leg.fromCityId || stop.leg.toCityId) {
          if (stop.leg.fromCityId !== stop.cityId || stop.leg.toCityId !== nextStop.cityId) {
            saveLegMemo(stop.leg);
            stop.leg = makeLeg(stop.cityId, nextStop.cityId);
          }
        } else {
          stop.leg.fromCityId = stop.cityId;
          stop.leg.toCityId = nextStop.cityId;
        }
      }
    }
  }
}

let lastStopTimestamp = 0;
function nextStopKey() {
  let now = Date.now();
  if (now <= lastStopTimestamp) {
    now = lastStopTimestamp + 1;
  }
  lastStopTimestamp = now;
  return "s" + now;
}

const BANNER_PRIORITY = { error: 3, warning: 2, toast: 1 };
let activeBanner = null;
const bannerQueue = [];

function dismissActiveBanner() {
  if (!activeBanner) return;
  if (activeBanner.timer) clearTimeout(activeBanner.timer);
  activeBanner.el?.remove();
  activeBanner = null;
  renderNextBanner();
}

function renderNextBanner() {
  if (typeof document === "undefined") return;
  const slot = document.getElementById("banner-slot");
  if (!slot) return;
  if (activeBanner || bannerQueue.length === 0) {
    if (!activeBanner) slot.innerHTML = "";
    return;
  }
  let bestIdx = 0;
  for (let i = 1; i < bannerQueue.length; i++) {
    if (BANNER_PRIORITY[bannerQueue[i].kind] > BANNER_PRIORITY[bannerQueue[bestIdx].kind]) {
      bestIdx = i;
    }
  }
  const [entry] = bannerQueue.splice(bestIdx, 1);
  slot.innerHTML = "";
  const { kind, text, action, timeoutMs } = entry;
  const div = document.createElement("div");
  div.className = `banner ${kind}`;
  if (kind === "error") {
    div.setAttribute("role", "alert");
    div.setAttribute("aria-live", "assertive");
  } else {
    div.setAttribute("role", "status");
    div.setAttribute("aria-live", "polite");
  }

  const msg = document.createElement("span");
  msg.className = "banner-text";
  msg.textContent = String(text ?? "");
  div.appendChild(msg);

  const actions = document.createElement("div");
  actions.className = "banner-actions";
  if (action && action.label && typeof action.run === "function") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "banner-action";
    btn.textContent = action.label;
    btn.addEventListener("click", () => {
      dismissActiveBanner();
      action.run();
    });
    actions.appendChild(btn);
  }
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "banner-close";
  closeBtn.setAttribute("aria-label", "닫기");
  closeBtn.textContent = "닫기";
  closeBtn.addEventListener("click", () => {
    dismissActiveBanner();
  });
  actions.appendChild(closeBtn);
  div.appendChild(actions);
  slot.appendChild(div);

  let timer = null;
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      if (activeBanner && activeBanner.el === div) {
        dismissActiveBanner();
      }
    }, timeoutMs);
  }
  activeBanner = { entry, el: div, timer };
}

function enqueueBanner(entry) {
  if (typeof document === "undefined") return;
  if (!document.getElementById("banner-slot")) return;
  if (entry.kind === "toast") {
    for (let i = bannerQueue.length - 1; i >= 0; i--) {
      if (bannerQueue[i].kind === "toast") bannerQueue.splice(i, 1);
    }
    if (activeBanner && activeBanner.entry.kind === "toast") {
      if (activeBanner.timer) clearTimeout(activeBanner.timer);
      activeBanner.el?.remove();
      activeBanner = null;
    }
  } else {
    const dupActive = activeBanner && activeBanner.entry.kind === entry.kind && activeBanner.entry.text === entry.text;
    const dupQueued = bannerQueue.some((b) => b.kind === entry.kind && b.text === entry.text);
    if (dupActive || dupQueued) return;
    if (activeBanner && BANNER_PRIORITY[entry.kind] > BANNER_PRIORITY[activeBanner.entry.kind]) {
      if (activeBanner.timer) clearTimeout(activeBanner.timer);
      activeBanner.el?.remove();
      bannerQueue.unshift(activeBanner.entry);
      activeBanner = null;
    }
  }
  bannerQueue.push(entry);
  if (!activeBanner) renderNextBanner();
}

function showStorageBanner(text) {
  enqueueBanner({
    kind: "warning",
    text: String(text ?? ""),
    action: null,
    timeoutMs: 6000
  });
}

function showSaveError() {
  enqueueBanner({
    kind: "error",
    text: "저장하지 못했습니다. 다시 시도하세요",
    action: null,
    timeoutMs: 0
  });
}

let resolveStoreReady;
const storeReadyPromise = new Promise((resolve) => {
  resolveStoreReady = resolve;
});

export function toast(text, action) {
  const hasAction = Boolean(action && action.label && typeof action.run === "function");
  enqueueBanner({
    kind: "toast",
    text: String(text ?? ""),
    action: hasAction ? action : null,
    timeoutMs: hasAction ? 10000 : 5000
  });
}

export const store = {
  ready: storeReadyPromise,
  picksMap: {},
  planObj: createEmptyPlan(),
  undoStack: [],
  useLocal: false,
  isSelftest: false,
  db: null,
  refPicks: null,
  refPlan: null,
  initialized: false,
  readyDone: false,

  async init() {
    if (this.initialized) return this.ready;
    this.initialized = true;

    this.isSelftest =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("selftest");

    if (this.isSelftest) {
      this.readyDone = true;
      resolveStoreReady();
      return this.ready;
    }

    let timeoutId;
    const timeoutPromise = new Promise((resolve) => {
      timeoutId = setTimeout(() => resolve(null), 10000);
    });

    let dbInstance = null;
    try {
      if (typeof window !== "undefined" && window.claude && typeof window.claude.use === "function") {
        const usePromise = window.claude.use("db").catch(() => null);
        dbInstance = await Promise.race([usePromise, timeoutPromise]);
      }
    } catch (e) {
      dbInstance = null;
    }
    clearTimeout(timeoutId);

    if (dbInstance && typeof dbInstance.doc === "function") {
      try {
        this.db = dbInstance;
        this.refPicks = dbInstance.doc("state/picks");
        this.refPlan = dbInstance.doc("state/plan");

        let picksLoaded = false;
        let planLoaded = false;
        const checkReady = () => {
          if (picksLoaded && planLoaded) {
            this.readyDone = true;
            resolveStoreReady();
          }
        };

        this.refPicks.onSnapshot(
          (snap) => {
            // db snapshots are frozen: copy them so setPick can add keys
            this.picksMap = (snap && snap.exists) ? JSON.parse(JSON.stringify(snap.data() || {})) : {};
            picksLoaded = true;
            checkReady();
          },
          (err) => {
            if (this.readyDone) {
              showSaveError();
              return;
            }
            console.warn("db picks snapshot error, fallback to localStorage", err);
            this.fallbackToLocal();
          }
        );

        this.refPlan.onSnapshot(
          (snap) => {
            this.planObj =
              (snap && snap.exists && Array.isArray(snap.data()?.stops))
                ? normalizePlan(JSON.parse(JSON.stringify(snap.data())))
                : createEmptyPlan();
            this.undoStack = [];
            planLoaded = true;
            checkReady();
          },
          (err) => {
            if (this.readyDone) {
              showSaveError();
              return;
            }
            console.warn("db plan snapshot error, fallback to localStorage", err);
            this.fallbackToLocal();
          }
        );
        return this.ready;
      } catch (err) {
        console.warn("db setup error, fallback to localStorage", err);
      }
    }

    this.fallbackToLocal();
    return this.ready;
  },

  async fallbackToLocal() {
    this.useLocal = true;
    if (!sync.enabled()) showStorageBanner("이 기기에만 저장 중 — 계획 창의 '기기 간 동기화'를 켜면 다른 기기와 Claude도 봅니다");
    try {
      const savedPicks = localStorage.getItem("trip-picks");
      this.picksMap = savedPicks ? JSON.parse(savedPicks) : {};
    } catch (e) {
      this.picksMap = {};
    }
    try {
      const savedPlan = localStorage.getItem("trip-plan");
      this.planObj = savedPlan ? normalizePlan(JSON.parse(savedPlan)) : createEmptyPlan();
    } catch (e) {
      this.planObj = createEmptyPlan();
    }
    try {
      this.planT = Number(localStorage.getItem("trip-plan-t")) || 0;
    } catch (e) {
      this.planT = 0;
    }
    if (sync.enabled() && !this.isSelftest) {
      // Start with local data right away and sync in the background
      this.syncNow();
      const pullAgain = () => {
        if (document.visibilityState === "visible") this.syncNow();
      };
      document.addEventListener("visibilitychange", pullAgain);
      setInterval(pullAgain, 90000);
    }
    this.readyDone = true;
    resolveStoreReady();
  },

  // --- Device sync through a GitHub Gist (web mode, see sync.js) ---
  planT: 0,
  syncStatus: "off",
  syncError: "",
  syncAt: 0,
  _syncing: false,
  _syncAgain: false,
  _pushTimer: null,

  saveLocal() {
    try {
      localStorage.setItem("trip-picks", JSON.stringify(this.picksMap));
      localStorage.setItem("trip-plan", JSON.stringify(this.planObj));
      localStorage.setItem("trip-plan-t", String(this.planT || 0));
    } catch (e) {
      this.setSyncStatus("error", "이 기기에 저장하지 못했습니다");
      showSaveError();
    }
  },

  setSyncStatus(status, error = "") {
    this.syncStatus = status;
    this.syncError = error;
    bus.emit("sync:status", { status, error, at: this.syncAt });
  },

  syncData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      planT: this.planT || 0,
      plan: this.planObj,
      picks: this.picksMap
    };
  },

  backupPlan(reason) {
    if (this.isSelftest) return false;
    if (!this.planObj || !Array.isArray(this.planObj.stops) || this.planObj.stops.length === 0) {
      return false;
    }
    try {
      localStorage.setItem(
        "trip-plan-backup",
        JSON.stringify({
          savedAt: new Date().toISOString(),
          reason,
          plan: this.planObj
        })
      );
      return true;
    } catch (e) {
      return false;
    }
  },

  getBackup() {
    try {
      const raw = localStorage.getItem("trip-plan-backup");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) {
      return null;
    }
  },

  async restoreBackup() {
    const b = this.getBackup();
    if (!b || !b.plan) return false;
    this.backupPlan("restore");
    await this.setPlan(b.plan);
    return true;
  },

  async importData(dataObj) {
    const targetPlan = dataObj?.plan || (dataObj?.stops ? dataObj : null);
    if (targetPlan) {
      this.backupPlan("import");
      await this.setPlan(normalizePlan(targetPlan));
    }
    const before = this.picksMap || {};
    const incomingPicks = dataObj?.picks || {};
    const merged = mergeImportPicks(before, incomingPicks);
    const changedIds = Object.keys(merged).filter((id) => {
      const a = before[id];
      const b = merged[id];
      if (a === b) return false;
      if (!a || !b) return true;
      return a.v !== b.v || a.t !== b.t || a.tier !== b.tier || (a.note || "") !== (b.note || "");
    });
    this.picksMap = merged;
    await this.savePicks();
    for (const id of changedIds) {
      bus.emit("pick:changed", { id, v: this.getPick(id) });
    }
    return {
      picks: Object.keys(incomingPicks).length,
      stops: Array.isArray(targetPlan?.stops) ? targetPlan.stops.length : 0
    };
  },

  /** Take newer picks and a newer plan from the gist; true when the gist must be updated. */
  applyRemote(remote) {
    if (!remote) return true;
    const before = this.picksMap;
    const merged = mergePicks(before, remote.picks);
    const changedIds = Object.keys(merged).filter((id) => merged[id] !== before[id]);
    this.picksMap = merged;
    let planChanged = false;
    let kept = false;
    if (remote.plan && (remote.planT || 0) > (this.planT || 0)) {
      const p = normalizePlan(JSON.parse(JSON.stringify(remote.plan)));
      kept = this.backupPlan("remote");
      this.planObj = p;
      this.undoStack = [];
      this.planT = remote.planT;
      planChanged = true;
    }
    if (changedIds.length || planChanged) this.saveLocal();
    for (const id of changedIds) bus.emit("pick:changed", { id, v: this.getPick(id) });
    if (planChanged) bus.emit("plan:changed", { plan: this.planObj });
    if (kept) showStorageBanner("다른 기기의 일정으로 바뀌었습니다. 이전 일정은 '내보내기'의 '이전 일정 되살리기'에 있습니다");
    const rp = remote.picks || {};
    const same = (x, y) => x && y && x.t === y.t && x.v === y.v && (x.note || "") === (y.note || "");
    const picksDiffer = Object.keys(merged).some((id) => !same(merged[id], rp[id]));
    return picksDiffer || (this.planT || 0) > (remote.planT || 0);
  },

  async syncNow() {
    if (!this.useLocal || this.isSelftest || !sync.enabled()) return;
    if (this._syncing) {
      this._syncAgain = true;
      return;
    }
    this._syncing = true;
    this.setSyncStatus("syncing");
    try {
      const remote = await sync.pull();
      if (this.applyRemote(remote)) await sync.push(this.syncData());
      this.syncAt = Date.now();
      this.setSyncStatus("ok");
    } catch (e) {
      console.warn("sync error", e);
      this.setSyncStatus("error", e.message || String(e));
    } finally {
      this._syncing = false;
      if (this._syncAgain) {
        this._syncAgain = false;
        this.schedulePush();
      }
    }
  },

  schedulePush() {
    if (!this.useLocal || this.isSelftest || !sync.enabled()) return;
    clearTimeout(this._pushTimer);
    this._pushTimer = setTimeout(() => this.syncNow(), 1500);
  },

  async connectSync(token) {
    this.setSyncStatus("syncing");
    try {
      await sync.connect(token, this.syncData());
    } catch (e) {
      this.setSyncStatus("off", e.message || String(e));
      throw e;
    }
    try {
      const remote = await sync.pull();
      const t = planTForConnect(this.planT, remote);
      const sameStops = JSON.stringify((remote?.plan?.stops || []).map((s) => [s.cityId, s.nights])) === JSON.stringify((this.planObj?.stops || []).map((s) => [s.cityId, s.nights]));
      if (t !== this.planT && !sameStops) {
        this.backupPlan("connect");
        this.planT = Math.min(t, (remote.planT || 0) - 1);
      }
    } catch (e) {
      sync.disconnect();
      this.setSyncStatus("off", e.message || String(e));
      throw e;
    }
    await this.syncNow();
  },

  disconnectSync() {
    sync.disconnect();
    this.setSyncStatus("off");
  },

  syncInfo() {
    return { enabled: sync.enabled(), gistId: sync.config().gistId || "", status: this.syncStatus, error: this.syncError, at: this.syncAt };
  },

  getPick(id) {
    const item = this.picksMap[id];
    if (!item) return "none";
    return item.v === "curious" ? "like" : (item.v || "none");
  },

  async savePicks() {
    if (this.isSelftest) return;

    if (this.useLocal || !this.refPicks) {
      this.saveLocal();
      this.schedulePush();
      return;
    }

    try {
      // Write the whole map: field keys like "city:홍콩" fail as update paths, and the failed write let the snapshot revert the pick
      await this.refPicks.set({ ...this.picksMap });
    } catch (e) {
      console.error("store.savePicks error", e);
      showSaveError();
    }
  },

  async setPick(id, v) {
    const t = Date.now();
    const existing = this.picksMap[id] || {};
    const nextPick = { ...existing, v, t };
    this.picksMap[id] = nextPick;
    bus.emit("pick:changed", { id, v });
    await this.savePicks();
  },

  picks() {
    return { ...this.picksMap };
  },

  getNote(id) {
    return this.picksMap[id]?.note || "";
  },

  /** City research request with a tier: 2 (more spots) or 3 (visit fixed: full list and restaurants). 0 cancels. */
  getResearchTier(id) {
    const p = this.picksMap[id];
    return p && p.v === "request" ? Number(p.tier) || 2 : 0;
  },

  async setResearch(id, tier) {
    const existing = this.picksMap[id] || {};
    const next = { ...existing, v: tier ? "request" : "none", t: Date.now() };
    if (tier) next.tier = tier;
    else delete next.tier;
    this.picksMap[id] = next;
    bus.emit("pick:changed", { id, v: next.v });
    await this.savePicks();
  },

  async setNote(id, text) {
    const t = Date.now();
    const existing = this.picksMap[id] || { v: "none" };
    const nextPick = { ...existing, note: text, t };
    this.picksMap[id] = nextPick;
    bus.emit("note:changed", { id, text });
    await this.savePicks();
  },

  getPlan() {
    return normalizePlan(JSON.parse(JSON.stringify(this.planObj || createEmptyPlan())));
  },

  async setPlan(plan, opts) {
    if (!opts?.noUndo && this.planObj) {
      this.undoStack.push(JSON.stringify(this.planObj));
      if (this.undoStack.length > 10) {
        this.undoStack.splice(0, this.undoStack.length - 10);
      }
    }
    const p = normalizePlan(JSON.parse(JSON.stringify(plan || createEmptyPlan())));
    syncLegs(p);
    this.planObj = p;
    bus.emit("plan:changed", { plan: this.planObj });

    if (this.isSelftest) return;

    if (this.useLocal || !this.refPlan) {
      this.planT = Date.now();
      this.saveLocal();
      this.schedulePush();
      return;
    }

    try {
      await this.refPlan.set(this.planObj);
    } catch (e) {
      console.error("store.setPlan error", e);
      showSaveError();
    }
  },

  canUndo() {
    return this.undoStack.length > 0;
  },

  async undoPlan() {
    if (this.undoStack.length === 0) return false;
    const item = this.undoStack.pop();
    await this.setPlan(JSON.parse(item), { noUndo: true });
    return true;
  },

  async addStop(cityId) {
    const plan = this.getPlan();
    const stops = plan.stops || [];
    if (stops.length > 0 && stops[stops.length - 1].cityId === cityId) {
      return stops[stops.length - 1].key;
    }
    const key = nextStopKey();
    if (stops.length > 0) {
      const prevStop = stops[stops.length - 1];
      prevStop.leg = prevStop.leg || {};
      prevStop.leg.fromCityId = prevStop.cityId;
      prevStop.leg.toCityId = cityId;
    }
    const familyStop = data.familyStop(cityId);
    stops.push({
      key,
      cityId,
      nights: familyStop ? familyStop.nights : 1,
      note: "",
      excludeBudget: Boolean(familyStop),
      leg: {
        mode: null,
        hours: null,
        cost: null,
        currency: null,
        overnight: false
      }
    });
    plan.stops = stops;
    await this.setPlan(plan);
    const name = data.cityById(cityId)?.city || String(cityId || "").replace(/^city:/, "");
    const n = stops.length;
    toast(name + " · 일정 " + n + "번에 넣었습니다", { label: "되돌리기", run: () => store.undoPlan() });
    return key;
  }
};

// --- Data (contract §6) ---
const loadFailures = [];
async function fetchJsonSafe(url, defaultVal) {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      if (!String(url).startsWith("vbasemaps/")) loadFailures.push(url);
      return defaultVal;
    }
    return await res.json();
  } catch (e) {
    if (!String(url).startsWith("vbasemaps/")) loadFailures.push(url);
    return defaultVal;
  }
}

export const data = {
  cities: [],
  spots: [],
  rates: null,
  constraints: null,
  loadFailures: [],
  cityById(id) {
    return null;
  },
  spotsOfCity(cityId) {
    return [];
  },
  // Family days (Nha Trang, Da Lat, Cam Ranh) have default nights and stay out of the budget
  familyStop(cityId) {
    const name = String(cityId || "").replace(/^city:/, "");
    return (this.constraints?.familyStops || []).find((f) => f.city === name) || null;
  },

  async load() {
    loadFailures.length = 0;
    const defaultConstraints = {
      startDate: DEFAULT_START_DATE,
      familyArrive: "2027-01-18",
      familyDepart: "2027-01-23",
      familyStops: [],
      returnDate: "2027-02-26",
      budgetKRW: 2500000
    };
    const defaultRates = {
      asOf: "",
      approx: true,
      toKRW: { KRW: 1 }
    };

    const [citiesIdx, spotsIdx, cityinfoIdx, ratesJson, constraintsJson] =
      await Promise.all([
        fetchJsonSafe("cities/index.json", []),
        fetchJsonSafe("spots/index.json", []),
        fetchJsonSafe("cityinfo/index.json", []),
        fetchJsonSafe("data/rates.json", null),
        fetchJsonSafe("data/constraints.json", null)
      ]);

    this.rates = ratesJson || defaultRates;
    this.constraints = constraintsJson || defaultConstraints;

    const cityFilesPromises = (Array.isArray(citiesIdx) ? citiesIdx : []).map(
      (f) => fetchJsonSafe(f, [])
    );
    const spotFilesPromises = (Array.isArray(spotsIdx) ? spotsIdx : []).map(
      (f) => fetchJsonSafe(f, [])
    );
    const cityinfoFilesPromises = (Array.isArray(cityinfoIdx) ? cityinfoIdx : []).map(
      (f) => fetchJsonSafe(f, null)
    );

    const [cityFiles, spotFiles, cityinfoFiles] = await Promise.all([
      Promise.all(cityFilesPromises),
      Promise.all(spotFilesPromises),
      Promise.all(cityinfoFilesPromises)
    ]);

    const cityInfoMap = new Map();
    for (const raw of cityinfoFiles) {
      if (!raw) continue;
      const isOldFile = !Array.isArray(raw);
      const entries = isOldFile ? [raw] : raw;
      for (const entry of entries) {
        if (!entry || !entry.city_id) continue;
        const id = entry.city_id;
        if (!cityInfoMap.has(id)) {
          cityInfoMap.set(id, { ...entry });
        } else {
          const cur = cityInfoMap.get(id);
          for (const [k, v] of Object.entries(entry)) {
            if (k === "city_id") continue;
            if (isOldFile) {
              if (v !== undefined && v !== null) {
                cur[k] = v;
              }
            } else if (k === "dishes" && Array.isArray(cur[k]) && Array.isArray(v)) {
              // Research tiers add dishes in later files: keep the old ones, add new names
              const names = new Set(cur[k].map((d) => d && d.name));
              cur[k] = [...cur[k], ...v.filter((d) => d && !names.has(d.name))];
            } else {
              if (
                cur[k] === undefined ||
                cur[k] === null ||
                (Array.isArray(cur[k]) && cur[k].length === 0) ||
                k === "eval" ||
                k === "bus"
              ) {
                cur[k] = v;
              }
            }
          }
        }
      }
    }

    const cities = [];
    const citiesByIdMap = new Map();
    for (const list of cityFiles) {
      if (Array.isArray(list)) {
        for (const c of list) {
          if (!c.id) {
            c.id = `city:${c.city}`;
          } else if (!c.id.startsWith("city:")) {
            c.id = `city:${c.id}`;
          }
          c.info = cityInfoMap.get(c.id) || null;
          cities.push(c);
          citiesByIdMap.set(c.id, c);
        }
      }
    }

    const spots = [];
    const spotsByCityMap = new Map();
    let spotOrder = 0;
    for (const list of spotFiles) {
      if (Array.isArray(list)) {
        for (const s of list) {
          if (!s.cityId) {
            s.cityId = s.city
              ? s.city.startsWith("city:")
                ? s.city
                : `city:${s.city}`
              : "";
          }
          s._order = spotOrder++;
          spots.push(s);

          if (!spotsByCityMap.has(s.cityId)) {
            spotsByCityMap.set(s.cityId, []);
          }
          spotsByCityMap.get(s.cityId).push(s);

          // If spot references a city not in cities list, create synthetic city
          if (s.cityId && !citiesByIdMap.has(s.cityId)) {
            const rawCityName = s.city || s.cityId.replace(/^city:/, "");
            const syntheticCity = {
              id: s.cityId,
              country: s.country || "기타",
              city: rawCityName,
              local: rawCityName,
              kind: "기타",
              desc: "",
              known_for: [],
              sources: [],
              note: "",
              info: null
            };
            cities.push(syntheticCity);
            citiesByIdMap.set(s.cityId, syntheticCity);
          }
        }
      }
    }

    this.cities = cities;
    this.spots = spots;
    this.cityById = (id) => citiesByIdMap.get(id) || null;
    this.spotsOfCity = (cityId) => spotsByCityMap.get(cityId) || [];
    this.loadFailures = [...loadFailures];
    if (loadFailures.length > 0) {
      recordBannerError(`데이터 파일 ${loadFailures.length}개를 받지 못했습니다. 새로 고침하세요`);
    }
  }
};

// --- Boot (contract §4, §8) ---
function recordBannerError(message) {
  enqueueBanner({
    kind: "error",
    text: String(message ?? ""),
    action: null,
    timeoutMs: 0
  });
}

export async function boot() {
  const modules = { map: {}, browse: {}, plan: {} };
  let activeMobilePane = "map";

  // Wire mobile tabs and pane:show before loading so tabs respond during boot
  const mobileTabs = document.getElementById("mobile-tabs");
  if (mobileTabs) {
    mobileTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-pane]");
      if (btn) {
        const pane = btn.getAttribute("data-pane");
        const prev = document.querySelector("#mobile-tabs button.is-active")?.getAttribute("data-pane");
        if (prev && prev !== pane) {
          if (nav.isOpen("pane")) {
            // Back from any later tab returns to the first tab of the chain
            bus.emit("pane:show", { pane });
            return;
          }
          nav.open("pane", () => bus.emit("pane:show", { pane: prev }));
        }
        bus.emit("pane:show", { pane });
      }
    });
  }

  bus.on("pane:show", ({ pane }) => {
    if (typeof window !== "undefined" && window.innerWidth >= 900) {
      return; // on desktop does nothing
    }
    activeMobilePane = pane;
    const paneEls = document.querySelectorAll("#pane-browse, #pane-map, #pane-plan");
    paneEls.forEach((el) => {
      if (el.id === `pane-${pane}`) {
        el.classList.add("is-active");
      } else {
        el.classList.remove("is-active");
      }
    });
    const tabBtns = document.querySelectorAll("#mobile-tabs button[data-pane]");
    tabBtns.forEach((btn) => {
      if (btn.getAttribute("data-pane") === pane) {
        btn.classList.add("is-active");
      } else {
        btn.classList.remove("is-active");
      }
    });
    if (pane === "map") {
      const mapInstance = modules.map?.getMap?.();
      if (mapInstance && typeof mapInstance.invalidateSize === "function") {
        mapInstance.invalidateSize();
      }
    }
  });

  if (typeof window !== "undefined" && window.innerWidth < 900) {
    bus.emit("pane:show", { pane: activeMobilePane });
  }

  const appMainEl = document.getElementById("app-main");
  let bootLoadingEl = document.getElementById("boot-loading");
  if (!bootLoadingEl && appMainEl) {
    bootLoadingEl = document.createElement("div");
    bootLoadingEl.id = "boot-loading";
    bootLoadingEl.className = "boot-loading";
    bootLoadingEl.setAttribute("role", "status");
    bootLoadingEl.setAttribute("aria-live", "polite");
    bootLoadingEl.textContent = "여행 데이터를 불러오는 중…";
    appMainEl.appendChild(bootLoadingEl);
  }
  document.body?.classList.add("is-booting");

  try {
    store.init();
    await Promise.all([data.load(), store.ready]);

    const progressEl = document.getElementById("progress-bar");
    if (progressEl) progressEl.innerHTML = "";

    const moduleConfigs = [
      { name: "map", path: "./map.js", selector: "#pane-map" },
      { name: "browse", path: "./browse.js", selector: "#pane-browse" },
      { name: "plan", path: "./plan.js", selector: "#pane-plan" }
    ];

    for (const mc of moduleConfigs) {
      try {
        const mod = await import(mc.path);
        const paneEl = document.querySelector(mc.selector);
        const ctx = { bus, store, data, util, nav, el: paneEl, modules };
        if (typeof mod.init === "function") {
          const api = mod.init(ctx);
          modules[mc.name] = api || {};
        }
      } catch (err) {
        console.error(`Failed to init module ${mc.name}:`, err);
        recordBannerError(`모듈 오류 (${mc.name}): ${err.message || String(err)}`);
      }
    }
  } finally {
    bootLoadingEl?.remove();
    document.body?.classList.remove("is-booting");
  }

  if (isWebMode()) {
    const header = document.getElementById("app-header");
    if (header) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.id = "sync-dot";
      dot.className = "sync-dot is-off";
      const drawSyncDot = () => {
        const info = store.syncInfo();
        let state = "off";
        let label = "동기화 꺼짐 · 이 기기에만 저장";
        if (info.status === "syncing") {
          state = "syncing";
          label = "동기화 중";
        } else if (info.status === "ok") {
          state = "ok";
          label = "동기화됨";
        } else if (info.status === "error") {
          state = "error";
          label = "동기화 오류: " + (info.error || "");
        }
        dot.className = `sync-dot is-${state}`;
        dot.title = label;
        dot.setAttribute("aria-label", label);
      };
      drawSyncDot();
      bus.on("sync:status", drawSyncDot);
      dot.addEventListener("click", () => {
        const panePlanEl = document.getElementById("pane-plan");
        if (panePlanEl?.classList.contains("is-collapsed")) {
          document.getElementById("toggle-plan")?.click();
        }
        bus.emit("pane:show", { pane: "plan" });
        modules.plan?.openSync?.();
      });
      header.appendChild(dot);
    }
  }

  // On mobile (< 900px), restore active mobile pane (or default map) and invalidate map size
  if (typeof window !== "undefined" && window.innerWidth < 900) {
    bus.emit("pane:show", { pane: activeMobilePane });
  }

  if (typeof window !== "undefined" && !new URLSearchParams(window.location.search).has("selftest")) {
    const m = window.location.hash.match(/^#city=([^&]+)(?:&tab=(overview|spots))?$/);
    if (m) {
      let cityId = "";
      try {
        cityId = decodeURIComponent(m[1]);
      } catch {}
      if (cityId && data.cityById(cityId)) {
        const tab = m[2] || "overview";
        bus.emit("pane:show", { pane: "browse" });
        bus.emit("city:focus", { cityId, source: "search", tab });
      }
    }
  }

  // Desktop sidebars toggle (D5)
  const appMain = document.getElementById("app-main");
  const paneBrowse = document.getElementById("pane-browse");
  const panePlan = document.getElementById("pane-plan");
  const toggleBrowse = document.getElementById("toggle-browse");
  const togglePlan = document.getElementById("toggle-plan");

  if (appMain && toggleBrowse && togglePlan) {
    let sidebarState = { browseCollapsed: false, planCollapsed: false };
    try {
      const saved = localStorage.getItem("trip-sidebars");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed === "object" && parsed !== null) {
          sidebarState.browseCollapsed = Boolean(parsed.browseCollapsed);
          sidebarState.planCollapsed = Boolean(parsed.planCollapsed);
          if (typeof parsed.browseWidth === "number") sidebarState.browseWidth = parsed.browseWidth;
        }
      }
    } catch (_) {}

    const saveSidebarState = () => {
      try {
        localStorage.setItem("trip-sidebars", JSON.stringify(sidebarState));
      } catch (_) {}
    };

    const applySidebarState = () => {
      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 900;
      if (isDesktop) {
        appMain.classList.toggle("collapsed-browse", sidebarState.browseCollapsed);
        paneBrowse?.classList.toggle("is-collapsed", sidebarState.browseCollapsed);
        toggleBrowse.textContent = sidebarState.browseCollapsed ? "›" : "‹";

        appMain.classList.toggle("collapsed-plan", sidebarState.planCollapsed);
        panePlan?.classList.toggle("is-collapsed", sidebarState.planCollapsed);
        togglePlan.textContent = sidebarState.planCollapsed ? "‹" : "›";
      } else {
        appMain.classList.remove("collapsed-browse", "collapsed-plan");
        paneBrowse?.classList.remove("is-collapsed");
        panePlan?.classList.remove("is-collapsed");
        toggleBrowse.textContent = "‹";
        togglePlan.textContent = "›";
      }
    };

    applySidebarState();

    // Browse pane width: drag its right edge (280 px to 70% of the window), double-click resets, saved with the sidebar state
    const MIN_BROWSE_W = 280;
    const maxBrowseW = () => Math.round(window.innerWidth * 0.7);
    const setBrowseWidth = (w) => {
      const clamped = Math.max(MIN_BROWSE_W, Math.min(maxBrowseW(), Math.round(w)));
      appMain.style.setProperty("--browse-w", `${clamped}px`);
      return clamped;
    };
    if (typeof sidebarState.browseWidth === "number") setBrowseWidth(sidebarState.browseWidth);
    const resizer = document.createElement("div");
    resizer.className = "browse-resizer";
    resizer.title = "끌어서 너비 조절 (두 번 누르면 원래대로)";
    appMain.appendChild(resizer);
    const refreshMap = () => {
      const mapInstance = modules.map?.getMap?.();
      if (mapInstance && typeof mapInstance.invalidateSize === "function") mapInstance.invalidateSize();
    };
    resizer.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      resizer.setPointerCapture(e.pointerId);
      resizer.classList.add("is-dragging");
      appMain.classList.add("is-resizing");
      const left = appMain.getBoundingClientRect().left;
      const onMove = (ev) => setBrowseWidth(ev.clientX - left);
      const onUp = (ev) => {
        resizer.releasePointerCapture(ev.pointerId);
        resizer.removeEventListener("pointermove", onMove);
        resizer.removeEventListener("pointerup", onUp);
        resizer.classList.remove("is-dragging");
        appMain.classList.remove("is-resizing");
        sidebarState.browseWidth = setBrowseWidth(ev.clientX - left);
        saveSidebarState();
        refreshMap();
      };
      resizer.addEventListener("pointermove", onMove);
      resizer.addEventListener("pointerup", onUp);
    });
    resizer.addEventListener("dblclick", () => {
      appMain.style.removeProperty("--browse-w");
      delete sidebarState.browseWidth;
      saveSidebarState();
      refreshMap();
    });

    toggleBrowse.addEventListener("click", () => {
      sidebarState.browseCollapsed = !sidebarState.browseCollapsed;
      saveSidebarState();
      applySidebarState();
      const mapInstance = modules.map?.getMap?.();
      if (mapInstance && typeof mapInstance.invalidateSize === "function") {
        mapInstance.invalidateSize();
      }
    });

    togglePlan.addEventListener("click", () => {
      sidebarState.planCollapsed = !sidebarState.planCollapsed;
      saveSidebarState();
      applySidebarState();
      const mapInstance = modules.map?.getMap?.();
      if (mapInstance && typeof mapInstance.invalidateSize === "function") {
        mapInstance.invalidateSize();
      }
    });

    if (typeof window !== "undefined") {
      window.addEventListener("resize", () => {
        applySidebarState();
      });
    }
  }

  // Selftest runner
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const testName = params.get("selftest");
    if (testName) {
      try {
        const testMod = await import(`./tests/${testName}.test.js`);
        const result = await testMod.run({ bus, store, data, util, modules });
        const pre = document.createElement("pre");
        pre.id = "selftest-result";
        if (result && result.pass) {
          pre.textContent = `PASS ${result.detail || ""}`.trim();
        } else {
          pre.textContent = `FAIL ${result?.detail || "test failed"}`.trim();
        }
        document.body.appendChild(pre);
      } catch (err) {
        const pre = document.createElement("pre");
        pre.id = "selftest-result";
        pre.textContent = `FAIL ${err.message || String(err)}`.trim();
        document.body.appendChild(pre);
      }
    }
  }
}

