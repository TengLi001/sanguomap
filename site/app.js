/* ═══════════════════════════════════════════════
   三國演義 · 地圖沙盤 — 交互邏輯
   數據源: data.js (window.SANGUO_DATA)
   ═══════════════════════════════════════════════ */
"use strict";

/* ─────────── 常量 ─────────── */

const ERAS = [
  { id: "huangjin", name: "黄巾之乱", short: "黄巾", from: 184, to: 189 },
  { id: "zhuhou", name: "群雄逐鹿", short: "逐鹿", from: 190, to: 199 },
  { id: "guandu", name: "官渡之战", short: "官渡", from: 200, to: 207 },
  { id: "chibi", name: "赤壁鏖兵", short: "赤壁", from: 208, to: 219 },
  { id: "sanfen", name: "三分鼎立", short: "三分", from: 220, to: 228 },
  { id: "beifa", name: "北伐中原", short: "北伐", from: 229, to: 249 },
  { id: "guijin", name: "三分归晋", short: "归晋", from: 250, to: 280 },
];

// 每个阶段共用同一导读入口；赤壁另有六节精读。
const ERA_GUIDES = {
  huangjin: {
    title: ["苍天已变", "乱世初启"],
    lede: "从黄巾起事到汉末风云，沿着地图上的城池与人物，读一场乱世的开端。",
  },
  zhuhou: {
    title: ["群雄并起", "逐鹿中原"],
    lede: "从诸侯会盟到群雄争衡，翻开一座座城池的往事，看天下大势如何流转。",
  },
  guandu: {
    title: ["风起官渡", "北地争雄"],
    lede: "沿着官渡前后的战事，走近袁曹争锋。将地图上的胜负，放回演义的叙事之中。",
  },
  chibi: {
    title: ["大江东去", "天下三分"],
    lede: "公元 208 年，曹操挥师南下。荆州易主，孙刘结盟，天下的走向，在长江两岸悄然改变。",
  },
  sanfen: {
    title: ["山河三分", "鼎足而立"],
    lede: "从三分格局看各地兴亡，循着这一阶段的大事与回目，读人物的选择与命运。",
  },
  beifa: {
    title: ["旌旗北望", "山河未定"],
    lede: "沿着北伐与魏蜀吴之间的往事，重读演义后半卷，寻访山河之间的进退与抉择。",
  },
  guijin: {
    title: ["百年风云", "三分归晋"],
    lede: "循着三国后期的城池与战事，读到演义的终章，回望这一卷百年兴亡。",
  },
};

const TYPE_NAMES = {
  capital: "都城",
  city: "城池",
  pass: "关隘",
  battle: "战场",
  region: "地域",
  other: "其他",
};

const TYPE_COLORS = {
  capital: "#c0392b",
  city: "#d8b25c",
  pass: "#7fa8a0",
  battle: "#b0623a",
  region: "#8a7ba8",
  other: "#9a8f78",
};

const YEAR_MIN = 184,
  YEAR_MAX = 280;

/* ─────────── 底图图源（高德在国内可达且快；OSM 备用供海外/代理环境） ─────────── */

const DEFAULT_BASEMAP = "atlas";

const BASEMAPS = {
  atlas: { name: "图册", gcj: false, opts: {} },
  gaode: {
    name: "今图",
    gcj: true,
    url: "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}",
    opts: {
      subdomains: ["1", "2", "3", "4"],
      maxZoom: 18,
      attribution: "&copy; <a href='https://www.amap.com/'>高德地图</a>",
    },
  },
  gaodesat: {
    name: "卫星",
    gcj: true,
    url: "https://webst0{s}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}",
    opts: {
      subdomains: ["1", "2", "3", "4"],
      maxZoom: 18,
      attribution: "&copy; <a href='https://www.amap.com/'>高德地图</a>",
    },
  },
  osm: {
    name: "OSM",
    gcj: false,
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    opts: {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
  },
};

/* WGS84 → GCJ-02（火星坐标）纠偏，用于高德系底图上钉准位置 */
function _tfLat(x, y) {
  let r =
    -100 +
    2 * x +
    3 * y +
    0.2 * y * y +
    0.1 * x * y +
    0.2 * Math.sqrt(Math.abs(x));
  r +=
    ((20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2) / 3;
  r +=
    ((20 * Math.sin(y * Math.PI) + 40 * Math.sin((y / 3) * Math.PI)) * 2) / 3;
  r +=
    ((160 * Math.sin((y / 12) * Math.PI) + 320 * Math.sin((y * Math.PI) / 30)) *
      2) /
    3;
  return r;
}
function _tfLng(x, y) {
  let r =
    300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  r +=
    ((20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2) / 3;
  r +=
    ((20 * Math.sin(x * Math.PI) + 40 * Math.sin((x / 3) * Math.PI)) * 2) / 3;
  r +=
    ((150 * Math.sin((x / 12) * Math.PI) + 300 * Math.sin((x / 30) * Math.PI)) *
      2) /
    3;
  return r;
}
function wgs2gcj(lat, lng) {
  // 境外粗判：不做偏移
  if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271)
    return [lat, lng];
  const a = 6378245.0,
    ee = 0.00669342162296594323;
  const radLat = (lat / 180) * Math.PI;
  let magic = Math.sin(radLat);
  magic = 1 - ee * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  let dLat = _tfLat(lng - 105, lat - 35);
  let dLng = _tfLng(lng - 105, lat - 35);
  dLat = (dLat * 180) / (((a * (1 - ee)) / (magic * sqrtMagic)) * Math.PI);
  dLng = (dLng * 180) / ((a / sqrtMagic) * Math.cos(radLat) * Math.PI);
  return [lat + dLat, lng + dLng];
}

function toDisplay(lat, lng) {
  return BASEMAPS[state.basemap]?.gcj ? wgs2gcj(lat, lng) : [lat, lng];
}
const locLL = (loc) => toDisplay(loc.lat, loc.lng);

/* ─────────── 状态 ─────────── */

const state = {
  year: 208,
  mode: "upto", // upto | window | era | all
  activeEra: null, // 阶段按钮激活时
  imps: new Set([1, 2, 3]),
  playing: false,
  selectedLoc: null, // 当前选中的地点 id
  fig: null, // 当前选中的历史人物名
  tab: "place",
  basemap: DEFAULT_BASEMAP, // 底图图源 id
};

const DATA = window.SANGUO_DATA;
const byLoc = new Map(); // locId -> events[]（按年排序）
for (const ev of DATA.events) {
  if (!byLoc.has(ev.locationId)) byLoc.set(ev.locationId, []);
  byLoc.get(ev.locationId).push(ev);
}
const locById = new Map(DATA.locations.map((l) => [l.id, l]));

/* 人物索引：人名 -> 该人物卷入的事件[] */
const figEvents = new Map();
for (const ev of DATA.events) {
  for (const f of ev.figures || []) {
    if (!figEvents.has(f)) figEvents.set(f, []);
    figEvents.get(f).push(ev);
  }
}
const FIGS_RANKED = [...figEvents.entries()].sort(
  (a, b) => b[1].length - a[1].length,
);

/* 人物档案（data/figures.json 经 merge 合入） */
const PROF = DATA.figureProfiles || {};
const FACTIONS = {
  wei: { n: "魏", c: "#6d8dc5" },
  shu: { n: "蜀", c: "#d05045" },
  wu: { n: "吴", c: "#43a377" },
  jin: { n: "晋", c: "#9d7bb8" },
  han: { n: "汉", c: "#c9a227" },
  qun: { n: "群", c: "#9a8f78" },
};
let figFaction = null; // 当前人物列表的势力筛选

/* ─────────── 势力版图 ─────────── */

const TERR_COARSE = DATA.territory || { snapshots: [] }; // 手绘粗多边形（兜底，file:// 下也可用）
let TERR_GIS = null; // data/territory_gis.json?v=c08f64c4994a —— 图志势力示意（懒加载）
let terrRegionById = null; // GIS region id -> {f, rings:[[lng,lat]...]}
let terrVisible = true; // 版图叠层开关（默认开）

/* 版图层专用势力色（在六大势力之上补充演义前期主角集团） */
const TERR_FACTIONS = Object.assign({}, FACTIONS, {
  zhuo: { n: "西北军", c: "#b16a3d" }, // 董卓—李傕郭汜—馬騰韓遂系
  ysn: { n: "河北袁氏", c: "#4f93a6" }, // 袁紹·袁尚殘部
  ysh: { n: "淮南袁术", c: "#c05d92" }, // 袁術
  lzn: { n: "益州刘氏", c: "#cfa15e" }, // 劉焉·劉璋
});

/* 图志势力示意（约 38 个时点）；获取失败（如 file:// 直开）则用粗多边形 */
fetch("data/territory_gis.json?v=c08f64c4994a")
  .then((r) =>
    r.ok ? r.json() : Promise.reject(new Error("http " + r.status)),
  )
  .then((j) => {
    TERR_GIS = j;
    terrRegionById = new Map(j.regions.map((rg) => [rg.id, rg]));
    terrSnapYear = null;
    refreshTerritory();
    refreshFactionKey();
    console.log(
      `[三國沙盤] 勢力版圖就緒：${TERR_GIS.snapshots.length} 時點 / ${TERR_GIS.regions.length} 區域`,
    );
  })
  .catch(() =>
    console.log("[三國沙盤] 未找到 territory_gis.json，使用簡化版圖"),
  );

function terrSnapshotFor(year) {
  const list = (TERR_GIS ? TERR_GIS.snapshots : TERR_COARSE.snapshots) || [];
  let cur = null;
  for (const sn of list) {
    if (sn.year <= year) cur = sn;
    else break;
  }
  return cur || null; // 年份早于首个时点则不显示
}

function refreshTerritory() {
  const want = terrVisible ? terrSnapshotFor(state.year) : null;
  if ((want && want.year) === terrSnapYear) return;
  terrSnapYear = want ? want.year : null;
  const coordinates = BASEMAPS[state.basemap].gcj ? "gcj" : "wgs";
  if (coordinates !== territoryCoordinates || !want) {
    territoryLayer.clearLayers();
    territoryRegions.clear();
    territoryCoordinates = coordinates;
  }
  if (!want) return;

  if (TERR_GIS && typeof want.regions[0] === "string") {
    /* 相邻时点复用相同区域，只替换真正改变的边界。 */
    const wanted = new Set(want.regions);
    for (const [id, layer] of territoryRegions) {
      if (!wanted.has(id)) {
        territoryLayer.removeLayer(layer);
        territoryRegions.delete(id);
      }
    }
    // Coarse fallback layers have no shared region id.
    if (!territoryRegions.size) territoryLayer.clearLayers();
    want.regions.forEach((rid, i) => {
      const reg = terrRegionById.get(rid);
      if (!reg) return;
      const fac = TERR_FACTIONS[reg.f] || FACTIONS.qun;
      const tip =
        `<span class="loc-label">${fac.n} · ${want.year}年` +
        (i === 0 && want.note
          ? `<br><small>${esc(want.note)}</small><br><small>勢力範圍僅示大勢</small></span>`
          : "</span>");
      const existing = territoryRegions.get(rid);
      if (existing) {
        existing.setTooltipContent(tip);
        existing.bringToFront();
        return;
      }
      const layer = L.polygon(
        reg.rings.map((ring) => ring.map(([ln, la]) => toDisplay(la, ln))),
        {
          pane: "territory",
          color: fac.c,
          weight: 0.8,
          opacity: 0.38,
          fillColor: fac.c,
          fillOpacity: state.basemap==="atlas" ? 0.24 : 0.16,
          interactive: true,
          noClip: true,
        },
      )
        .bindTooltip(tip, { sticky: true, className: "loc-label" })
        .addTo(territoryLayer);
      territoryRegions.set(rid, layer);
    });
    return;
  }

  /* ---- 兜底：手绘粗多边形 ---- */
  territoryRegions.clear();
  territoryLayer.clearLayers();
  for (const r of want.regions) {
    if (typeof r === "string") continue; // 异构混入保护
    const fac = FACTIONS[r.f] || FACTIONS.qun;
    L.polygon(
      r.pts.map(([la, ln]) => toDisplay(la, ln)),
      {
        pane: "territory",
        color: fac.c,
        weight: 1,
        opacity: 0.3,
        fillColor: fac.c,
        fillOpacity: 0.18,
        interactive: true,
        noClip: true,
      },
    )
      .bindTooltip(
        `<span class="loc-label">${fac.n} · ${want.year}年前后<br><small>${esc(want.note)}</small></span>`,
        { sticky: true, className: "loc-label" },
      )
      .addTo(territoryLayer);
  }
}

function figYears(p) {
  if (!p || (!p.b && !p.d)) return "";
  return `${p.b ?? "？"}—${p.d ?? "？"}`;
}

/* 回目索引：中文数字回次 -> 该回全部大事 */
function cnToInt(str) {
  const D = {
    零: 0,
    一: 1,
    二: 2,
    两: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
  };
  let section = 0,
    val = 0;
  for (const ch of str) {
    if (D[ch] !== undefined) val = D[ch];
    else if (ch === "十") {
      section += (val || 1) * 10;
      val = 0;
    } else if (ch === "百") {
      section += (val || 1) * 100;
      val = 0;
    } else if (ch === "千") {
      section += (val || 1) * 1000;
      val = 0;
    }
  }
  return section + val;
}
const CHAPTERS = [],
  chapByNum = new Map();
for (const ev of DATA.events) {
  for (const c of ev.chapters || []) {
    const m = String(c).match(/^(第.+?回)/);
    if (!m) continue;
    const num = cnToInt(m[1].slice(1, -1));
    let ch = chapByNum.get(num);
    if (!ch) {
      ch = { num, title: c, events: [] };
      chapByNum.set(num, ch);
      CHAPTERS.push(ch);
    }
    ch.events.push(ev);
  }
}
CHAPTERS.sort((a, b) => a.num - b.num);
let curChap = null; // 当前打开的回目号
let chapterScope = "node";
let chapterTimeKey = "";

/* ─────────── 工具 ─────────── */

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );

/* ─────────── 帮助弹层（最先绑定，务必在任何可能抛错的初始化之前） ─────────── */

(function wireHelpModal() {
  const modal = document.getElementById("help-modal");
  if (!modal) return;
  const app = document.getElementById("app"),
    closeButton = modal.querySelector(".modal-close");
  let returnFocus = null,
    previousInert = false;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  const heading = modal.querySelector("h3");
  heading.id = "help-title";
  modal.setAttribute("aria-labelledby", heading.id);
  modal.querySelector(".modal-card").tabIndex = -1;
  const open = () => {
    if (modal.classList.contains("show")) return;
    if (state.playing) stopPlay();
    returnFocus = document.activeElement;
    previousInert = app.inert;
    app.inert = true;
    modal.classList.add("show");
    closeButton.focus({ preventScroll: true });
  };
  const close = () => {
    if (!modal.classList.contains("show")) return;
    modal.classList.remove("show");
    app.inert = previousInert;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  };
  modal.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const items = [
      ...modal.querySelectorAll(
        'button:not(:disabled),a[href],input,select,[tabindex="0"]',
      ),
    ].filter((n) => n.getClientRects().length);
    if (!items.length) return;
    const first = items[0],
      last = items.at(-1),
      active = document.activeElement;
    if (e.shiftKey && (active === first || !items.includes(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !items.includes(active))) {
      e.preventDefault();
      first.focus();
    }
  });
  document.getElementById("btn-help").addEventListener("click", open);
  modal.querySelector(".modal-close").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      close();
      const sr = document.getElementById("search-results");
      if (sr) sr.hidden = true;
    }
  });
})();

const eraOfYear = (y) =>
  ERAS.find((e) => y >= e.from && y <= e.to) || ERAS[ERAS.length - 1];

function eventMatches(ev) {
  if (!state.imps.has(ev.importance)) return false;
  switch (state.mode) {
    case "upto":
      return ev.year <= state.year;
    case "window":
      return Math.abs(ev.year - state.year) <= 5;
    case "era": {
      const e = state.activeEra
        ? ERAS.find((x) => x.id === state.activeEra)
        : eraOfYear(state.year);
      return ev.year >= e.from && ev.year <= e.to;
    }
    default:
      return true; // all
  }
}

function visibleRange() {
  switch (state.mode) {
    case "upto":
      return [YEAR_MIN, state.year];
    case "window":
      return [state.year - 5, state.year + 5];
    case "era": {
      const e = state.activeEra
        ? ERAS.find((x) => x.id === state.activeEra)
        : eraOfYear(state.year);
      return [e.from, e.to];
    }
    default:
      return [YEAR_MIN, YEAR_MAX];
  }
}

// 阅读入口遵循当前时间范围；截至模式只推荐当前阶段已经发生的事。
function readingEvents() {
  const era = currentEra();
  return DATA.events.filter(
    (e) =>
      eventMatches(e) &&
      (state.mode !== "upto" || (e.year >= era.from && e.year <= era.to)),
  );
}
function readingTimeLabel() {
  if (state.mode === "all") return "全时段";
  if (state.mode === "era") {
    const e = currentEra();
    return `${e.name} · ${e.from}—${e.to} 年`;
  }
  if (state.mode === "window") return `${state.year} 年前后五年`;
  return `${currentEra().name} · 截至 ${state.year} 年`;
}

/* ─────────── 地图 ─────────── */

const map = L.map("map", {
  center: toDisplay(33, 112),
  zoom: window.innerWidth <= 900 ? 4.8 : 5.8,
  zoomSnap: 0.1,
  minZoom: 4,
  maxZoom: 17,
  zoomControl: true,
  attributionControl: true,
});

/* 势力版图层所在 pane：在瓦片之上、标记之下，blur 出水墨边缘 */
map.createPane("territory");
const terrPane = map.getPane("territory");
terrPane.style.zIndex = 270;
terrPane.style.filter = "blur(.4px)";

let basemapLayer = null;
const territoryLayer = L.layerGroup([], { pane: "territory" }).addTo(map);
let terrSnapYear = null; // 当前已渲染的版图时点
const territoryRegions = new Map();
let territoryCoordinates = null;

function applyBasemap(id) {
  map.closePopup();
  if (!BASEMAPS[id]) id = DEFAULT_BASEMAP;
  state.basemap = id;
  const cfg = BASEMAPS[id];
  try {
    localStorage.setItem("sanguo-basemap", id);
    localStorage.setItem("sanguo-atlas-edition", "1");
  } catch (_) {}
  if (basemapLayer) map.removeLayer(basemapLayer);
  document.body.classList.toggle("atlas-mode", id === "atlas");
  const credit =
    '<a href="https://registry.opendata.aws/terrain-tiles/" title="Mapzen Terrain Tiles · GMTED2010 / SRTM courtesy of USGS · ETOPO1 NOAA" target="_blank" rel="noopener">Mapzen · USGS · NOAA</a> · <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>';
  if (id === "atlas") map.attributionControl.addAttribution(credit);
  else map.attributionControl.removeAttribution(credit);
  if (id === "atlas") {
    basemapLayer = atlasLayer.addTo(map);
    loadAtlas();
  } else {
    basemapLayer = L.tileLayer(cfg.url, { ...cfg.opts }).addTo(map);
    basemapLayer.bringToBack();
    $("#atlas-loading").hidden = true;
  }
  // 高德系底图需要 GCJ-02 坐标：重摆所有标记
  for (const [locId, m] of markers) {
    const loc = locById.get(locId);
    if (loc) m.setLatLng(locLL(loc));
  }
  terrSnapYear = null; // 版图多边形也需按新坐标系重绘
  refreshTerritory();
  refreshCityLabels();
  drawStoryRoute();
  window.AtlasSideStories?.refreshMap();
  document
    .querySelectorAll(".bm-btn")
    .forEach((b) => b.classList.toggle("active", b.dataset.bm === id));
}

function buildBasemapBar() {
  $("#basemap-bar").innerHTML =
    `<span class="bm-label">底圖</span>` +
    Object.entries(BASEMAPS)
      .filter(([id]) => id !== "osm")
      .map(
        ([id, b]) =>
          `<button class="bm-btn" data-bm="${id}" title="${id === "atlas" ? "山川历史图册" : id === "gaode" ? "现代地图，古今对照" : "卫星影像"}">${b.name}</button>`,
      )
      .join("");
}

const markerLayer = L.layerGroup().addTo(map);
const markers = new Map(); // locId -> circleMarker
let selectedMarker = null;

function markerRadius(n) {
  return Math.min(7, 2.4 + Math.sqrt(n) * 0.65);
}

let visibleEventsKey = "",
  visibleEventsIndex = new Map();
function locVisibleEvents(loc) {
  const key = [
    state.mode,
    state.year,
    state.activeEra,
    [...state.imps].sort().join(""),
  ].join(":");
  if (key !== visibleEventsKey) {
    visibleEventsKey = key;
    visibleEventsIndex = new Map();
    for (const ev of DATA.events) {
      if (!eventMatches(ev)) continue;
      if (!visibleEventsIndex.has(ev.locationId))
        visibleEventsIndex.set(ev.locationId, []);
      visibleEventsIndex.get(ev.locationId).push(ev);
    }
  }
  return visibleEventsIndex.get(loc.id) || [];
}

function buildMarker(loc) {
  const evs = byLoc.get(loc.id) || [];
  const has3 = evs.some((e) => e.importance === 3);
  const color = TYPE_COLORS[loc.type] || TYPE_COLORS.other;
  const m = L.circleMarker(locLL(loc), {
    radius: markerRadius(evs.length),
    color: "#faf5e5",
    weight: 1.3,
    fillColor: color,
    fillOpacity: 0.95,
    className: "atlas-city",
  });
  m.on("click", () => openMapLocation(loc));
  m.bindTooltip(
    () => {
      const n = locVisibleEvents(loc).length;
      return `<span class="loc-label">${esc(loc.name)} · ${n}事</span>`;
    },
    { direction: "top", offset: [0, -6], className: "loc-label" },
  );
  return m;
}

function openMapLocation(loc) {
  if (state.playing) stopPlay();
  const point = map.latLngToContainerPoint(locLL(loc));
  const nearby = [...markers.entries()]
    .filter(
      ([, marker]) =>
        map.hasLayer(marker) &&
        map.latLngToContainerPoint(marker.getLatLng()).distanceTo(point) <= 12,
    )
    .map(([id]) => locById.get(id));
  if (nearby.length < 2) {
    selectLocation(loc.id, { pan: true });
    return;
  }
  const menu = document.createElement("div");
  menu.className = "map-place-picker";
  menu.innerHTML = `<strong>相邻地点 · ${nearby.length} 处</strong>${nearby.map((l) => `<button type="button" data-map-location="${esc(l.id)}"><span>${esc(l.name)}</span><small>${locVisibleEvents(l).length} 件当前大事</small></button>`).join("")}`;
  menu.addEventListener("click", (e) => {
    const button = e.target.closest("[data-map-location]");
    if (!button) return;
    map.closePopup();
    selectLocation(button.dataset.mapLocation, { pan: true });
  });
  L.popup({
    maxWidth: 280,
    minWidth: 190,
    maxHeight: Math.max(65, Math.min(260, map.getSize().y - 64)),
  })
    .setLatLng(locLL(loc))
    .setContent(menu)
    .openOn(map);
}

function refreshMarkers() {
  if (window.AtlasGuide?.active()) {
    markerLayer.clearLayers();
    return;
  }
  const toKeep = new Set();
  for (const loc of DATA.locations) {
    const n = locVisibleEvents(loc).length;
    if (n === 0 && loc.id !== state.selectedLoc) continue;
    const zoom = map.getZoom();
    if (
      zoom < 6 &&
      n < 3 &&
      !MAJOR_CITIES.has(loc.id) &&
      loc.id !== state.selectedLoc
    )
      continue;
    if (
      zoom < 5 &&
      n < 6 &&
      !MAJOR_CITIES.has(loc.id) &&
      loc.id !== state.selectedLoc
    )
      continue;
    toKeep.add(loc.id);
    let m = markers.get(loc.id);
    if (!m) {
      m = buildMarker(loc);
      markers.set(loc.id, m);
    }
    const radius = markerRadius(n);
    if (m.getRadius() !== radius) m.setRadius(radius);
    if (!map.hasLayer(m)) m.addTo(markerLayer);
  }
  for (const [id, m] of markers) {
    if (!toKeep.has(id) && map.hasLayer(m)) markerLayer.removeLayer(m);
  }
  highlightSelected();
}

function highlightSelected() {
  const next = state.selectedLoc
    ? markers.get(state.selectedLoc) || null
    : null;
  if (selectedMarker === next) {
    if (next && map.hasLayer(next)) next.bringToFront();
    return;
  }
  if (selectedMarker)
    selectedMarker.setStyle({ weight: 1.3, color: "#faf5e5" });
  selectedMarker = state.selectedLoc
    ? markers.get(state.selectedLoc) || null
    : null;
  if (selectedMarker && map.hasLayer(selectedMarker)) {
    selectedMarker.setStyle({ weight: 2, color: "#a04a36" });
    selectedMarker.bringToFront();
  }
}

/* ─────────── 地点详情侧栏 ─────────── */

function stars(n) {
  return "★".repeat(n);
}

function imp3Count(evs) {
  return evs.reduce((n, e) => n + (e.importance === 3 ? 1 : 0), 0);
}

function evCardHTML(ev, opts = {}) {
  const dim = opts.checkDim && !eventMatches(ev);
  const locLink = opts.showLoc
    ? `<button type="button" class="tl-loc-link" data-loc="${esc(ev.locationId)}">📍 ${esc(locById.get(ev.locationId)?.name || ev.locationId)}</button>`
    : "";
  return `
  <div class="ev-card imp${ev.importance} ${dim ? "dim" : ""}" data-ev="${esc(ev.id)}">
    <div class="ev-top">
      <span class="ev-year">${esc(ev.yearLabel || ev.year)}（${ev.year}）</span>
      <span class="ev-title">${esc(ev.title)}</span>
      <span class="ev-stars">${stars(ev.importance)}</span>
    </div>
    <div class="ev-chapters">${ev.chapters.map((c) => esc(c)).join("；")}${locLink}</div>
    <div class="ev-summary">${esc(ev.summary)}</div>
    ${ev.editorialNote ? `<details class="event-editorial"><summary>纪年与地点依据</summary><p>${esc(ev.editorialNote)}</p></details>` : ""}
    <button class="read-original-btn" data-read-event="${esc(ev.id)}">读原文 <span>↗</span></button>
    <div class="ev-figures">${(ev.figures || [])
      .map(
        (f) =>
          `<button type="button" class="fig-chip" data-fig="${esc(f)}">${esc(f)}</button>`,
      )
      .join("")}</div>
  </div>`;
}

let mapZooming = false,
  mapFocusRequest = 0,
  mapFocusFrame = null;
function mapFocusTarget(position, zoom) {
  if (!mqMobile.matches || !document.body.classList.contains("sb-open"))
    return position;
  const size = map.getSize();
  if (innerWidth >= 600 && innerHeight <= 500) {
    const width = Math.min(innerWidth * 0.48, 380);
    return map.unproject(map.project(position, zoom).add([width / 2, 0]), zoom);
  }
  const consoleHeight = $("#time-console").offsetHeight;
  const fraction = storyIndex !== null ? 0.52 : 0.62;
  const sheetHeight = Math.min(
    innerHeight * fraction,
    innerHeight - consoleHeight - 140,
  );
  const visibleHeight =
    innerHeight -
    consoleHeight -
    sheetHeight -
    $("#map").getBoundingClientRect().top;
  const y = Math.max(12, visibleHeight / 2);
  return map.unproject(
    map.project(position, zoom).add([0, size.y / 2 - y]),
    zoom,
  );
}
function focusMapLocation(loc, minimumZoom = null, context = "place") {
  const request = ++mapFocusRequest;
  const isCurrent = () =>
    context === "story"
      ? storyIndex !== null && STORY_ENTRIES[storyIndex].loc === loc.id
      : state.selectedLoc === loc.id;
  const focus = () => {
    if (request !== mapFocusRequest || !isCurrent()) return;
    const zoom =
      minimumZoom === null
        ? map.getZoom()
        : Math.max(map.getZoom(), minimumZoom);
    // panTo/setView already cancel motion; public stop() can queue a snap zoom.
    const center = mapFocusTarget(locLL(loc), zoom);
    if (zoom !== map.getZoom()) map.setView(center, zoom, { animate: false });
    else
      map.panTo(center, {
        animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
  };
  if (mapFocusFrame !== null) cancelAnimationFrame(mapFocusFrame);
  const attempt = () => {
    mapFocusFrame = null;
    if (request !== mapFocusRequest || !isCurrent()) return;
    if (mapZooming)
      map.once("zoomend", () => {
        mapFocusFrame = requestAnimationFrame(attempt);
      });
    else focus();
  };
  mapFocusFrame = requestAnimationFrame(attempt);
}

function selectLocation(locId, { pan = false, zoom = null } = {}) {
  const loc = locById.get(locId);
  if (!loc) return;
  if (state.playing) stopPlay();
  exitStory();
  state.selectedLoc = locId;
  updateAtlasJump();
  $("#mobile-story").hidden = true;
  switchTab("place");
  $("#place-empty").hidden = true;
  $("#place-detail").hidden = false;
  $("#place-name").textContent = loc.name;
  $("#place-modern").innerHTML =
    `今地 · ${esc(loc.modern || "不详")}` +
    ((loc.alias || []).length
      ? `<span class="alias-chip">又名 ${loc.alias.map(esc).join("、")}</span>`
      : "");
  $("#place-note").textContent = loc.note || "";
  const evs = (byLoc.get(locId) || []).slice().sort((a, b) => a.year - b.year);
  const vis = evs.filter(eventMatches).length;
  $("#place-meta").innerHTML =
    `<span class="meta-chip chip-type">${TYPE_NAMES[loc.type] || loc.type}</span>` +
    `<span class="meta-chip chip-count">大事 ${evs.length} 件 · 当前筛选内 ${vis} 件</span>`;
  $("#place-events").innerHTML = evs
    .map((e) => evCardHTML(e, { checkDim: true }))
    .join("");
  refreshMarkers();
  refreshCityLabels();
  window.AtlasSideStories?.refreshPlace();
  document.querySelector("#tab-place").scrollTop = 0;
  if (mqMobile.matches) sheetOpen(true); // 手机上点标记 → 抽屉弹出
  if (pan) focusMapLocation(loc, zoom);
  syncHash();
}

const atlasSource=AtlasAddress.paper(new URLSearchParams(AtlasNavigation.initialHash.slice(1)));
function updateAtlasJump(){
  const source=atlasSource?.(state.year,state.selectedLoc);
  const link=$("#atlas-jump");
  link.href=source?.href||'atlas.html#world='+state.year+(state.selectedLoc?'&at='+state.selectedLoc:'');
  link.textContent=source?'← '+source.label:'山河地图 ↗';
  link.title=source?'回到山河地图 · '+source.label:'山河地图 · 看当年天下大势';
}
function closePlace() {
  state.selectedLoc = null;
  updateAtlasJump();
  $("#place-detail").hidden = true;
  $("#place-empty").hidden = false;
  refreshMarkers();
  refreshCityLabels();
  window.AtlasSideStories?.refreshPlace();
  $("#mobile-story").hidden = storyIndex !== null;
  if (mqMobile.matches) sheetOpen(false);
  syncHash();
}

/* ─────────── 大事年表 ─────────── */

function renderTimeline() {
  const list = $("#timeline-list");
  const evs = DATA.events.filter(eventMatches);
  if (!evs.length) {
    list.innerHTML = `<div class="empty-hint"><div class="empty-art">卷</div><p>当前範圍內無大事<br>试着调整年份或阶段</p></div>`;
    return;
  }
  const byYear = new Map();
  for (const ev of evs) {
    if (!byYear.has(ev.year)) byYear.set(ev.year, []);
    byYear.get(ev.year).push(ev);
  }
  const html = [...byYear.keys()]
    .sort((a, b) => a - b)
    .map((y) => {
      const yl = byYear.get(y)[0].yearLabel || "";
      return (
        `<div class="tl-year-head"><span class="tl-y">${y}</span><span class="tl-yl">${esc(yl)}</span></div>` +
        byYear
          .get(y)
          .map((e) => evCardHTML(e, { showLoc: true }))
          .join("")
      );
    })
    .join("");
  list.innerHTML = html;
}

/* ─────────── 人物列传 ─────────── */

function renderFigList(q) {
  const wrap = $("#fig-list");
  q = (q || "").trim();
  let rows = FIGS_RANKED;
  if (figFaction) rows = rows.filter(([f]) => PROF[f]?.f === figFaction);
  if (q) rows = rows.filter(([f]) => getSearchIndex().matchesFigure(f, q));
  if (!rows.length) {
    wrap.innerHTML = `<div class="empty-hint"><div class="empty-art">將</div><p>未找到此人物<br>试试：曹操 / 孔明 / 赵云</p></div>`;
    return;
  }
  wrap.innerHTML = rows
    .map(([f, evs]) => {
      const p = PROF[f];
      const fac = p && FACTIONS[p.f];
      return `<button type="button" class="fig-item" data-fig="${esc(f)}">
       <span class="fi-name">${highlight(f, q)}</span>
       ${fac ? `<span class="fi-faction" style="--fc:${fac.c}">${fac.n}</span>` : ""}
       ${evs.some((e) => e.importance === 3) ? `<span class="fi-star">★${imp3Count(evs)}名场面</span>` : ""}
       <span class="fi-count">${evs.length}事</span>
     </button>`;
    })
    .join("");
}

function buildFactionBar() {
  const counts = {};
  for (const [f] of FIGS_RANKED) {
    const k = PROF[f]?.f;
    if (k) counts[k] = (counts[k] || 0) + 1;
  }
  $("#fig-factions").innerHTML =
    `<button class="ff-chip ${!figFaction ? "active" : ""}" data-ff="">全部</button>` +
    Object.entries(FACTIONS)
      .filter(([k]) => counts[k])
      .map(
        ([k, v]) =>
          `<button class="ff-chip ${figFaction === k ? "active" : ""}" data-ff="${k}" style="--fc:${v.c}">${v.n} ${counts[k]}</button>`,
      )
      .join("");
}

function renderFigDetail(name, evs) {
  const p = PROF[name];
  const fac = p && FACTIONS[p.f];
  $("#fig-name").innerHTML =
    esc(name) +
    (fac ? `<span class="ff-badge" style="--fc:${fac.c}">${fac.n}</span>` : "");
  $("#fig-roles").innerHTML = [p?.r, figYears(p)]
    .filter(Boolean)
    .map((x) => `<span class="meta-chip">${esc(x)}</span>`)
    .join("");
  $("#fig-bio").innerHTML = p?.bio ? `<p>${esc(p.bio)}</p>` : "";
  const y0 = evs[0].year,
    y1 = evs[evs.length - 1].year;
  const starN = imp3Count(evs);
  $("#fig-meta").innerHTML =
    `<span class="meta-chip chip-count">大事 ${evs.length} 件</span>` +
    (starN
      ? `<span class="meta-chip chip-type">名场面 ${starN} 件</span>`
      : "") +
    `<span class="meta-chip">${y0} — ${y1} 年</span>`;
  let html = "",
    lastEra = null;
  for (const e of evs) {
    const era = eraOfYear(e.year);
    if (era.id !== lastEra) {
      lastEra = era.id;
      html += `<div class="fig-era-head">${era.name} · ${era.from}—${era.to}</div>`;
    }
    html += evCardHTML(e, { showLoc: true, checkDim: true });
  }
  $("#fig-events").innerHTML = html;
}

function openFigure(name) {
  const evs = figEvents.get(name);
  if (!evs || !evs.length) return;
  exitStory();
  state.fig = name;
  $("#fig-browse").hidden = true;
  $("#fig-detail").hidden = false;
  renderFigDetail(name, evs);
  if (state.tab !== "figure") switchTab("figure");
  document.querySelector("#tab-figure").scrollTop = 0;
  if (mqMobile.matches) sheetOpen(true);
  syncHash();
}

function closeFigure() {
  state.fig = null;
  $("#fig-detail").hidden = true;
  $("#fig-browse").hidden = false;
  renderFigList($("#fig-filter").value);
  syncHash();
}

/* ─────────── 回目目录 ─────────── */

function currentChapterEvents(ch) {
  const ids = new Set(readingEvents().map((e) => e.id));
  return chapterScope === "all"
    ? ch.events
    : ch.events.filter((e) => ids.has(e.id));
}
function renderChapScope() {
  $("#chap-time").textContent = readingTimeLabel();
  document
    .querySelectorAll("[data-chapter-scope]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.chapterScope === chapterScope),
      ),
    );
}
function renderChapList() {
  renderChapScope();
  const list = CHAPTERS.filter((ch) => currentChapterEvents(ch).length);
  $("#chap-list").innerHTML =
    `<div class="chap-note">${chapterScope === "all" ? "全书目录" : "当前时间对应"} · ${list.length} 回，点击回目查看大事与原文</div>` +
    (list.length
      ? list
          .map((ch) => {
            const evs = currentChapterEvents(ch),
              years = evs.map((e) => e.year);
            const from = Math.min(...years),
              to = Math.max(...years);
            return `<div class="fig-item" data-chap="${ch.num}">
        <span class="fi-name">${esc(ch.title)}<small class="chapter-years">${from === to ? from : `${from}—${to}`} 年</small></span>
        <span class="fi-count">${evs.length}事</span><button class="chapter-read-btn" data-read-chapter="${ch.num}">原文 ↗</button></div>`;
          })
          .join("")
      : '<p class="chap-note">当前时间与筛选下暂无对应回目，可切换全书目录。</p>');
}

function openChapter(num) {
  const ch = chapByNum.get(num);
  if (!ch) return;
  curChap = num;
  $("#chap-list").hidden = true;
  $("#chap-detail").hidden = false;
  $("#chap-name").textContent = ch.title;
  $("#chapter-read-original").dataset.readChapter = String(num);
  renderChapScope();
  const evs = currentChapterEvents(ch)
    .slice()
    .sort((a, b) => a.year - b.year);
  const starN = imp3Count(evs);
  const locs = new Set(evs.map((e) => e.locationId));
  $("#chap-meta").innerHTML =
    `<span class="meta-chip chip-count">大事 ${evs.length} 件</span>` +
    (starN
      ? `<span class="meta-chip chip-type">名场面 ${starN} 件</span>`
      : "") +
    `<span class="meta-chip">${locs.size} 处地点</span>`;
  $("#chap-events").innerHTML = evs
    .map((e) => evCardHTML(e, { showLoc: true, checkDim: true }))
    .join("");
  document.querySelector("#tab-chapters").scrollTop = 0;
}

function closeChapter() {
  curChap = null;
  $("#chap-detail").hidden = true;
  $("#chap-list").hidden = false;
  renderChapList();
}

/* ─────────── 阶段标签 / 密度条 / 状态条 ─────────── */

function buildEraBar() {
  $("#era-bar").innerHTML = ERAS.map(
    (e) =>
      `<button class="era-btn" data-era="${e.id}">${e.name}<small>${e.from}-${e.to}</small></button>`,
  ).join("");
  $("#era-bar").addEventListener("click", (evt) => {
    const btn = evt.target.closest(".era-btn");
    if (!btn) return;
    toggleEra(btn.dataset.era);
  });
}

function toggleEra(eraId) {
  stopPlay();
  if (state.activeEra === eraId) {
    state.activeEra = null;
    state.mode = "upto";
  } else {
    state.activeEra = eraId;
    const e = ERAS.find((x) => x.id === eraId);
    state.mode = "era";
    state.year = Math.max(YEAR_MIN, Math.min(YEAR_MAX, e.from));
    $("#year-slider").value = state.year;
  }
  document.querySelector(`input[name="tmode"][value="${state.mode}"]`).checked =
    true;
  showEraOverview();
  updateAll();
}

function currentEra() {
  return ERAS.find((e) => e.id === state.activeEra) || eraOfYear(state.year);
}

function refreshEraGuide() {
  const era = currentEra(),
    guide = ERA_GUIDES[era.id];
  $("#btn-home").innerHTML = `${era.short}纪事 <span>↗</span>`;
  $("#btn-home").setAttribute("aria-label", `返回${era.name}阶段导读`);
  $("#mobile-story small").textContent =
    `公元 ${era.from}—${era.to} 年 · ${era.name}`;
  $("#mobile-story b").textContent =
    era.id === "chibi" && state.year === 208
      ? "一江烽火，走进赤壁"
      : `走进${era.name}`;
  const home = $("#place-empty");
  const guideKey = [
    era.id,
    state.year,
    state.mode,
    [...state.imps].join(","),
  ].join(":");
  if (home.dataset.time === guideKey) return;
  home.dataset.era = era.id;
  home.dataset.time = guideKey;
  $("#era-eyebrow").textContent =
    `${readingTimeLabel()} · 游标 ${state.year} 年`;
  $("#era-title").innerHTML = `${guide.title[0]}<span>${guide.title[1]}</span>`;
  $("#era-lede").textContent = guide.lede;
  $("#btn-story").innerHTML =
    `${era.id === "chibi" && state.year === 208 ? "走进赤壁之战" : "浏览本阶段大事"} <span>→</span>`;
  const events = DATA.events
    .filter((e) => e.year >= era.from && e.year <= era.to && eventMatches(e))
    .sort(
      (a, b) =>
        Math.abs(a.year - state.year) - Math.abs(b.year - state.year) ||
        b.importance - a.importance ||
        a.year - b.year,
    )
    .slice(0, 3)
    .sort((a, b) => a.year - b.year);
  $("#era-events").innerHTML =
    events
      .map(
        (e, i) =>
          `<button class="chapter-teaser" data-read-event="${esc(e.id)}"><span class="teaser-no">0${i + 1}</span><span><b>${esc(e.title)}</b><small>${e.year} 年 · ${esc(locById.get(e.locationId)?.name || "")} · 读原文</small></span><span>↗</span></button>`,
      )
      .join("") ||
    '<p class="chap-note">当前时间与筛选下暂无大事，可调整时间或重要程度。</p>';
}

function showEraOverview() {
  exitStory();
  state.selectedLoc = null;
  state.fig = null;
  $("#place-detail").hidden = true;
  $("#place-empty").hidden = false;
  $("#mobile-story").hidden = false;
  switchTab("place");
  highlightSelected();
  $("#tab-place").scrollTop = 0;
  if (mqMobile.matches) sheetOpen(true);
}

function openEraGuide() {
  if (currentEra().id === "chibi" && state.year === 208) startStory(0);
  else {
    showEraOverview();
    updateAll();
  }
}

function buildDensity() {
  const bar = $("#density-bar");
  const cells = [];
  for (let y = YEAR_MIN; y <= YEAR_MAX; y++)
    cells.push(`<div class="density-cell" data-y="${y}"></div>`);
  bar.innerHTML = cells.join("");
  // 高度按事件数
  const counts = new Map();
  for (const ev of DATA.events)
    counts.set(ev.year, (counts.get(ev.year) || 0) + 1);
  const max = Math.max(...counts.values());
  for (const cell of bar.children) {
    const y = +cell.dataset.y;
    const h = Math.round(((counts.get(y) || 0) / max) * 10);
    if (h > 0) cell.style.height = h + "px";
  }
}

function refreshDensity() {
  const [a, b] = visibleRange();
  for (const cell of $("#density-bar").children) {
    const y = +cell.dataset.y;
    cell.classList.toggle("in-range", y >= a && y <= b);
  }
}

function refreshFilterStatus() {
  const el = $("#filter-status");
  const [a, b] = visibleRange();
  const total = DATA.events.length;
  const vis = DATA.events.filter(eventMatches).length;
  let desc;
  switch (state.mode) {
    case "upto":
      desc = `184 — <b>${state.year}</b> 年间大势`;
      break;
    case "window":
      desc = `<b>${state.year - 5} — ${state.year + 5}</b> 前后大事`;
      break;
    case "era": {
      const e =
        ERAS.find((x) => x.id === state.activeEra) || eraOfYear(state.year);
      desc = `<b>${e.name}</b>（${e.from}—${e.to}）`;
      break;
    }
    default:
      desc = "全时段大事";
  }
  el.innerHTML =
    `${desc} · 显示 <b>${vis}</b> / ${total} 件事` +
    (state.activeEra
      ? ` <span class="fs-clear" id="fs-clear">取消阶段</span>`
      : "");
  el.hidden = false;
  const clear = $("#fs-clear");
  if (clear) clear.addEventListener("click", () => toggleEra(state.activeEra));
}

function refreshEraButtons() {
  document
    .querySelectorAll(".era-btn")
    .forEach((b) =>
      b.classList.toggle(
        "active",
        b.dataset.era === (state.activeEra || eraOfYear(state.year).id),
      ),
    );
}

function refreshConsole() {
  $("#year-now").textContent = state.year;
  const e = currentEra();
  $("#era-now").textContent = e.name;
}

/* ─────────── 总刷新 ─────────── */

let timeUpdateFrame = null;
function scheduleTimeUpdate() {
  if (timeUpdateFrame !== null) return;
  timeUpdateFrame = requestAnimationFrame(() => {
    timeUpdateFrame = null;
    updateAll();
  });
}
function updateAll() {
  map.closePopup();
  if (timeUpdateFrame !== null) {
    cancelAnimationFrame(timeUpdateFrame);
    timeUpdateFrame = null;
  }
  if (state.mode === "era") state.activeEra = eraOfYear(state.year).id;
  const timeKey = [
    state.year,
    state.mode,
    state.activeEra,
    [...state.imps].join(","),
  ].join(":");
  if (chapterTimeKey !== timeKey) {
    chapterTimeKey = timeKey;
    chapterScope = "node";
    curChap = null;
    $("#chap-detail").hidden = true;
    $("#chap-list").hidden = false;
  }
  updateAtlasJump();
  $("#compare-jump").href='atlas.html#world='+state.year+'&vs='+(state.year===208?219:208);
  $("#place-empty").dataset.era=eraOfYear(state.year).id;
  refreshEraGuide();
  if (state.tab === "chapters") renderChapList();
  refreshMarkers();
  refreshTerritory();
  refreshDensity();
  refreshFilterStatus();
  refreshEraButtons();
  refreshConsole();
  refreshCityLabels();
  refreshFactionKey();
  $("#mobile-story").hidden = storyIndex !== null || !!state.selectedLoc;
  if (state.tab === "timeline") renderTimeline();
  if (state.selectedLoc) {
    // 就地刷新详情列表的 dim 状态与计数
    const loc = locById.get(state.selectedLoc);
    if (loc) {
      const evs = (byLoc.get(loc.id) || [])
        .slice()
        .sort((a, b) => a.year - b.year);
      const vis = evs.filter(eventMatches).length;
      $("#place-events").innerHTML = evs
        .map((e2) => evCardHTML(e2, { checkDim: true }))
        .join("");
      $("#place-meta").innerHTML =
        `<span class="meta-chip chip-type">${TYPE_NAMES[loc.type] || loc.type}</span>` +
        `<span class="meta-chip chip-count">大事 ${evs.length} 件 · 当前筛选内 ${vis} 件</span>`;
    }
  }
  if (state.tab === "figure" && state.fig) {
    const fe = figEvents.get(state.fig);
    if (fe) renderFigDetail(state.fig, fe); // 人物简传的就地 dim 刷新
  }
  window.AtlasSideStories?.refreshMap();
  if (!state.playing) syncHash();
}

/* ─────────── 搜索 ─────────── */

function highlight(text, q) {
  const t = esc(text);
  if (!q) return t;
  const i = AtlasScript.simplified(text).toLowerCase().indexOf(AtlasScript.simplified(q).toLowerCase());
  if (i < 0) return t;
  return (
    esc(text.slice(0, i)) +
    "<mark>" +
    esc(text.slice(i, i + q.length)) +
    "</mark>" +
    esc(text.slice(i + q.length))
  );
}

let searchRequest = 0, searchIndex = null;
function getSearchIndex() {
  return searchIndex || (searchIndex = AtlasSearch.create(DATA, AtlasScript.simplified));
}
async function runSearch(q) {
  const request = ++searchRequest;
  const box = $("#search-results");
  q = q.trim();
  if (!q) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  box.hidden = false;
  box.innerHTML = '<p class="sr-feedback" role="status">正在查找…</p>';
  try { await AtlasScript.ready(); } catch {}
  if (request !== searchRequest) return;
  searchIndex = null;
  const { locations: locHits, figures: figHits, events: evHits } = getSearchIndex().find(q);

  let html = "";
  if (locHits.length) {
    html +=
      `<div class="sr-group">地点</div>` +
      locHits
        .map(
          (l) =>
            `<button type="button" class="sr-item" data-kind="loc" data-id="${esc(l.id)}">
         <div class="sr-title">${highlight(l.name, q)}</div>
         <div class="sr-sub">${esc(l.modern || "")}` +
            ((l.alias || []).length
              ? ` · 又名 ${esc(l.alias.join("、"))}`
              : "") +
            ` · ${(byLoc.get(l.id) || []).length} 件大事</div>
       </button>`,
        )
        .join("");
  }
  if (figHits.length) {
    html +=
      `<div class="sr-group">人物</div>` +
      figHits
        .map(
          ([f, n]) =>
            `<button type="button" class="sr-item" data-kind="fig" data-id="${esc(f)}">
         <div class="sr-title">${highlight(f, q)}</div>
         <div class="sr-sub">涉及 ${n.length} 件大事</div>
       </button>`,
        )
        .join("");
  }
  if (evHits.length) {
    html +=
      `<div class="sr-group">事件</div>` +
      evHits
        .map(
          (e) =>
            `<button type="button" class="sr-item" data-kind="ev" data-id="${esc(e.id)}">
         <div class="sr-title">${highlight(e.title, q)}</div>
         <div class="sr-sub">${e.yearLabel} · ${esc((locById.get(e.locationId) || {}).name || "")}</div>
       </button>`,
        )
        .join("");
  }
  const hits = StarIndex.get(AtlasScript.simplified).find(q, 3);
  if (hits.length) {
    const stars = '<div class="sr-group">英雄如星</div>' + hits.map(h =>
      `<button type="button" class="sr-item" data-kind="star" data-id="${esc(h.id)}"><div class="sr-title">${esc(h.title)}</div><div class="sr-sub">${esc(h.detail)}</div></button>`).join("");
    html = hits[0].score === 0 ? stars + html : html + stars;
  }
  if (!html)
    html = `<p class="sr-feedback" role="status">没有找到“${esc(q)}”。试试人物姓名、字或地名，如：孔明、赤壁、长坂。</p>`;
  box.innerHTML = html;
  box.hidden = false;
}

function dismissSearch() {
  clearTimeout(searchTimer);
  ++searchRequest;
  $("#search-results").hidden = true;
}
function searchClick(kind, id) {
  if (kind === "star") {
    const hit = StarIndex.get(AtlasScript.simplified).byId.get(id);
    if (hit) location.href = "atlas.html#" + hit.route + "&via=paper";
    return;
  }
  dismissSearch();
  window.AtlasExperience?.leaveHome();
  stopPlay();
  exitStory();
  $("#search-results").hidden = true;
  if (kind === "loc") {
    // 搜索地点时切到全时段，避免被时间筛选挡住
    state.mode = "all";
    state.activeEra = null;
    document.querySelector('input[name="tmode"][value="all"]').checked = true;
    updateAll();
    selectLocation(id, { pan: true, zoom: 8 });
  } else if (kind === "ev") {
    const ev = DATA.events.find((e) => e.id === id);
    if (ev) {
      state.year = ev.year;
      state.mode = "window";
      state.activeEra = null;
      $("#year-slider").value = state.year;
      document.querySelector('input[name="tmode"][value="window"]').checked =
        true;
      updateAll();
      selectLocation(ev.locationId, { pan: true });
      requestAnimationFrame(() => {
        const card = document.querySelector(`[data-ev="${id}"]`);
        if (card) {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          card.style.boxShadow = "0 0 0 2px var(--gold)";
          setTimeout(() => (card.style.boxShadow = ""), 2200);
        }
      });
    }
  } else if (kind === "fig") {
    openFigure(id);
  }
}

/* ─────────── 播放推演 ─────────── */

let playTimer = null;

function togglePlay() {
  if (storyIndex !== null) exitStory({ home: true });
  if (state.playing) return stopPlay();
  state.playing = true;
  $("#btn-play").textContent = "⏸ 暂停";
  $("#btn-play").classList.add("playing");
  if (state.year >= YEAR_MAX) {
    state.year = YEAR_MIN;
    $("#year-slider").value = state.year;
  }
  if (state.mode === "all") {
    state.mode = "upto";
    document.querySelector('input[name="tmode"][value="upto"]').checked = true;
  }
  updateAll();
  playTimer = setInterval(() => {
    if (state.year >= YEAR_MAX) return stopPlay();
    state.year += 1;
    $("#year-slider").value = state.year;
    updateAll();
  }, 260);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.playing) stopPlay();
});
window.addEventListener("pagehide", () => {
  if (state.playing) stopPlay();
});

function stopPlay() {
  const wasPlaying = state.playing;
  state.playing = false;
  clearInterval(playTimer);
  playTimer = null;
  $("#btn-play").textContent = "▶ 推演";
  $("#btn-play").classList.remove("playing");
  if (wasPlaying) syncHash();
}

/* ─────────── 侧栏 tab ─────────── */

function switchTab(tab) {
  if (
    tab !== "place" &&
    typeof storyIndex !== "undefined" &&
    storyIndex !== null
  )
    exitStory();
  state.tab = tab;
  document
    .querySelectorAll("#sidebar-tabs .tab")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $("#tab-place").hidden = tab !== "place";
  $("#tab-timeline").hidden = tab !== "timeline";
  $("#tab-figure").hidden = tab !== "figure";
  $("#tab-chapters").hidden = tab !== "chapters";
  if (tab === "timeline") renderTimeline();
  if (tab === "chapters" && !curChap) renderChapList();
  if (tab === "figure") {
    if (state.fig && figEvents.has(state.fig)) {
      $("#fig-browse").hidden = true;
      $("#fig-detail").hidden = false;
      renderFigDetail(state.fig, figEvents.get(state.fig));
    } else {
      $("#fig-detail").hidden = true;
      $("#fig-browse").hidden = false;
      renderFigList($("#fig-filter").value);
    }
  }
  syncHash();
}

/* ─────────── 移动端底部抽屉 ─────────── */

const mqMobile = window.matchMedia("(max-width: 900px)");

function sheetOpen(v) {
  const open = !!v;
  document.body.classList.toggle("sb-open", open);
  const toggle = $("#sheet-toggle");
  toggle.textContent = open ? "▾" : "▴";
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "收起面板" : "展开面板");
  toggle.title = open ? "收起面板" : "展开面板";
}

/* 把控制台实际高度、页签条实际高度写入 CSS 变量，抽屉据此定位 */
function syncLayerHeights() {
  const root = document.documentElement.style;
  if (!mqMobile.matches) {
    root.removeProperty("--tc-h");
    root.removeProperty("--sb-strip-h");
    return;
  }
  const tc = document.getElementById("time-console");
  const strip = document.getElementById("sidebar-tabs");
  if (tc) root.setProperty("--tc-h", tc.offsetHeight + "px");
  if (strip) root.setProperty("--sb-strip-h", strip.offsetHeight + "px");
}

/* ─────────── URL hash 状态（刷新/分享可还原） ─────────── */

function syncHash() {
  if (window.AtlasExperience?.isHome()) return;
  try {
    const p = new URLSearchParams();
    if (state.mode !== "upto") p.set("m", state.mode);
    if (state.activeEra) p.set("e", state.activeEra);
    if (state.year !== 208) p.set("y", state.year);
    if (state.imps.size !== 3) p.set("i", [...state.imps].sort().join(""));
    if (state.tab !== "place") p.set("t", state.tab);
    if (state.selectedLoc) p.set("l", state.selectedLoc);
    if (state.fig) p.set("f", state.fig);
    if (state.basemap !== DEFAULT_BASEMAP) p.set("b", state.basemap);
    if (storyIndex !== null) p.set("s", String(storyIndex));
    const source=atlasSource?.(state.year,state.selectedLoc);
    if(source)p.set('fromMap',source.value);
    window.AtlasGuide?.writeHash(p);
    window.AtlasJourneyReturn?.writeHash(p);
    if (!terrVisible) p.set("v", "0");
    if (!labelsVisible) p.set("labels", "0");
    if (window.AtlasReader?.isOpen()) window.AtlasReader.writeHash(p);
    // A paper guide can finish rendering while the linked chapter is still
    // loading. Preserve the original address until the reader owns it.
    if (!p.has("r") && (!window.AtlasReader || window.AtlasReader.isOpen())
        && new URLSearchParams(location.hash.slice(1)).has("r")) return;
    const qs = p.toString();
    AtlasNavigation.write(qs ? "#" + qs : "#view=atlas");
  } catch (_) {
    /* file:// 下个别浏览器禁用 replaceState，忽略 */
  }
}

/* ─────────── 事件绑定 ─────────── */

$("#year-slider").addEventListener("input", (e) => {
  const year = +e.target.value;
  if (storyIndex !== null) exitStory();
  state.year = year;
  if (state.playing) stopPlay();
  scheduleTimeUpdate();
});
$("#year-slider").addEventListener("change", () => {
  if (timeUpdateFrame !== null) updateAll();
});

$("#atlas-loading").addEventListener("click", (e) => {
  if (e.target.closest("#atlas-retry")) loadAtlas();
});
$("#btn-play").addEventListener("click", togglePlay);

document.querySelectorAll('input[name="tmode"]').forEach((r) =>
  r.addEventListener("change", (e) => {
    state.mode = e.target.value;
    if (state.mode !== "era") state.activeEra = null;
    else state.activeEra = eraOfYear(state.year).id;
    updateAll();
  }),
);

for (const n of [1, 2, 3]) {
  $(`#imp-${n}`).addEventListener("change", (e) => {
    if (e.target.checked) state.imps.add(n);
    else state.imps.delete(n);
    updateAll();
  });
}

$("#btn-reset").addEventListener("click", () => {
  exitStory();
  stopPlay();
  state.year = YEAR_MAX;
  state.mode = "upto";
  state.activeEra = null;
  state.imps = new Set([1, 2, 3]);
  $("#year-slider").value = YEAR_MAX;
  document.querySelector('input[name="tmode"][value="upto"]').checked = true;
  for (const n of [1, 2, 3]) $(`#imp-${n}`).checked = true;
  closePlace();
  updateAll();
});

document.querySelectorAll("#sidebar-tabs .tab").forEach((b) =>
  b.addEventListener("click", () => {
    switchTab(b.dataset.tab);
    if (mqMobile.matches) sheetOpen(true); // 手机上点页签 = 展开抽屉
  }),
);

$("#sheet-toggle").addEventListener("click", () =>
  sheetOpen(!document.body.classList.contains("sb-open")),
);

let mapViewportWidth = innerWidth,
  mapViewportLayout = innerWidth >= 600 && innerHeight <= 500,
  mapViewportChanged = false,
  mapViewportFrame = null;
function settleMapViewportFocus() {
  if (
    !mapViewportChanged ||
    window.AtlasReader?.isOpen() ||
    document.querySelector("dialog[open]")
  )
    return;
  mapViewportChanged = false;
  if (state.selectedLoc && state.tab === "place") {
    focusMapLocation(locById.get(state.selectedLoc));
  } else if (window.AtlasGuide?.active()) {
    window.AtlasGuide.queueFocus();
  } else if (storyIndex !== null) {
    focusMapLocation(locById.get(STORY_ENTRIES[storyIndex].loc), null, "story");
  }
}
window.addEventListener("resize", () => {
  syncLayerHeights();
  const layout = innerWidth >= 600 && innerHeight <= 500;
  if (
    Math.abs(innerWidth - mapViewportWidth) <= 1 &&
    layout === mapViewportLayout
  )
    return;
  mapViewportWidth = innerWidth;
  mapViewportLayout = layout;
  mapViewportChanged = true;
  if (mapViewportFrame !== null) cancelAnimationFrame(mapViewportFrame);
  mapViewportFrame = requestAnimationFrame(() => {
    mapViewportFrame = null;
    settleMapViewportFocus();
  });
});
document.addEventListener("close", settleMapViewportFocus, true);
window.addEventListener("orientationchange", () =>
  setTimeout(syncLayerHeights, 150),
);
mqMobile.addEventListener?.("change", () => {
  if (!mqMobile.matches) sheetOpen(false);
  syncLayerHeights();
});

$("#place-close").addEventListener("click", closePlace);

/* 人物页签 */
$("#fig-filter").addEventListener("input", (e) => {
  if (!state.fig) renderFigList(e.target.value);
});
$("#fig-factions").addEventListener("click", (e) => {
  const chip = e.target.closest(".ff-chip");
  if (!chip) return;
  figFaction = chip.dataset.ff || null;
  buildFactionBar();
  renderFigList($("#fig-filter").value);
});
$("#fig-list").addEventListener("click", (e) => {
  const it = e.target.closest(".fig-item");
  if (it) openFigure(it.dataset.fig);
});
$("#fig-back").addEventListener("click", closeFigure);

/* 回目页签 */
$("#chap-list").addEventListener("click", (e) => {
  if (e.target.closest("[data-read-chapter]")) return;
  const it = e.target.closest(".fig-item[data-chap]");
  if (it) openChapter(+it.dataset.chap);
});
$("#chap-back").addEventListener("click", closeChapter);
$("#chap-scope").addEventListener("click", (e) => {
  const b = e.target.closest("[data-chapter-scope]");
  if (!b) return;
  chapterScope = b.dataset.chapterScope;
  closeChapter();
});

/* 搜索 */
let searchTimer = null;
$("#search-input").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  ++searchRequest;
  $("#search-results").hidden = true;
  searchTimer = setTimeout(() => runSearch(e.target.value), 140);
});
$("#search-results").addEventListener("click", (e) => {
  const item = e.target.closest(".sr-item[data-kind]");
  if (item) searchClick(item.dataset.kind, item.dataset.id);
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".searchbox")) dismissSearch();
});

/* 事件卡片上的人物 chip / 年表里的地点链接（事件委托） */
document.addEventListener("click", (e) => {
  const fig = e.target.closest(".fig-chip");
  if (fig) {
    openFigure(fig.dataset.fig);
    return;
  }
  const loc = e.target.closest(".tl-loc-link");
  if (loc) selectLocation(loc.dataset.loc, { pan: true });
});

/* 空格键播放/暂停（弹层 Esc 已在文件顶部提前绑定） */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    dismissSearch();
  }
  if (
    e.key === " " &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !$("#help-modal").classList.contains("show") &&
    !document.querySelector("dialog[open]") &&
    !window.AtlasReader?.isOpen() &&
    !window.AtlasExperience?.isHome() &&
    !document.activeElement.closest(
      'input,textarea,button,select,a,[contenteditable],[role="textbox"]',
    )
  ) {
    e.preventDefault();
    togglePlay();
  }
});

/* ─────────── 图册底图、分级古地名与赤壁纪事 ─────────── */
let atlasData = null,
  atlasRequest = null;
const atlasLayer = L.layerGroup();
const atlasLabelLayer = L.layerGroup().addTo(map);
const cityLabelMarkers = new Map();
const storyLayer = L.layerGroup().addTo(map);
let labelsVisible = true;
let storyIndex = null;
let storyMapMoving = false;
const MAJOR_CITIES = new Set([
  "luoyang",
  "changan",
  "xuchang",
  "chengdu",
  "jianye",
  "yexian",
  "yecheng",
  "xiangyang",
  "jiangling",
  "chibi",
  "hanzhong",
  "changbanpo",
  "guandu",
]);

for (const [name, z] of [
  ["atlas-land", 210],
  ["atlas-mountains", 215],
  ["atlas-rivers", 220],
  ["atlas-labels", 410],
  ["story", 480],
]) {
  map.createPane(name);
  map.getPane(name).style.zIndex = z;
  if (name !== "story") map.getPane(name).style.pointerEvents = "none";
}

function loadAtlas() {
  if (atlasRequest) return atlasRequest;
  const status = $("#atlas-loading");
  status.hidden = state.basemap !== "atlas";
  status.textContent = "山河展卷中…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  atlasRequest = fetch("data/atlas.json?v=45261debfb08", { signal: controller.signal })
    .then((r) => {
      if (!r.ok) throw new Error("atlas " + r.status);
      return r.json();
    })
    .then((data) => {
      if (
        !["land", "mountains", "lakes", "rivers"].every((k) =>
          Array.isArray(data[k]),
        )
      )
        throw new Error("底图数据不完整");
      atlasData = data;
      drawAtlas();
      refreshCityLabels();
      $("#atlas-loading").hidden = true;
      return data;
    })
    .catch((e) => {
      atlasRequest = null;
      status.hidden = state.basemap !== "atlas";
      status.innerHTML =
        '<span>山川底图暂未载入，地点与阅读仍可使用<br><button type="button" id="atlas-retry">重新载入底图</button></span>';
      console.warn("[图志] 地理底图加载失败", e.message);
    })
    .finally(() => clearTimeout(timeout));
  return atlasRequest;
}

function drawAtlas() {
  if (!atlasData) return;
  atlasLayer.clearLayers();
  const collection = (features) => ({ type: "FeatureCollection", features });
  L.geoJSON(collection(atlasData.land), {
    pane: "atlas-land",
    interactive: false,
    style: {
      color: "#b7bea4",
      weight: 0.7,
      fillColor: "#eee8d5",
      fillOpacity: 1,
    },
  }).addTo(atlasLayer);
  L.geoJSON(collection(atlasData.mountains), {
    pane: "atlas-mountains",
    interactive: false,
    style: { stroke: false, fillColor: "#a5ab87", fillOpacity: 0.04 },
  }).addTo(atlasLayer);
  Mountains.leaflet(atlasLayer, "atlas-mountains");
  L.geoJSON(collection(atlasData.lakes), {
    pane: "atlas-rivers",
    interactive: false,
    style: {
      color: "#a8bdb2",
      weight: 0.5,
      fillColor: "#7faead",
      fillOpacity: 0.9,
    },
  }).addTo(atlasLayer);
  L.geoJSON(collection(atlasData.rivers), {
    pane: "atlas-rivers",
    interactive: false,
    style: (f) => ({
      color: "#357a80",
      weight: f.properties.rank <= 3 ? 2 : 1.1,
      opacity: f.properties.rank <= 3 ? 0.8 : 0.5,
    }),
  }).addTo(atlasLayer);
  const labels = [
    ["秦 岭", 33.65, 106.8, ""],
    ["太 行", 37.3, 113.8, ""],
    ["大 巴 山", 32, 106.8, ""],
    ["武 陵", 28.3, 109.2, ""],
    ["南 岭", 25, 112.1, ""],
    ["长 江", 30.8, 116, "river"],
    ["黄 河", 35.8, 109.8, "river"],
    ["东 海", 29.5, 125.5, "sea"],
  ];
  for (const [name, lat, lng, type] of labels)
    L.marker([lat, lng], {
      geographicName: name,
      pane: "atlas-labels",
      interactive: false,
      icon: L.divIcon({
        className: "geographic-label " + type,
        html: esc(name),
        iconSize: [100, 20],
        iconAnchor: [40, 10],
      }),
    }).addTo(atlasLayer);
}

function avoidCityLabels(rects) {
  if(state.basemap!=="atlas")return;
  atlasLayer.eachLayer(layer=>{
    if(!layer.options.geographicName)return;
    const node=layer.getElement();
    if(!node)return;
    const p=map.latLngToContainerPoint(layer.getLatLng());
    node.style.visibility=rects.some(r=>r.x<p.x+54&&r.x+r.w>p.x-38&&r.y<p.y+14&&r.y+r.h>p.y-14)?"hidden":"";
  });
}

function refreshCityLabels() {
  if (!labelsVisible) {
    avoidCityLabels([]);
    atlasLabelLayer.clearLayers();
    return;
  }
  const keep = new Set();
  const occupied = [],
    zoom = map.getZoom(),
    size = map.getSize();
  const cities = DATA.locations
    .filter((l) => locVisibleEvents(l).length || l.id === state.selectedLoc)
    .sort(
      (a, b) =>
        (b.id === state.selectedLoc ? 1000 : 0) +
        (MAJOR_CITIES.has(b.id) ? 100 : 0) +
        (byLoc.get(b.id) || []).length -
        ((a.id === state.selectedLoc ? 1000 : 0) +
          (MAJOR_CITIES.has(a.id) ? 100 : 0) +
          (byLoc.get(a.id) || []).length),
    );
  let count = 0;
  for (const loc of cities) {
    const marker = markers.get(loc.id);
    if (!marker || !map.hasLayer(marker)) continue;
    const pt = map.latLngToContainerPoint(locLL(loc)),
      w = loc.name.length * 13 + 14;
    const miniature = Mountains.mini[loc.id];
    const painted = state.basemap==="atlas" && miniature!=null && !window.AtlasGuide?.active() &&
      (zoom>=6 || MAJOR_CITIES.has(loc.id) || loc.id===state.selectedLoc);
    const width = painted ? Math.max(w,54) : w;
    const rect = { x: pt.x-width/2, y: pt.y-(painted?71:29), w:width, h:painted?66:19 };
    if (
      pt.x < 25 ||
      pt.x > size.x - 25 ||
      pt.y < (painted?79:45) ||
      pt.y > size.y - (mqMobile.matches ? 65 : 35)
    )
      continue;
    if (
      occupied.some(
        (r) =>
          rect.x < r.x + r.w + 8 &&
          rect.x + rect.w + 8 > r.x &&
          rect.y < r.y + r.h + 5 &&
          rect.y + rect.h + 5 > r.y,
      )
    )
      continue;
    occupied.push(rect);
    keep.add(loc.id);
    let label = cityLabelMarkers.get(loc.id);
    if (!label) {
      label = L.marker(locLL(loc), {
        pane: "atlas-labels",
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: "city-label-anchor",
          html: "",
          iconSize: [0, 0],
        }),
      }).bindTooltip(esc(loc.name), {
        permanent: true,
        direction: "top",
        offset: [0, -9],
        className: "city-label " + (MAJOR_CITIES.has(loc.id) ? "major " : ""),
      });
      label._atlasLocation = loc.id;
      cityLabelMarkers.set(loc.id, label);
    }
    const position = L.latLng(locLL(loc));
    if (!label.getLatLng().equals(position)) label.setLatLng(position);
    if (label._painted!==painted) {
      label._painted=painted;
      label.setTooltipContent(painted?'<span class="city-art">'+esc(loc.name)+'<img alt="" src="'+Mountains.source(miniature)+'"></span>':esc(loc.name));
    }
    if (!atlasLabelLayer.hasLayer(label)) label.addTo(atlasLabelLayer);
    const tag=label.getTooltip()?.getElement()?.querySelector('.city-art');
    if(tag&&!tag.onclick)tag.onclick=(e)=>{L.DomEvent.stop(e);openMapLocation(loc)};
    label
      .getTooltip()
      ?.getElement()
      ?.classList.toggle("selected", loc.id === state.selectedLoc);
    if (++count >= (zoom < 6 ? 16 : zoom < 7 ? 25 : 45)) break;
  }
  avoidCityLabels(occupied);
  for (const label of atlasLabelLayer.getLayers()) {
    const id = label._atlasLocation;
    if (id && !keep.has(id)) atlasLabelLayer.removeLayer(label);
  }
}

function refreshFactionKey() {
  const snap = terrSnapshotFor(state.year),
    seen = new Set();
  if (terrVisible && snap)
    for (const r of snap.regions) {
      const f = typeof r === "string" ? terrRegionById?.get(r)?.f : r.f;
      if (f) seen.add(f);
    }
  $("#faction-key").innerHTML = [...seen]
    .map((f) => {
      const fac = TERR_FACTIONS[f] || FACTIONS.qun;
      return `<span class="faction-item"><i style="--fc:${fac.c}"></i>${esc(fac.n)}</span>`;
    })
    .join("");
}

const CHIBI_STORY = [
  {
    loc: "xiangyang",
    title: "荆州风起",
    tag: "曹军南下 · 荆州易主",
    body: "刘表病逝，刘琮继位后归降曹操。北方大军顺势南下，荆州局势骤变。屯驻樊城的刘备仓促撤离，长江一线的对峙由此展开。",
    match: "刘琮",
    figures: ["曹操", "刘备", "刘琮"],
  },
  {
    loc: "changbanpo",
    title: "长坂惊雷",
    tag: "当阳长坂 · 败军与归途",
    body: "曹军追至长坂，刘备军民失散。小说以赵云救主、张飞断桥写这场危局：一方兵锋正盛，一方退向江夏，寻求最后的转机。",
    match: "赵云",
    figures: ["赵云", "张飞", "刘备"],
  },
  {
    loc: "chaisang",
    title: "一盟定计",
    tag: "柴桑议事 · 孙刘结盟",
    body: "诸葛亮出使江东，鲁肃力主联合刘备。面对曹操的强大兵势，孙权终于决意抵抗，周瑜受命统军。两方命运，自此系于同一条江。",
    match: "舌战",
    figures: ["诸葛亮", "孙权", "鲁肃", "周瑜"],
  },
  {
    loc: "sanjiangkou",
    title: "江上设局",
    tag: "三江口 · 联军备战",
    body: "从群英会到草船借箭，再到黄盖苦肉计，《演义》将赤壁前的谋略铺陈在江面之上。真假消息与诈降之计交织，火攻的准备逐步成形。",
    match: "草船借箭",
    figures: ["周瑜", "诸葛亮", "黄盖"],
  },
  {
    loc: "chibi",
    title: "一炬赤壁",
    tag: "赤壁 · 一江烽火",
    body: "黄盖率火船突入曹军水寨，烈焰顺风蔓延。曹军大败，联军乘势追击。赤壁之战遏止了曹操迅速统一南方的进程，也为此后的三分格局留下空间。",
    match: "火烧赤壁",
    figures: ["黄盖", "周瑜", "曹操"],
  },
  {
    loc: "huarong",
    title: "烽烟之后",
    tag: "华容道 · 演义的余韵",
    body: "小说让败走的曹操在华容道与关羽相遇，以一场“义释”收束高潮。战争并未就此结束，荆州的争夺仍将延续；天下三分，也将在多年间逐渐成形。",
    match: "义释",
    figures: ["关羽", "曹操"],
  },
];

// The six existing Chibi overviews retain their indices and links. New eras append entries.
const STORY_ENTRIES = [
  {
    loc: "xinye",
    title: "荆州风起",
    year: 208,
    chapter: 40,
    tag: "荆州易主 · 火烧新野",
    body: "博望之后，曹操决定亲自南征。刘表病逝带来继位之争，一封降书使刘备猝知荆州已变；退往樊城前，孔明又在新野布下一场火与水的伏击。",
  },
  {
    loc: "fancheng",
    title: "长坂惊雷",
    year: 208,
    chapter: 41,
    tag: "携民渡江 · 子龙救主",
    body: "新野不能再守，刘备退樊城、过襄阳，却始终不愿抛下百姓。曹操占荆襄后轻骑急追，缓慢南行的队伍终于在当阳被冲散，赵云折返寻找家眷。",
  },
  {
    loc: "chaisang",
    title: "一盟定计",
    tag: "柴桑议事 · 孙刘结盟",
    body: "诸葛亮出使江东，鲁肃力主联合刘备。面对曹操的强大兵势，孙权终于决意抵抗，周瑜受命统军。两方命运，自此系于同一条江。",
    match: "舌战",
    figures: ["诸葛亮", "孙权", "鲁肃", "周瑜"],
  },
  {
    loc: "sanjiangkou",
    title: "江上设局",
    tag: "三江口 · 联军备战",
    body: "从群英会到草船借箭，再到黄盖苦肉计，《演义》将赤壁前的谋略铺陈在江面之上。真假消息与诈降之计交织，火攻的准备逐步成形。",
    match: "草船借箭",
    figures: ["周瑜", "诸葛亮", "黄盖"],
  },
  {
    loc: "chibi",
    title: "一炬赤壁",
    tag: "赤壁 · 一江烽火",
    body: "黄盖率火船突入曹军水寨，烈焰顺风蔓延。曹军大败，联军乘势追击。赤壁之战遏止了曹操迅速统一南方的进程，也为此后的三分格局留下空间。",
    match: "火烧赤壁",
    figures: ["黄盖", "周瑜", "曹操"],
  },
  {
    loc: "huarong",
    title: "烽烟之后",
    tag: "华容道 · 演义的余韵",
    body: "小说让败走的曹操在华容道与关羽相遇，以一场“义释”收束高潮。战争并未就此结束，荆州的争夺仍将延续；天下三分，也将在多年间逐渐成形。",
    match: "义释",
    figures: ["关羽", "曹操"],
  },
  {
    loc: "zhuojun",
    title: "黄巾与桃园",
    year: 184,
    tag: "黄巾起事 · 桃园结义",
    body: "黄巾兴起，刘备、关羽和张飞在涿郡一带相遇，并为平乱结义出征。",
  },
  {
    loc: "qingzhou",
    title: "驰援青州",
    year: 184,
    tag: "青州解围 · 广宗寻师",
    body: "刘备三人从青州到广宗，经历战事和离别。",
  },
  {
    loc: "anxi",
    title: "安喜风波",
    year: 184,
    chapter: 2,
    tag: "再战黄巾 · 安喜任官",
    body: "三人继续从军，刘备赴安喜任职，后因督邮而离任。",
  },
  {
    loc: "luoyang",
    title: "洛阳暗潮",
    year: 189,
    chapter: 2,
    tag: "朝廷风云 · 召外兵",
    body: "刘备离开安喜，小说转向洛阳的朝廷与继承之争。",
  },
  {
    loc: "luoyang",
    title: "外兵入京",
    year: 189,
    chapter: 3,
    tag: "西凉起兵 · 洛阳生变",
    body: "何进召外兵，董卓进京，洛阳宫廷接连生变。",
  },
  {
    loc: "luoyang",
    title: "温明园争议",
    year: 189,
    chapter: 3,
    tag: "温明园议事 · 赤兔易主",
    body: "董卓在洛阳掌握军权，准备向百官提出废立皇帝。",
  },
  {
    loc: "luoyang",
    title: "废立之后",
    year: 190,
    chapter: 4,
    tag: "少帝被废 · 洛阳风波",
    body: "袁绍与董卓当面争执，朝廷的去留与生死随之改变。",
  },
  {
    loc: "luoyang",
    title: "献刀与逃亡",
    year: 190,
    chapter: 4,
    tag: "王允设宴 · 中牟相遇",
    body: "王允收到袁绍密信后，借宴会召集旧臣；曹操提出刺杀董卓。",
  },
  {
    loc: "chenliu",
    title: "会盟与汜水关",
    year: 190,
    chapter: 5,
    tag: "陈留起兵 · 汜水关前",
    body: "曹操离开成皋后，诸路人马响应讨董；刘备三兄弟也加入其中。",
  },
  {
    loc: "hulao",
    title: "虎牢关会战",
    year: 190,
    chapter: 5,
    tag: "诸侯分兵 · 三英战吕布",
    body: "华雄败后，诸侯内部仍有争执；董卓调兵守关，战事转向虎牢。",
  },
  {
    loc: "luoyang",
    title: "洛阳西迁",
    year: 190,
    chapter: 6,
    tag: "虎牢关后 · 洛阳西迁",
    body: "虎牢关前的战事尚未结束，董卓决定迁都；一座都城和城中的百姓被卷入动荡。",
  },
  {
    loc: "xingyang",
    title: "荥阳追击与洛阳玉玺",
    year: 190,
    chapter: 6,
    tag: "荥阳遇伏 · 洛阳得玺",
    body: "曹操独自西追董卓，孙坚留在洛阳收拾残局。两条线索将带出联盟的下一场分歧。",
  },
  {
    loc: "luoyang",
    title: "玉玺之争与联盟离散",
    year: 190,
    chapter: 6,
    tag: "洛阳争玺 · 诸侯离散",
    body: "孙坚在洛阳得到玉玺，各路诸侯的分歧也越来越难掩盖。",
  },
  {
    loc: "jizhou",
    title: "孙坚脱困与冀州易主",
    year: 191,
    chapter: 7,
    tag: "孙坚归去 · 冀州易主",
    body: "孙坚摆脱围困后，北方的袁绍与公孙瓒又把目光转向冀州。",
  },
  {
    loc: "jieqiao",
    title: "磐河交锋与赵云初现",
    year: 191,
    chapter: 7,
    tag: "冀州争地 · 赵云初现",
    body: "袁绍取得冀州后，公孙瓒前来争地；一位年轻将领在战场上救下了公孙瓒。",
  },
  {
    loc: "jieqiao",
    title: "界桥离合与江东备战",
    year: 191,
    chapter: 7,
    tag: "界桥会面 · 江东备战",
    body: "界桥战事仍未结束；北方诸侯暂时讲和时，孙坚与刘表之间的旧怨又被挑起。",
  },
  {
    loc: "jiangdong",
    title: "孙坚出兵与襄阳战事",
    year: 191,
    chapter: 7,
    tag: "江东出兵 · 樊城交战",
    body: "孙坚决定攻打刘表；家人劝阻未果，江东军渡江后向樊城进发。",
  },
  {
    loc: "xiangyang",
    title: "襄阳围城与岘山遇伏",
    year: 191,
    chapter: 7,
    tag: "襄阳围城 · 岘山遇伏",
    body: "孙坚进兵襄阳，连番取胜后急于攻城；城中谋士却为追兵设下埋伏。",
  },
  {
    loc: "xiangyang",
    title: "议和归江东与王允忧国",
    year: 192,
    chapter: 8,
    tag: "襄阳议和 · 长安暗忧",
    body: "孙策与刘表议和后回到江东；与此同时，长安朝廷在董卓的威势下愈发压抑。",
  },
  {
    loc: "changan",
    title: "王允与貂蝉的连环计",
    year: 192,
    chapter: 8,
    tag: "王府商议 · 两次宴请",
    body: "王允担心董卓专权，与貂蝉商量离间董卓和吕布；计谋从两次宴请开始。",
  },
  {
    loc: "changan",
    title: "凤仪亭前，父子生隙",
    year: 192,
    chapter: 8,
    tag: "王允解释 · 凤仪亭",
    body: "吕布追问貂蝉被送入相府之事，王允借机解释；董卓与吕布之间的猜忌也渐渐加深。",
  },
  {
    loc: "changan",
    title: "李儒劝解与王允说吕布",
    year: 192,
    chapter: 9,
    tag: "相府争执 · 王允说吕布",
    body: "凤仪亭事后，李儒试图缓和董卓与吕布的矛盾；王允则利用裂痕继续谋划。",
  },
  {
    loc: "changan",
    title: "密诏召董卓",
    year: 192,
    chapter: 9,
    tag: "密议召见 · 长安事变",
    body: "王允说动吕布后，与朝臣商议如何引董卓入朝。一次被称作受禅的召见，实际上暗藏伏兵。",
  },
  {
    loc: "changan",
    title: "蔡邕之死与长安再乱",
    year: 192,
    chapter: 9,
    tag: "蔡邕获罪 · 西凉兵来",
    body: "董卓被杀后，长安并没有安定：蔡邕因哭董卓获罪，董卓旧部又因求赦受拒而起兵。",
  },
  {
    loc: "changan",
    title: "献帝受制与马超出阵",
    year: 193,
    chapter: 10,
    tag: "献帝受制 · 马超出阵",
    body: "长安落入李傕、郭汜手中，献帝被迫授官；马腾、韩遂起兵，年轻的马超也在此时登场。",
  },
  {
    loc: "qingzhou",
    title: "青州兵起，徐州生变",
    year: 193,
    chapter: 10,
    tag: "收编青州 · 徐州之危",
    body: "曹操在关东收编军队、招揽人才，势力渐长；父亲归来途中的惨案，却将徐州百姓卷入战火。",
  },
  {
    loc: "xuzhou",
    title: "北海围城与太史慈求援",
    year: 193,
    chapter: 11,
    tag: "糜竺求救 · 太史慈突围",
    body: "徐州向孔融求救时，北海自己也遭围困；太史慈为报母亲所受恩惠，冒险突围去请刘备。",
  },
  {
    loc: "beihai",
    title: "刘备救徐州与暂驻小沛",
    year: 194,
    chapter: 11,
    tag: "借兵救徐 · 暂驻小沛",
    body: "北海解围后，孔融请刘备继续救徐州；刘备借兵而来，既要劝曹操退军，也要面对陶谦让州。",
  },
  {
    loc: "yanzhou",
    title: "濮阳交锋与典韦救主",
    year: 194,
    chapter: 11,
    tag: "回救兖州 · 夜袭西寨",
    body: "曹操因兖州被夺而回军，吕布不听陈宫数次建议；两军在濮阳交锋，曹操却先遇挫折。",
  },
  {
    loc: "puyang",
    title: "火城脱险与兖州再战",
    year: 195,
    chapter: 12,
    tag: "濮阳火计 · 许褚来投",
    body: "曹操在濮阳落入火计，又借机反击。战火之外，饥荒、徐州易主与新将来投，也改变着各方局势。",
  },
  {
    loc: "xuzhou",
    title: "长安烽火与天子东归",
    year: 195,
    chapter: 13,
    tag: "长安内斗 · 黄河夜渡",
    body: "吕布败走后投奔刘备，长安却因李傕、郭汜反目再陷战火。跟着天子的车驾向东，看一次归京为何步步成险。",
  },
  {
    loc: "luoyang",
    title: "迁都许县与徐州失守",
    year: 196,
    chapter: 14,
    tag: "迎帝迁都 · 吕布袭城",
    body: "献帝回到的洛阳已是废墟。曹操迎驾、迁都并掌握朝政，又把徐州的刘备与吕布推入一连串试探。",
  },
  {
    loc: "xiaopei",
    title: "孙策渡江与江东立足",
    year: 196,
    chapter: 15,
    tag: "孙策渡江 · 太史慈归心",
    body: "刘备屈身小沛，孙策却用父亲留下的玉玺换来渡江的机会。沿长江向江东展开，看他如何凭战阵、用人与守信站稳脚跟。",
  },
  {
    loc: "xiaopei",
    title: "一箭解围与宛城惊变",
    year: 197,
    chapter: 16,
    tag: "辕门射戟 · 典韦守营",
    body: "吕布用辕门一箭暂时平息战事，却止不住婚约、夺马和疑心造成的新裂痕。镜头再转宛城，曹操也将为疏忽付出代价。",
  },
  {
    loc: "shouchun",
    title: "七路来兵与寿春粮危",
    year: 197,
    chapter: 17,
    tag: "袁术称帝 · 围城缺粮",
    body: "袁术称帝后七路攻徐州，却先被内应瓦解。曹操合兵围寿春，又陷缺粮；战场从淮南重新转向南阳。",
  },
  {
    loc: "wancheng",
    title: "贾诩料敌与小沛告急",
    year: 198,
    chapter: 18,
    tag: "料敌虚实 · 密信生变",
    body: "贾诩把曹操的虚实看得透彻，同一支追兵先败后胜。曹操退回许都后，先图吕布的计划又因密信外泄，把小沛推上前线。",
  },
  {
    loc: "xiaopei",
    title: "下邳水围与白门楼",
    year: 198,
    chapter: 19,
    tag: "陈登内应 · 水围下邳",
    body: "刘备再失小沛，陈登父子趁曹操东来接连调动吕布。退到下邳后，外援、守城与军心一齐失衡，故事走向白门楼。",
  },
  {
    loc: "baimenlou",
    title: "许田射猎与衣带密诏",
    year: 199,
    chapter: 20,
    tag: "许田射猎 · 衣带密诏",
    body: "吕布败亡后，刘备随曹操入许都，被献帝认作皇叔。一次许田射猎让朝廷权势的失衡无可遮掩，密诏于是从宫中缝入衣带。",
  },
  {
    loc: "xudu",
    title: "煮酒论英雄与再归徐州",
    year: 199,
    chapter: 21,
    tag: "青梅煮酒 · 关羽斩车胄",
    body: "刘备才在密诏上署名，便被曹操请去煮酒论英雄。一声惊雷掩住心事，袁术北走的消息又给了他离开许都的机会。",
  },
  {
    loc: "xuzhou",
    title: "陈琳檄文与关张擒将",
    year: 199,
    chapter: 22,
    tag: "陈琳草檄 · 关张用计",
    body: "刘备借郑玄书信向袁绍求助，河北兵锋与陈琳檄文一同指向曹操。曹操却把虚实分在两处：北面相持，徐州先用旗号试探。",
  },
  {
    loc: "xudu",
    title: "祢衡江头与吉平药计",
    year: 200,
    chapter: 23,
    tag: "祢衡出使 · 吉平药计",
    body: "曹操暂缓东征，先招降张绣，再以名士出使荆州。祢衡辗转终死江夏，许都的衣带密谋也因一场梦、一碗药和一次告发走向败露。",
  },
  {
    loc: "xudu",
    title: "宫门余痛与徐州离散",
    year: 200,
    chapter: 24,
    tag: "求援未果 · 兄弟离散",
    body: "衣带诏事发，许都迎来清算。曹操转兵东征，刘备求袁绍援助不得，夜袭反中伏，兄弟家眷再度分散，关羽独守下邳。",
  },
  {
    loc: "tushan",
    title: "土山三约与白马解围",
    year: 200,
    chapter: 25,
    tag: "土山约三事 · 白马斩颜良",
    body: "关羽被引离下邳，进退无路时仍惦记刘备与二位嫂嫂。土山三约使他暂留曹营，白马战场却又把他的忠义与刘备的安危绑在一起。",
  },
  {
    loc: "jizhou",
    title: "延津再战与挂印封金",
    year: 200,
    chapter: 26,
    tag: "延津斩文丑 · 挂印封金",
    body: "白马的军功让刘备在袁营受疑，延津又添文丑之死。直到孙乾与刘备的书信陆续到来，关羽才真正握住寻兄的方向。",
  },
  {
    loc: "xudu",
    title: "五关寻兄与黄河渡口",
    year: 200,
    chapter: 27,
    tag: "五关六将 · 寻兄改道",
    body: "曹操选择守信送行，关羽却没有通行文凭。沿小说所写的五处关隘前进，看敌意、相助与迟来的消息怎样改变他的路。",
  },
  {
    loc: "runan",
    title: "古城释疑与故人重聚",
    year: 200,
    chapter: 28,
    tag: "古城释疑 · 子龙重逢",
    body: "放行公文接连赶到，张飞却未必相信关羽的选择。古城一通鼓之后，寻找刘备仍有波折，直到河北、卧牛山的几条人物线重新汇合。",
  },
  {
    loc: "wujun",
    title: "江东易主与鲁肃夜谈",
    year: 200,
    chapter: 29,
    tag: "孙策托孤 · 鲁肃夜谈",
    body: "孙策正想以江东强兵争天下，一场狩猎却留下致命伤患。于吉风波之后，江东从兄长的锐气转向孙权的用人，鲁肃也带来了更长远的谋划。",
  },
  {
    loc: "guandu",
    title: "官渡相持与乌巢夜火",
    year: 200,
    chapter: 30,
    tag: "官渡守营 · 乌巢劫粮",
    body: "官渡先比兵势，继而比工事、粮道和消息。曹操粮将尽时，许攸从袁营来投，一把乌巢之火改变了这场相持。",
  },
  {
    loc: "jizhou",
    title: "仓亭追战与荆州落脚",
    year: 201,
    chapter: 31,
    tag: "仓亭伏兵 · 刘备投刘表",
    body: "官渡败后，袁绍还想挽回局面，却把田丰也失去了。曹操在仓亭再胜，刘备想趁北方战事袭许都，自己却又失去汝南，最终转向荆州。",
  },
  {
    loc: "jizhou",
    title: "袁氏争位与漳水围城",
    year: 204,
    chapter: 32,
    tag: "兄弟阋墙 · 漳水围城",
    body: "袁绍临终未能说清继承安排，兄弟与谋臣各立门户。曹操由急攻转为等变，再借求援回到河北，最终把战局推到邺城的漳水之畔。",
  },
  {
    loc: "yecheng",
    title: "北方收局与郭嘉遗书",
    year: 207,
    chapter: 33,
    tag: "北征乌桓 · 郭嘉遗计",
    body: "邺城之后，曹操逐步压缩袁氏的生路，也在用人与征战中显出矛盾。白狼山一战把二袁推往辽东，郭嘉最后的谋划却是劝他不要再追。",
  },
  {
    loc: "yecheng",
    title: "荆州暗流与的卢檀溪",
    year: 207,
    chapter: 34,
    tag: "蔡氏设谋 · 的卢越溪",
    body: "故事一面接北方班师，一面回看刘备寄居荆州的数年。从江夏得马到新野安顿，从屏后密语到襄阳赴宴，的卢最终把他带到檀溪西岸。",
  },
  {
    loc: "tanxi",
    title: "水镜庄问贤与新野得士",
    year: 207,
    chapter: 35,
    tag: "水镜问贤 · 单福入幕",
    body: "檀溪西岸的逃亡，把刘备带到牧童与隐士面前。水镜的话指出缺的不是勇将，到了新野，一位自称单福的人又用的卢来试他的心。",
  },
  {
    loc: "xinye",
    title: "破阵取樊与走马荐贤",
    year: 207,
    chapter: 36,
    tag: "八门金锁 · 走马荐诸葛",
    body: "单福帮刘备破曹仁、取樊城，曹操这才得知他就是徐庶。一封仿写家书使新得的军师不得不走，临别折返，却为刘备指出隆中的方向。",
  },
  {
    loc: "xuchang",
    title: "风雪访贤与两度未遇",
    year: 207,
    chapter: 37,
    tag: "水镜再荐 · 风雪访贤",
    body: "徐庶到了许昌，才发现家书背后的代价。刘备则沿着荐贤之语走向隆中：两次没有见到孔明，却不断遇见他的朋友与家人。",
  },
  {
    loc: "longzhong",
    title: "隆中定策与江东报仇",
    year: 208,
    chapter: 38,
    tag: "三顾得贤 · 水战破索",
    body: "第三次到草庐，刘备终于与孔明谈到天下出路。镜头随后回到江东：孙权一面纳士与应对内变，一面准备再攻黄祖。",
  },
  {
    loc: "jiangxia",
    title: "江夏求生与博望用兵",
    year: 208,
    chapter: 39,
    tag: "刘琦求计 · 博望初功",
    body: "黄祖战败后，甘宁的旧恩与凌统的父仇仍待化解。荆州另一边，刘琦求得外任之策；孔明则借博望一战，让仍有疑心的关张听见自己的号令。",
  },
  {
    loc: "changbanpo",
    title: "桥头退兵与汉津接应",
    year: 208,
    chapter: 42,
    tag: "翼德退兵 · 孔明渡江",
    body: "赵云过桥后，张飞独自挡住追兵，却又因拆桥露出虚实。刘备转向汉津，靠关羽、刘琦与孔明的接应暂获喘息；一位江东来客把下一条出路带到眼前。",
  },
  {
    loc: "chaisang",
    title: "舌战群儒与联吴试探",
    year: 208,
    chapter: 43,
    tag: "舌战群儒 · 子敬力争",
    body: "孔明抵柴桑时，曹操檄文已经把战与降的问题摆上江东议席。文士的问难、孙权的迟疑与鲁肃的坚持交织在一起，联盟仍要靠一次次说服才能成形。",
  },
  {
    loc: "chaisang",
    title: "公瑾定战与同盟暗流",
    year: 208,
    chapter: 44,
    tag: "周郎定计 · 断案誓战",
    body: "周瑜赶回柴桑，各方都想先争取他的态度。孔明用二乔之说相激，周瑜则以军情说服孙权决战；两位谋士相助之外，彼此的戒心也开始显露。",
  },
  {
    loc: "sanjiangkou",
    title: "三江初战与群英反间",
    year: 208,
    chapter: 45,
    tag: "水战初捷 · 蒋干中计",
    body: "水陆大军已临江对峙，盟军内部却仍互相试探。一次未成行的劫粮、一次险宴和三江口初战之后，周瑜把蒋干的旧友来访变成一场反间局。",
  },
  {
    loc: "sanjiangkou",
    title: "江雾借箭与黄盖苦肉",
    year: 208,
    chapter: 46,
    tag: "草船借箭 · 黄盖受刑",
    body: "孔明看穿反间，周瑜又以限期造箭相难。借来的船与一场浓雾使军令状变成借箭奇谋；两人暗合火攻之后，黄盖愿承受真伤，替下一步诈降铺路。",
  },
  {
    loc: "chibi",
    title: "阚泽说曹与凤雏连环",
    year: 208,
    chapter: 47,
    tag: "阚泽献书 · 凤雏连环",
    body: "黄盖的伤与降书，还需阚泽临机应答才能让曹操信服。蔡氏奸细继续传回假消息，蒋干又把庞统引到北岸，一条令战船安稳的建议正把火攻所需的条件接齐。",
  },
  {
    loc: "chibi",
    title: "横槊江宴与连舟隐忧",
    year: 208,
    chapter: 48,
    tag: "横槊赋诗 · 铁索连舟",
    body: "拦下庞统的是徐庶，他求得脱身办法。曹操则在江上宴饮、赋诗、试连环船，自信已得渡江之法；程昱提醒的火攻风险，最终又把周瑜的心事引到风上。",
  },
  {
    loc: "sanjiangkou",
    title: "东南风起与赤壁纵火",
    year: 208,
    chapter: 49,
    tag: "七星祭风 · 黄盖纵火",
    body: "周瑜的心事被孔明点破：火船与连环都已备好，只缺能把火送去的风。祭坛、接船、伏兵与诈降书同时推进，最后由黄盖把漫天烈火带到曹寨。",
  },
  {
    loc: "chibi",
    title: "败走华容与关羽释曹",
    year: 208,
    chapter: 50,
    tag: "三笑三伏 · 义释曹操",
    body: "火光里的黄盖获救，曹操却从江边一路奔进雨泥与伏兵。三次自信的笑声之后，最后一关来到华容：关羽的军令与旧恩，都已没有退让的余地。",
  },
  {
    loc: "jiangxia",
    title: "南郡争城与一气公瑾",
    year: 209,
    chapter: 51,
    tag: "曹仁守城 · 孔明取郡",
    body: "关羽暂获宽免，赤壁盟友却为战后城池起了争执。周瑜攻南郡、救甘宁，又受曹仁伏击；两边各算一步时，孔明把第三种结果摆上了城头。",
  },
  {
    loc: "nanjun",
    title: "荆州争论与子龙桂阳",
    year: 209,
    chapter: 52,
    tag: "鲁肃议地 · 桂阳拒婚",
    body: "鲁肃努力把争城留在谈判桌上，孔明则借刘琦的身份缓下索地。马良提出向荆南积粮立足，零陵的诈降、桂阳的结义与拒婚，又让赵云面对另一种攻守。",
  },
  {
    loc: "wuling",
    title: "长沙相让与合肥失利",
    year: 209,
    chapter: 53,
    tag: "云长释忠 · 文远设伏",
    body: "荆南最后两郡，一处因城中反变而下，一处因两位武将互相容让而转局。镜头再到合肥，孙权的轻敌与张辽的戒备相对；回到荆州时，刘琦病亡又令旧约到了眼前。",
  },
  {
    loc: "jingzhou",
    title: "甘露相亲与锦囊护行",
    year: 209,
    chapter: 54,
    tag: "借地文书 · 国太看婿",
    body: "刘琦不在，鲁肃再讨荆州，却带回一纸取西川后再交的借约。周瑜于是借婚事设局，孔明却让赵云带三囊护刘备渡江，把暗计先摆到城中众人面前。",
  },
  {
    loc: "jingkou",
    title: "夫人护归与二气公瑾",
    year: 210,
    chapter: 55,
    tag: "锦囊护归 · 夫人叱将",
    body: "成亲不是谋局的终点，周瑜又想以富贵把刘备软留江东。第二个锦囊催动归心，第三个则把决定交到孙夫人面前：追兵到来时，她选择亲自护送丈夫归去。",
  },
  {
    loc: "jingkou",
    title: "铜雀宴射与假途之谋",
    year: 210,
    chapter: 56,
    tag: "铜雀台宴 · 假途灭虢",
    body: "追击失败后，孙刘仍不能公开决裂，曹操也想借两家矛盾取利。铜雀台的竞射宴与荆州的索地谈话交替出现，周瑜最后以代取西川为名，再试一次借路取城。",
  },
  {
    loc: "baiqiu",
    title: "公瑾身后与凤雏出仕",
    year: 210,
    chapter: 57,
    tag: "臥龙吊丧 · 凤雏理事",
    body: "周瑜的壮志止于巴丘，遗书仍把接任之人留给江东。孔明吊丧时再遇庞统，凤雏却先后受冷落，直到耒阳理事才显其才；北方一封召令，又把马腾父子引入另一场险局。",
  },
  {
    loc: "jingzhou",
    title: "孟起兴兵与潼关险渡",
    year: 211,
    chapter: 58,
    tag: "割须弃袍 · 虎痴护渡",
    body: "曹操想趁刘备西顾攻江东，孔明却借一封联结西凉的书信牵住他。马超闻父弟遇害而起兵，长安与潼关相继失守；曹操几度险脱，双方又把决胜之处推向河岸。",
  },
  {
    loc: "weishui",
    title: "虎侯恶战与抹书离间",
    year: 211,
    chapter: 59,
    tag: "裸衣斗将 · 抹书离间",
    body: "勇战仍难使一方立刻屈服，河岸营垒与假和谈便成了另一种兵器。曹操用旧交闲谈和一封涂改书，把马超韩遂的共同战线拆开；西凉战局一变，汉中与西川也被惊动。",
  },
  {
    loc: "chengdu",
    title: "张松献图与两刘相会",
    year: 211,
    chapter: 60,
    tag: "永年献图 · 士元议蜀",
    body: "张松为解张鲁之危出使，却带着自画的西川图另寻能用之人。许都的轻慢与荆州的厚礼形成反差，外交求援逐渐转成献图内应；真正入川后，刘备又要面对义理与夺地的选择。",
  },
  {
    loc: "fuguan",
    title: "截江护幼，濡须退曹",
    year: 212,
    chapter: 61,
    tag: "护送与守江",
    body: "刘备不许席间杀刘璋，东边却有人要以阿斗换荆州。看赵云张飞怎样把人接回，再看孙权如何借营垒、江水和一封信结束濡须相持。",
  },
  {
    loc: "jianye",
    title: "取涪关，黄魏争功",
    year: 212,
    chapter: 62,
    tag: "夺关与争功",
    body: "刘备要兵粮未获满足，庞统建议借辞归夺关。张松一封挽留信泄密，使同宗宴饮转为公开对抗；黄忠魏延的争功，又给雒城前线添了变数。",
  },
  {
    loc: "fuguan",
    title: "落凤之后，义释严颜",
    year: 213,
    chapter: 63,
    tag: "折将与释将",
    body: "彭羕阻下水患，刘备军却在两路进兵中失去庞统。孔明把荆州交给关羽，带援军入川；张飞在巴郡，要学会怎样把一位不肯降的守将变成同行者。",
  },
  {
    loc: "bajun",
    title: "金雁桥计，陇右失路",
    year: 213,
    chapter: 64,
    tag: "守城与离合",
    body: "严颜引张飞连过关隘，赵云孔明也到雒城。张任被诱过桥，成都再无近障；另一边马超在陇右因降杀与复仇陷入连环反击，最后投往汉中。",
  },
  {
    loc: "hanzhong",
    title: "葭萌夜战，成都易主",
    year: 214,
    chapter: 65,
    tag: "归降与安民",
    body: "马超来救刘璋，却与张飞在葭萌连战至夜。孔明从汉中主从关系入手，李恢再来说降；成都的结局，最终还要落到刘璋、百姓和新政的选择上。",
  },
  {
    loc: "chengdu",
    title: "单刀赴会，宫墙悲声",
    year: 214,
    chapter: 66,
    tag: "索地与宫变",
    body: "诸葛瑾为三郡往返，最终无地可交。鲁肃邀关羽江边赴会，本想席间定局，却被刀与接应打断；镜头转入许都，伏后一封密信又将无力的帝室推到绝境。",
  },
  {
    loc: "yangpingguan",
    title: "汉中归曹，逍遥津惊变",
    year: 215,
    chapter: 67,
    tag: "退兵与转势",
    body: "曹操攻汉中，先受险路和夜袭之挫，再借假退、离间取得张鲁与庞德。西川怕下一箭指向自己，便促吴攻合肥；江边一座断桥，忽然成了孙权的生死关口。",
  },
  {
    loc: "ruxukou",
    title: "百骑夜袭，左慈戏曹",
    year: 216,
    chapter: 68,
    tag: "战功与权势",
    body: "濡须阵前，甘宁用一百骑破营，也用一支箭解开凌统父仇。守江有胜也有覆舟和牺牲；曹操回朝进爵魏王后，左慈的神异故事忽把权势推入另一种不安。",
  },
  {
    loc: "yecheng",
    title: "管辂知机，许都夜火",
    year: 218,
    chapter: 69,
    tag: "预言与密谋",
    body: "左慈风波后，许芝向曹操讲起管辂的许多奇事。神卜似乎预见火灾，真正点燃许都的却是五名汉臣的密谋；王必一次叩门，又把他们的计划暴露在援军赶到之前。",
  },
  {
    loc: "langzhong",
    title: "智取瓦口，老将夺粮",
    year: 218,
    chapter: 70,
    tag: "诱敌与绕后",
    body: "张飞先以假醉空帐诱张郃下山，又靠归乡百姓找到瓦口后路。张郃转攻葭萌，迎来的黄忠严颜也被当作老弱；他们却把连退的营地，变成夺粮的诱饵。",
  },
  {
    loc: "jiamengguan",
    title: "定军夺势，汉水虎威",
    year: 219,
    chapter: 71,
    tag: "高地与接应",
    body: "法正随黄忠去定军山，赵云另领接应。双方先以擒将换将相激，再争一座能俯看敌营的对山；斩夏侯渊之后，夺粮却又使黄忠陷围，约定的午时成了救命关口。",
  },
  {
    loc: "hanshui",
    title: "疑兵取汉中，鸡肋动归心",
    year: 219,
    chapter: 72,
    tag: "疑兵与进退",
    body: "徐晃不听王平谏而渡水败，王平转归刘备。孔明随后用夜鼓、空营和多路断粮，让曹军一退再退；斜谷一碗鸡汤里的鸡肋，又引出杨修才智与权势的旧账。",
  },
  {
    loc: "changan",
    title: "汉中王立，襄樊风起",
    year: 219,
    chapter: 73,
    tag: "名位与后路",
    body: "汉中既定，刘备在沔阳进位，关羽却因五虎并列起争。曹吴暗议夹攻，关羽又拒婚得罪孙权；襄阳虽一鼓而下，江边烽火能否保住他身后的荆州？",
  },
  {
    loc: "fancheng",
    title: "抬榇决战，秋水没七军",
    year: 219,
    chapter: 74,
    tag: "决战与水势",
    body: "庞德带棺出征，先要向曹操证明忠心，再与关羽久战互认劲敌。于禁猜忌压住先锋，七军转屯低谷；秋雨涨江之夜，勇力和军令都得面对水势。",
  },
  {
    loc: "fancheng",
    title: "棋枰疗臂，白衣渡江",
    year: 219,
    chapter: 75,
    tag: "示弱与撤防",
    body: "华佗来治右臂，关羽仍想取樊进许都。北边曹操求吴夹击，东边吕蒙陆逊正利用他的放心，把沿江准备变成无人能报警的空防。",
  },
  {
    loc: "nanjun",
    title: "沔水破围，麦城孤守",
    year: 219,
    chapter: 76,
    tag: "情报与归心",
    body: "傅士仁说动糜芳，徐晃又以假旗和绕后连破关军。北撤才知荆州、公安、南郡俱失，关羽不仅断了粮路，还留不住听见家人平安的军心；麦城附近的援军，能不能来？",
  },
  {
    loc: "maicheng",
    title: "临沮折戟，玉泉余响",
    year: 219,
    chapter: 77,
    tag: "败亡与追忆",
    body: "麦城北门看似留了出路，临沮山道却已布下套索。关羽父子遇害后，小说让玉泉山、吴军宴席和洛阳木匣都响起余声；而成都收到的消息，仍比战局慢了一步。",
  },
  {
    loc: "chengdu",
    title: "青囊成灰，魏王遗命",
    year: 220,
    chapter: 78,
    tag: "医者与权位",
    body: "成都因关羽发丧，孔明劝刘备先看吴魏相互算计。洛阳的曹操却在惊惧头风中疑华佗欲害，医者与医书同遭毁弃；临终的家事交代之后，邺城又要立新的魏王。",
  },
  {
    loc: "yecheng",
    title: "同根诗泣，刘封伏法",
    year: 220,
    chapter: 79,
    tag: "亲情与君臣",
    body: "贾逵用两句礼法化开曹彰来兵的疑心，曹植却要用诗保命。另一边刘备追究不救关羽，孟达转归魏，刘封既不肯降敌，也没能躲过父亲的怒责。",
  },
  {
    loc: "xuchang",
    title: "受禅台前，成都继汉",
    year: 221,
    chapter: 80,
    tag: "名分与逼迫",
    body: "百官把祥瑞和退位绑在一起，献帝却明说图谶虚妄。诏书、谦辞与受禅台层层铺好，曹丕终于称帝；成都误闻汉帝遇害，刘备又被推向继汉之位。",
  },
  {
    loc: "chengdu",
    title: "阆中惊变，白甲东征",
    year: 221,
    chapter: 81,
    tag: "谏诤与暴怒",
    body: "赵云劝先魏后吴，张飞却以桃园之誓促成东征。刘备已经警告他酒后鞭人又留左右危险，限期做白旗白甲的暴令仍把范疆张达逼入了杀将之谋。",
  },
  {
    loc: "baidicheng",
    title: "吴受魏封，宜都初捷",
    year: 221,
    chapter: 82,
    tag: "使节与初战",
    body: "诸葛瑾在白帝城再求和，刘备仍不肯回兵。孙权遂向魏称臣受吴王封，却没换来曹丕出兵；前线孙桓朱然迎蜀，关兴张苞初战互相救护，刘备也开始轻看老将。",
  },
  {
    loc: "yiling",
    title: "猇亭得仇，书生受命",
    year: 222,
    chapter: 83,
    tag: "初胜与耐守",
    body: "黄忠不服老，孤进后中箭身亡。刘备在猇亭得到多名仇人，仍不愿和；东吴则把指挥权交给众将不服的陆逊。一个急求战，一个要等敌营先变。",
  },
  {
    loc: "xiaoting",
    title: "火断连营，石阵止追",
    year: 222,
    chapter: 84,
    tag: "火攻与救援",
    body: "陆逊识破吴班弱营，等到蜀军疲而防疏才出手。火起两岸，刘备从马鞍山一路退向白帝；将士的阵亡、赵云的接应和鱼腹浦的神异石阵，共同构成败退的末段。",
  },
  {
    loc: "baidicheng",
    title: "永安托孤，五路未合",
    year: 223,
    chapter: 85,
    tag: "信任与安国",
    body: "刘备把黄权归魏之责揽回自己身上，也在永安病榻把幼主托给孔明。新君继位，曹丕欲五路进蜀，成都只见相府闭门，却不知道四处部署已先动。",
  },
  {
    loc: "jianye",
    title: "唇齿重修，江岸疑城",
    year: 224,
    chapter: 86,
    tag: "使节与疑兵",
    body: "邓芝从油鼎刀列之间走上吴殿，用共同利害重接吴蜀。张温返礼又遇秦宓天辩；曹丕闻两国通好再来南征，徐盛却先用芦人假城与江面风浪挫其信心。",
  },
  {
    loc: "chengdu",
    title: "南征起行，第一次放归",
    year: 225,
    chapter: 87,
    tag: "攻心与乡导",
    body: "永昌受围，孔明亲征南中。三路叛军先在猜忌中瓦解，吕凯的地图和马谡的攻心之论，才把战场从一时胜负推向能否长久安定。",
  },
  {
    loc: "lushui",
    title: "泸水与粮道，再擒三纵",
    year: 225,
    chapter: 88,
    tag: "后勤与诈降",
    body: "孟获把船留在南岸，想让酷热和泸水替自己挡住蜀军。马岱却从下游断粮，放归士兵的恩怨又回到营中；第二次放行，更把诈降的路也算了进去。",
  },
  {
    loc: "xierhe",
    title: "西洱诱敌，秃龙寻路",
    year: 225,
    chapter: 89,
    tag: "退路与乡助",
    body: "西洱河上架起竹桥，孔明却主动撤营，把孟获引向更窄的退路。第四次放归之后，战场转入秃龙洞的山险与毒泉传说，帮助蜀军走出去的仍是当地人。",
  },
  {
    loc: "yinkengdong",
    title: "三江破关，七擒归心",
    year: 225,
    chapter: 90,
    tag: "险关与代价",
    body: "孟获退回银坑，祝融出战、木鹿驱兽、藤甲入援，战法接连变化。孔明最后赢得归服，却也在盘蛇谷流泪：攻心的愿望与惨烈的代价，在这一回并存。",
  },
  {
    loc: "lushui",
    title: "祭泸水，上表北行",
    year: 227,
    chapter: 91,
    tag: "抚恤与托付",
    body: "回程泸水的祭礼，替南征补上一场哀悼；魏国换主与司马懿遭罢，又给北伐打开机会。读《出师表》时，地图把成都留守与汉中出征放回各自的位置。",
  },
  {
    loc: "hanzhong",
    title: "凤鸣老将，三城相援之局",
    year: 227,
    chapter: 92,
    tag: "诱援与识计",
    body: "魏延提奇袭长安，孔明选择陇右大道。赵云先胜后困，年轻将领接他出围；围南安的战事随后变成三城援救与假消息的较量，唯独天水有一人看出了破绽。",
  },
  {
    loc: "tianshui",
    title: "天水得姜维，祁山夜中计",
    year: 227,
    chapter: 93,
    tag: "识才与信任",
    body: "姜维两次挫蜀，孔明改从母亲、粮道和君臣疑心下手，让他无路可归。天水得后，王朗阵前论天命，夜间两军又各猜对方会怎样偷营。",
  },
  {
    loc: "qishan",
    title: "雪中破车，新城争时",
    year: 228,
    chapter: 94,
    tag: "地势与速度",
    body: "郭淮借羌兵袭后，铁车让关兴张苞一度受挫；孔明借雪地隐蔽破车，却没能让孟达理解另一场战争里的时间。司马懿复起，先争新城，再赴长安。",
  },
  {
    loc: "jieting",
    title: "街亭断路，西城疑琴",
    year: 228,
    chapter: 95,
    tag: "水路与退路",
    body: "街亭不是一座可有可无的小寨，而是蜀军粮路与归路的咽喉。马谡上山、王平争水，失守后孔明的每一步都在争取撤离时间；西城琴声只是其中最险的一步。",
  },
  {
    loc: "changan",
    title: "汉中问责，石亭反间",
    year: 228,
    chapter: 96,
    tag: "赏罚与疑信",
    body: "退回汉中后，赵云不受赏、马谡受军法，孔明也请自贬。东线的周鲂则用假降诱曹休深入，贾逵忠告被拒后仍救主帅；同一回继续追问谁值得信、谁该承担判断之失。",
  },
  {
    loc: "hanzhong",
    title: "再上表，陈仓未破",
    year: 228,
    chapter: 97,
    tag: "时机与坚守",
    body: "石亭的胜负送来再战机会，赵云之死却使汉中宴席变成哀悼。第二篇出师表讲等待的代价，郝昭守陈仓又让孔明的急进遇到真正难题，姜维只好另设书信之局。",
  },
  {
    loc: "luoyang",
    title: "先退再取，陈仓换局",
    year: 229,
    chapter: 98,
    tag: "粮运与抢先",
    body: "司马懿看见蜀军真正的难处是粮路，孔明也承认一场胜仗不能替代军粮。退军斩王双后，吴国称帝带来新的盟约讨论；郝昭病重，又让陈仓出现短暂的空隙。",
  },
  {
    loc: "qishan",
    title: "两郡先得，秋雨止兵",
    year: 229,
    chapter: 99,
    tag: "先手与等待",
    body: "武都阴平的争夺先赢在抢到时间，张苞追敌受伤却给胜利留下阴影。孔明连退诱追再胜，最终因病回成都；次年魏军反攻，又与蜀军一起被秋雨改变了节奏。",
  },
  {
    loc: "qishan",
    title: "两谷夺势，增灶退军",
    year: 230,
    chapter: 100,
    tag: "判断与军纪",
    body: "孔明不追雨中归军，转走两谷夺祁山；司马识破方向，曹真却被赌约绊住。正面布阵赢了也不能防住后方流言，退路上的灶数，又成了最后一道疑兵。",
  },
  {
    loc: "chengdu",
    title: "陇上疑车，百日守信",
    year: 231,
    chapter: 101,
    tag: "军粮与信用",
    body: "查清流言后，孔明用百日轮换照顾将士，也用几辆相似小车掩护陇上割麦。战场的信任换来士气，后方的假急报却再次迫他班师，追兵张郃终入木门。",
  },
  {
    loc: "chengdu",
    title: "渭桥失利，木牛争粮",
    year: 234,
    chapter: 102,
    tag: "转输与仿制",
    body: "三年休整后，关兴之死又使出师失一臂。北原渭桥的多路突击被司马看穿，孔明转向联盟和粮运；木牛流马既为久战解题，也成了引对手仿制的饵。",
  },
  {
    loc: "weishui",
    title: "谷雨未竟，五丈灯微",
    year: 234,
    chapter: 103,
    tag: "谋略与限度",
    body: "司马丢盔脱追，东吴援战又因泄密而退。孔明能诱他入上方谷，却不能挡住骤雨；五丈原的长期对峙里，真正消耗主帅的还有事事亲为与难以放下的托付。",
  },
  {
    loc: "wuzhangyuan",
    title: "秋风遗令，木像护归",
    year: 234,
    chapter: 104,
    tag: "传承与余威",
    body: "孔明没有把灯灭归罪魏延，仍安排迎敌、传书、继任和退军。身后木像让司马再一次迟疑，但大军的难题并未随追兵离开：魏延与杨仪的权力冲突正在归路上爆发。",
  },
  {
    loc: "hanzhong",
    title: "归路内争，忠武归山",
    year: 234,
    chapter: 105,
    tag: "身后与权位",
    body: "魏延杨仪互奏对方反叛，丧车被断路，成都也不得不作判断。锦囊终结了魏延的争夺，却不能终结杨仪的不平；三国表面罢兵，魏廷的宫室与长生欲望又耗损民力。",
  },
  {
    loc: "xiangping",
    title: "襄平雨围，病榻藏锋",
    year: 238,
    chapter: 106,
    tag: "时机与权柄",
    body: "辽东想学渭水固守，司马懿却越过坚垒直指襄平；同样遇雨，粮势不同，选择也不同。回朝受托幼主之后，兵权与名位渐分，真正的较量转入一张假病榻。",
  },
  {
    loc: "luoyang",
    title: "洛水易权，麴山失援",
    year: 249,
    chapter: 107,
    tag: "信誓与断粮",
    body: "司马据洛阳，曹爽在权印与富家翁的想象间放弃抵抗。夏侯霸由惧祸奔蜀，给姜维带来新机会和新敌人线索；麴山的孤城，却很快重演粮道与水源之困。",
  },
  {
    loc: "yangpingguan",
    title: "东兴踏雪，新城失算",
    year: 252,
    chapter: 108,
    tag: "胜势与骄心",
    body: "司马师接父权，孙亮承吴位，新一轮边战在雪中开始。丁奉轻装夺东兴得胜，诸葛恪却把胜势带到久攻新城，耗损军心后又用威权自保，最终走进自己的宴席。",
  },
  {
    loc: "hanzhong",
    title: "铁笼困敌，魏廷易主",
    year: 253,
    chapter: 109,
    tag: "围困与失权",
    body: "姜维把粮道变成诱饵，将司马昭困在铁笼山；羌援却被魏军反用。战场归来的司马兄弟继续专权，曹芳的密诏未能改变朝局，反而引来废立。",
  },
  {
    loc: "shouchun",
    title: "乐嘉孤骑，洮水进退",
    year: 255,
    chapter: 110,
    tag: "猛勇与限度",
    body: "文鸯夜入魏营，却等不到父亲接应。司马师病亡后司马昭接掌权力，姜维乘隙出兵洮西；水边大胜之后，继续围城是否仍是好选择？",
  },
  {
    loc: "nanan",
    title: "段谷失机，淮南拒命",
    year: 256,
    chapter: 111,
    tag: "料敌与拒命",
    body: "邓艾与姜维都看见蜀军可进的五个理由，区别在谁先占住山川与粮路。段谷兵败后，叙事转到淮南：贾充的一次试探，使诸葛诞与司马昭彻底决裂。",
  },
  {
    loc: "shouchun",
    title: "寿春粮尽，长城相持",
    year: 257,
    chapter: 112,
    tag: "救援与消耗",
    body: "寿春有粮、有援，却在一次次失配中成为孤城。与此同时，姜维想趁魏军东去夺关中粮储；谯周关于民力的警告，与城下越来越急的攻势彼此映照。",
  },
  {
    loc: "changcheng",
    title: "吴宫除权，祁山斗阵",
    year: 258,
    chapter: 113,
    tag: "朝局与战阵",
    body: "邓艾不追退军，吴宫却又迎来一次废立。孙休借丁奉除孙綝后提醒蜀国共防魏；姜维出祁山斗阵取胜，最后拦住他的竟是一道来自成都的诏书。",
  },
  {
    loc: "chengdu",
    title: "南阙弑君，弃粮争胜",
    year: 260,
    chapter: 114,
    tag: "忠愤与代价",
    body: "姜维从胜势中回朝，曹髦却在受制中决意一搏。魏廷弑君传到蜀中，又成北伐理由；一次假降与反计，最终留下赢了伏击却损了粮路的复杂结果。",
  },
  {
    loc: "hanzhong",
    title: "洮阳失将，沓中避祸",
    year: 262,
    chapter: 115,
    tag: "避祸与空隙",
    body: "姜维再出却失夏侯霸，扳回祁山局势时又被召归。沓中屯田既为军粮，也为避黄皓；当主将远离中枢，魏军已在筹划从几条路同时进蜀。",
  },
  {
    loc: "luoyang",
    title: "汉中失关，阴平争路",
    year: 263,
    chapter: 116,
    tag: "失联与抢路",
    body: "魏分两面：钟会破汉中，邓艾缠沓中。姜维的急报被黄皓压下，守将既等不到应援，又面对内部分歧；阳平一失，主将能否及时赶回剑阁成为最后关节。",
  },
  {
    loc: "jiange",
    title: "阴平越险，绵竹最后一战",
    year: 263,
    chapter: 117,
    tag: "正关与后路",
    body: "剑阁关前原来是董厥援军，正面得守，成都后路却被低估。邓艾从阴平绝险深入，抢江油、逼绵竹；诸葛瞻父子临危出战，挡住的已是直逼都城的一支奇兵。",
  },
  {
    loc: "chengdu",
    title: "成都纳降，二士争功",
    year: 263,
    chapter: 118,
    tag: "国亡与争权",
    body: "绵竹失后，成都在迁逃、投吴、降魏之间争论。刘禅选择出降，剑阁仍有战意的姜维改以降将身份谋复国；钟会与邓艾的功名竞争，给了他最后一处缝隙。",
  },
  {
    loc: "chengdu",
    title: "成都计败，魏晋易代",
    year: 264,
    chapter: 119,
    tag: "复国险计与受禅",
    body: "姜维借钟会反司马求复汉，钟会却控制不了被囚将领与营外军心。二士争功终成同亡；刘禅被迁洛阳，司马氏则照着曹魏受汉禅的旧式完成又一次易代。",
  },
  {
    loc: "jianye",
    title: "楼船东下，三分归一",
    year: 264,
    chapter: 120,
    tag: "民心与一统",
    body: "最后一回跨十余年，从孙皓即位写到楼船破锁。羊祜陆抗隔江相敬，杜预王濬继起进军，吴廷却在劝谏被拒与苛役中耗尽支持。三国归一，仍留下人们各自的得失。",
  },
];
const library = document.getElementById("story-library");
function openStoryLibrary() {
  stopPlay();
  const cards = [
    {
      index: 6,
      group: "opening-oath",
      context: "第一回 · 184 年前后",
      title: "黄巾与桃园",
      summary: "从黄巾起事，到刘关张相遇出征",
      place: "巨鹿 · 涿郡",
    },
    {
      index: 7,
      group: "yellow-relief",
      context: "第一回后半 · 184 年前后",
      title: "驰援青州",
      summary: "青州解围、广宗寻师与途中遇险",
      place: "青州 · 广宗 · 长社",
    },
    {
      index: 8,
      group: "anxi-turmoil",
      context: "第二回前半 · 黄巾余波",
      title: "安喜风波",
      summary: "宛城立功，赴安喜任职又离开",
      place: "阳城 · 宛城 · 安喜",
    },
    {
      index: 9,
      group: "luoyang-court",
      context: "第二回后半 · 184—189年",
      title: "洛阳暗潮",
      summary: "从朝政失序到何进召外兵",
      place: "洛阳 · 幽州",
    },
    {
      index: 10,
      group: "western-army",
      context: "第三回前半 · 189年",
      title: "外兵入京",
      summary: "董卓赴京，宫中生变与少帝出逃",
      place: "西凉 · 洛阳",
    },
    {
      index: 11,
      group: "wenming-dispute",
      context: "第三回后半 · 189年",
      title: "温明园争议",
      summary: "丁原反对、吕布倒戈与袁绍争辩",
      place: "洛阳 · 温明园",
    },
    {
      index: 12,
      group: "depose-aftermath",
      context: "第四回前半 · 189—190年",
      title: "废立之后",
      summary: "少帝被废、朝廷反抗与袁绍离京",
      place: "洛阳 · 宫廷",
    },
    {
      index: 13,
      group: "caocao-escape",
      context: "第四回后半 · 洛阳与关东",
      title: "献刀与逃亡",
      summary: "曹操献刀、陈宫相助与成皋疑案",
      place: "洛阳 · 中牟 · 成皋",
    },
    {
      index: 14,
      group: "coalition-sishui",
      context: "第五回前半 · 讨董联盟",
      title: "会盟与汜水关",
      summary: "曹操起兵、诸侯会盟与关羽迎战",
      place: "陈留 · 洛阳 · 汜水关",
    },
    {
      index: 15,
      group: "hulao-battle",
      context: "第五回后半 · 虎牢关",
      title: "虎牢关会战",
      summary: "从诸侯争执到虎牢关前的三英战吕布",
      place: "汜水关 · 虎牢关",
    },
    {
      index: 16,
      group: "luoyang-evacuation",
      context: "第六回前半 · 洛阳西迁",
      title: "洛阳西迁",
      summary: "孙坚责问袁术、董卓迁都与曹操追击",
      place: "虎牢关 · 洛阳 · 长安",
    },
    {
      index: 17,
      group: "xingyang-and-seal",
      context: "第六回中段 · 追击与发现",
      title: "荥阳追击与洛阳玉玺",
      summary: "曹操在荥阳遇伏，孙坚在洛阳发现玉玺",
      place: "荥阳 · 洛阳",
    },
    {
      index: 18,
      group: "seal-and-alliance",
      context: "第六回后半 · 玉玺与联盟",
      title: "玉玺之争与联盟离散",
      summary: "孙坚与袁绍争玺，诸侯离散，孙坚途中遇阻",
      place: "洛阳 · 荆州方向",
    },
    {
      index: 19,
      group: "jizhou-changes-hands",
      context: "第七回前段 · 冀州易主",
      title: "孙坚脱困与冀州易主",
      summary: "孙坚脱困，袁绍借势取得冀州",
      place: "荆州方向 · 江东 · 冀州",
    },
    {
      index: 20,
      group: "panhe-and-zhaoyun",
      context: "第七回中段 · 磐河交锋",
      title: "磐河交锋与赵云初现",
      summary: "公孙瓒与袁绍争冀州，赵云出手相救",
      place: "冀州 · 界桥",
    },
    {
      index: 21,
      group: "jieqiao-and-preparations",
      context: "第七回中段 · 界桥与江东",
      title: "界桥离合与江东备战",
      summary: "刘备、赵云相识分别，孙坚准备出兵",
      place: "界桥 · 江东 · 荆州方向",
    },
    {
      index: 22,
      group: "sun-jian-crosses-river",
      context: "第七回后段 · 孙坚出兵",
      title: "孙坚出兵与襄阳战事",
      summary: "孙坚带孙策出征，江东军在樊城取胜",
      place: "江东 · 樊城 · 襄阳",
    },
    {
      index: 23,
      group: "xiangyang-and-xianshan",
      context: "第七回末 · 襄阳战事",
      title: "襄阳围城与岘山遇伏",
      summary: "孙坚围襄阳、追入岘山遇伏，孙策求和",
      place: "襄阳 · 岘山 · 汉水",
    },
    {
      index: 24,
      group: "peace-and-wangyun",
      context: "第八回前段 · 议和与朝局",
      title: "议和归江东与王允忧国",
      summary: "孙策迎回孙坚灵柩，长安王允忧虑朝局",
      place: "襄阳 · 江东 · 长安",
    },
    {
      index: 25,
      group: "chain-scheme-begins",
      context: "第八回中段 · 连环计",
      title: "王允与貂蝉的连环计",
      summary: "王允与貂蝉商议离间，先后宴请吕布与董卓",
      place: "长安",
    },
    {
      index: 26,
      group: "fengyi-conflict",
      context: "第八回后段 · 凤仪亭",
      title: "凤仪亭前，父子生隙",
      summary: "王允回应吕布，貂蝉与吕布在凤仪亭相见",
      place: "长安",
    },
    {
      index: 27,
      group: "wangyun-lubu-alliance",
      context: "第九回前段 · 连环计后续",
      title: "李儒劝解与王允说吕布",
      summary: "李儒劝解未成，王允与吕布谋除董卓",
      place: "长安",
    },
    {
      index: 28,
      group: "dong-zhuo-falls",
      context: "第九回前中段 · 董卓之死",
      title: "密诏召董卓",
      summary: "王允密谋、李肃赴郿坞、董卓入朝遇伏",
      place: "长安 · 郿坞方向",
    },
    {
      index: 29,
      group: "changan-falls-again",
      context: "第九回后段 · 长安再乱",
      title: "蔡邕之死与长安再乱",
      summary: "蔡邕获罪、西凉军进逼、王允身死",
      place: "长安 · 西方来兵方向",
    },
    {
      index: 30,
      group: "emperor-and-western-armies",
      context: "第十回前段 · 长安与西凉",
      title: "献帝受制与马超出阵",
      summary: "李傕郭汜掌权、马腾韩遂起兵、马超出阵",
      place: "长安 · 陈仓",
    },
    {
      index: 31,
      group: "caocao-and-xuzhou",
      context: "第十回后段 · 曹操与徐州",
      title: "青州兵起，徐州生变",
      summary: "曹操收编招贤，曹嵩遇害，徐州遭兵",
      place: "青州 · 兖州 · 徐州",
    },
    {
      index: 32,
      group: "beihai-rescue",
      context: "第十一回前段 · 北海解围",
      title: "北海围城与太史慈求援",
      summary: "糜竺分路求救、北海被围、太史慈求刘备",
      place: "徐州 · 青州 · 北海",
    },
    {
      index: 33,
      group: "liubei-relieves-xuzhou",
      context: "第十一回中段 · 徐州解围",
      title: "刘备救徐州与暂驻小沛",
      summary: "刘备借兵、劝曹操退军、拒让徐州并留小沛",
      place: "北海 · 徐州 · 兖州 · 小沛",
    },
    {
      index: 34,
      group: "puyang-first-clashes",
      context: "第十一回后段 · 濮阳交锋",
      title: "濮阳交锋与典韦救主",
      summary: "曹操回军迎吕布，夜袭西寨后被围，典韦救出",
      place: "兖州 · 濮阳",
    },
    {
      index: 35,
      group: "puyang-and-yanzhou",
      context: "第十二回 · 濮阳与兖州",
      title: "火城脱险与兖州再战",
      summary: "曹操火城脱险、徐州易主、许褚来投与曹吕再战",
      place: "濮阳 · 徐州 · 兖州 · 定陶",
    },
    {
      index: 36,
      group: "emperor-eastward",
      context: "第13回 · 献帝东归",
      title: "长安烽火与天子东归",
      summary:
        "吕布败走后投奔刘备，长安却因李傕、郭汜反目再陷战火。跟着天子的车驾向东，看一次归京为何步步成险。",
      place: "徐州 · 长安 · 华阴 · 弘农",
    },
    {
      index: 37,
      group: "court-in-xudu",
      context: "第14回 · 迎帝都许",
      title: "迁都许县与徐州失守",
      summary:
        "献帝回到的洛阳已是废墟。曹操迎驾、迁都并掌握朝政，又把徐州的刘备与吕布推入一连串试探。",
      place: "洛阳 · 许都 · 徐州 · 小沛",
    },
    {
      index: 38,
      group: "sunce-jiangdong",
      context: "第15回 · 孙策定江东",
      title: "孙策渡江与江东立足",
      summary:
        "刘备屈身小沛，孙策却用父亲留下的玉玺换来渡江的机会。沿长江向江东展开，看他如何凭战阵、用人与守信站稳脚跟。",
      place: "小沛 · 寿春 · 牛渚 · 神亭 · 会稽",
    },
    {
      index: 39,
      group: "arrow-and-wancheng",
      context: "第16回 · 徐州与宛城",
      title: "一箭解围与宛城惊变",
      summary:
        "吕布用辕门一箭暂时平息战事，却止不住婚约、夺马和疑心造成的新裂痕。镜头再转宛城，曹操也将为疏忽付出代价。",
      place: "小沛 · 徐州 · 许都 · 宛城",
    },
    {
      index: 40,
      group: "shouchun-and-grain",
      context: "第17回 · 讨袁术与再征张绣",
      title: "七路来兵与寿春粮危",
      summary:
        "袁术称帝后七路攻徐州，却先被内应瓦解。曹操合兵围寿春，又陷缺粮；战场从淮南重新转向南阳。",
      place: "寿春 · 徐州 · 小沛 · 宛城",
    },
    {
      index: 41,
      group: "jiaxu-and-xiaopei",
      context: "第18回 · 再征张绣与东征吕布",
      title: "贾诩料敌与小沛告急",
      summary:
        "贾诩把曹操的虚实看得透彻，同一支追兵先败后胜。曹操退回许都后，先图吕布的计划又因密信外泄，把小沛推上前线。",
      place: "宛城 · 许都 · 小沛 · 徐州",
    },
    {
      index: 42,
      group: "xiapi-fall",
      context: "第19回 · 吕布败亡",
      title: "下邳水围与白门楼",
      summary:
        "刘备再失小沛，陈登父子趁曹操东来接连调动吕布。退到下邳后，外援、守城与军心一齐失衡，故事走向白门楼。",
      place: "小沛 · 徐州 · 下邳 · 白门楼",
    },
    {
      index: 43,
      group: "xutian-hidden-edict",
      context: "第20回 · 许都暗潮",
      title: "许田射猎与衣带密诏",
      summary:
        "吕布败亡后，刘备随曹操入许都，被献帝认作皇叔。一次许田射猎让朝廷权势的失衡无可遮掩，密诏于是从宫中缝入衣带。",
      place: "白门楼 · 许都 · 许田",
    },
    {
      index: 44,
      group: "heroes-and-xuzhou",
      context: "第21回 · 刘备脱身许都",
      title: "煮酒论英雄与再归徐州",
      summary:
        "刘备才在密诏上署名，便被曹操请去煮酒论英雄。一声惊雷掩住心事，袁术北走的消息又给了他离开许都的机会。",
      place: "许都 · 徐州 · 寿春",
    },
    {
      index: 45,
      group: "letters-and-feints",
      context: "第22回 · 袁曹对峙",
      title: "陈琳檄文与关张擒将",
      summary:
        "刘备借郑玄书信向袁绍求助，河北兵锋与陈琳檄文一同指向曹操。曹操却把虚实分在两处：北面相持，徐州先用旗号试探。",
      place: "徐州 · 冀州 · 黎阳 · 许都",
    },
    {
      index: 46,
      group: "voices-and-poison",
      context: "第23回 · 招降与密谋败露",
      title: "祢衡江头与吉平药计",
      summary:
        "曹操暂缓东征，先招降张绣，再以名士出使荆州。祢衡辗转终死江夏，许都的衣带密谋也因一场梦、一碗药和一次告发走向败露。",
      place: "许都 · 荆州 · 江夏",
    },
    {
      index: 47,
      group: "xuzhou-scattered",
      context: "第24回 · 徐州再败",
      title: "宫门余痛与徐州离散",
      summary:
        "衣带诏事发，许都迎来清算。曹操转兵东征，刘备求袁绍援助不得，夜袭反中伏，兄弟家眷再度分散，关羽独守下邳。",
      place: "许都 · 小沛 · 青州 · 冀州 · 下邳",
    },
    {
      index: 48,
      group: "tushan-and-baima",
      context: "第25回 · 关羽暂留曹营",
      title: "土山三约与白马解围",
      summary:
        "关羽被引离下邳，进退无路时仍惦记刘备与二位嫂嫂。土山三约使他暂留曹营，白马战场却又把他的忠义与刘备的安危绑在一起。",
      place: "下邳 · 土山 · 许都 · 白马",
    },
    {
      index: 49,
      group: "yanjin-and-farewell",
      context: "第26回 · 关羽辞曹寻兄",
      title: "延津再战与挂印封金",
      summary:
        "白马的军功让刘备在袁营受疑，延津又添文丑之死。直到孙乾与刘备的书信陆续到来，关羽才真正握住寻兄的方向。",
      place: "河北袁营 · 延津 · 汝南 · 许都",
    },
    {
      index: 50,
      group: "five-gates-journey",
      context: "第27回 · 关羽北行",
      title: "五关寻兄与黄河渡口",
      summary:
        "曹操选择守信送行，关羽却没有通行文凭。沿小说所写的五处关隘前进，看敌意、相助与迟来的消息怎样改变他的路。",
      place: "许都 · 东岭关 · 洛阳 · 荥阳 · 滑州",
    },
    {
      index: 51,
      group: "gucheng-reunion",
      context: "第28回 · 刘关张重聚",
      title: "古城释疑与故人重聚",
      summary:
        "放行公文接连赶到，张飞却未必相信关羽的选择。古城一通鼓之后，寻找刘备仍有波折，直到河北、卧牛山的几条人物线重新汇合。",
      place: "汝南 · 古城 · 河北 · 卧牛山",
    },
    {
      index: 52,
      group: "jiangdong-inheritance",
      context: "第29回 · 孙权继江东",
      title: "江东易主与鲁肃夜谈",
      summary:
        "孙策正想以江东强兵争天下，一场狩猎却留下致命伤患。于吉风波之后，江东从兄长的锐气转向孙权的用人，鲁肃也带来了更长远的谋划。",
      place: "吴郡 · 江东 · 许都",
    },
    {
      index: 53,
      group: "guandu-wuchao",
      context: "第30回 · 官渡之战",
      title: "官渡相持与乌巢夜火",
      summary:
        "官渡先比兵势，继而比工事、粮道和消息。曹操粮将尽时，许攸从袁营来投，一把乌巢之火改变了这场相持。",
      place: "官渡 · 乌巢 · 黄河",
    },
    {
      index: 54,
      group: "cangting-and-jingzhou",
      context: "第31回 · 官渡之后",
      title: "仓亭追战与荆州落脚",
      summary:
        "官渡败后，袁绍还想挽回局面，却把田丰也失去了。曹操在仓亭再胜，刘备想趁北方战事袭许都，自己却又失去汝南，最终转向荆州。",
      place: "河北 · 仓亭 · 汝南 · 汉水 · 荆州",
    },
    {
      index: 55,
      group: "yuan-brothers-and-ye",
      context: "第32回 · 曹操取冀州",
      title: "袁氏争位与漳水围城",
      summary:
        "袁绍临终未能说清继承安排，兄弟与谋臣各立门户。曹操由急攻转为等变，再借求援回到河北，最终把战局推到邺城的漳水之畔。",
      place: "黎阳 · 冀州 · 邺城 · 漳河",
    },
    {
      index: 56,
      group: "north-and-guojia",
      context: "第33回 · 曹操平定北方",
      title: "北方收局与郭嘉遗书",
      summary:
        "邺城之后，曹操逐步压缩袁氏的生路，也在用人与征战中显出矛盾。白狼山一战把二袁推往辽东，郭嘉最后的谋划却是劝他不要再追。",
      place: "邺城 · 河北 · 白狼山 · 柳城 · 辽东",
    },
    {
      index: 57,
      group: "jingzhou-and-tanxi",
      context: "第34回 · 刘备寄居荆州",
      title: "荆州暗流与的卢檀溪",
      summary:
        "故事一面接北方班师，一面回看刘备寄居荆州的数年。从江夏得马到新野安顿，从屏后密语到襄阳赴宴，的卢最终把他带到檀溪西岸。",
      place: "邺城 · 江夏 · 新野 · 襄阳 · 檀溪",
    },
    {
      index: 58,
      group: "shuijing-and-shanfu",
      context: "第35回 · 刘备寻访谋士",
      title: "水镜庄问贤与新野得士",
      summary:
        "檀溪西岸的逃亡，把刘备带到牧童与隐士面前。水镜的话指出缺的不是勇将，到了新野，一位自称单福的人又用的卢来试他的心。",
      place: "檀溪 · 南漳 · 新野 · 樊城",
    },
    {
      index: 59,
      group: "xushu-and-zhuge",
      context: "第36回 · 徐庶荐诸葛",
      title: "破阵取樊与走马荐贤",
      summary:
        "单福帮刘备破曹仁、取樊城，曹操这才得知他就是徐庶。一封仿写家书使新得的军师不得不走，临别折返，却为刘备指出隆中的方向。",
      place: "新野 · 樊城 · 许都 · 隆中",
    },
    {
      index: 60,
      group: "visits-before-the-meeting",
      context: "第37回 · 隆中访贤",
      title: "风雪访贤与两度未遇",
      summary:
        "徐庶到了许昌，才发现家书背后的代价。刘备则沿着荐贤之语走向隆中：两次没有见到孔明，却不断遇见他的朋友与家人。",
      place: "许昌 · 新野 · 隆中",
    },
    {
      index: 61,
      group: "longzhong-plan-and-jiangdong",
      context: "第38回 · 隆中对与江东战事",
      title: "隆中定策与江东报仇",
      summary:
        "第三次到草庐，刘备终于与孔明谈到天下出路。镜头随后回到江东：孙权一面纳士与应对内变，一面准备再攻黄祖。",
      place: "隆中 · 新野 · 江东 · 江夏",
    },
    {
      index: 62,
      group: "jiangxia-and-bowang",
      context: "第39回 · 江夏与博望",
      title: "江夏求生与博望用兵",
      summary:
        "黄祖战败后，甘宁的旧恩与凌统的父仇仍待化解。荆州另一边，刘琦求得外任之策；孔明则借博望一战，让仍有疑心的关张听见自己的号令。",
      place: "江夏 · 江东 · 荆州 · 新野 · 博望坡",
    },
    {
      index: 0,
      group: "jingzhou-letter",
      context: "第40回 · 荆州易主与火烧新野",
      title: "荆州风起",
      summary:
        "博望之后，曹操决定亲自南征。刘表病逝带来继位之争，一封降书使刘备猝知荆州已变；退往樊城前，孔明又在新野布下一场火与水的伏击。",
      place: "新野 · 许昌 · 荆州 · 襄阳 · 宛城",
    },
    {
      index: 1,
      group: "changban-flight",
      context: "第41回 · 携民南撤与当阳长坂",
      title: "长坂惊雷",
      summary:
        "新野不能再守，刘备退樊城、过襄阳，却始终不愿抛下百姓。曹操占荆襄后轻骑急追，缓慢南行的队伍终于在当阳被冲散，赵云折返寻找家眷。",
      place: "樊城 · 襄阳 · 江陵方向 · 当阳 · 长坂",
    },
    {
      index: 63,
      group: "changban-bridge-and-hanjin",
      context: "第42回 · 汉津脱险与联吴前夕",
      title: "桥头退兵与汉津接应",
      summary:
        "赵云过桥后，张飞独自挡住追兵，却又因拆桥露出虚实。刘备转向汉津，靠关羽、刘琦与孔明的接应暂获喘息；一位江东来客把下一条出路带到眼前。",
      place: "长坂 · 汉津 · 夏口 · 江夏 · 江陵 · 柴桑",
    },
    {
      index: 2,
      context: "第四十三至五十回 · 赤壁",
      title: "江东议盟与赤壁余波",
      summary: "既有赤壁概览与原文入口",
      place: "柴桑 · 赤壁 · 华容",
      overview: true,
      coveredChapters: [43, 44, 45, 46, 47, 48, 49, 50],
    },
    {
      index: 64,
      group: "chaisang-debate-and-alliance",
      context: "第43回 · 联吴抗曹的争论",
      title: "舌战群儒与联吴试探",
      summary:
        "孔明抵柴桑时，曹操檄文已经把战与降的问题摆上江东议席。文士的问难、孙权的迟疑与鲁肃的坚持交织在一起，联盟仍要靠一次次说服才能成形。",
      place: "柴桑",
    },
    {
      index: 65,
      group: "zhouyu-decides-to-fight",
      context: "第44回 · 周瑜定策",
      title: "公瑾定战与同盟暗流",
      summary:
        "周瑜赶回柴桑，各方都想先争取他的态度。孔明用二乔之说相激，周瑜则以军情说服孙权决战；两位谋士相助之外，彼此的戒心也开始显露。",
      place: "柴桑 · 三江口方向",
    },
    {
      index: 66,
      group: "sanjiang-and-jianggan",
      context: "第45回 · 三江口与群英会",
      title: "三江初战与群英反间",
      summary:
        "水陆大军已临江对峙，盟军内部却仍互相试探。一次未成行的劫粮、一次险宴和三江口初战之后，周瑜把蒋干的旧友来访变成一场反间局。",
      place: "三江口 · 樊口 · 江北水寨",
    },
    {
      index: 67,
      group: "borrowed-arrows-and-bitter-ruse",
      context: "第46回 · 借箭与苦肉计",
      title: "江雾借箭与黄盖苦肉",
      summary:
        "孔明看穿反间，周瑜又以限期造箭相难。借来的船与一场浓雾使军令状变成借箭奇谋；两人暗合火攻之后，黄盖愿承受真伤，替下一步诈降铺路。",
      place: "江边联军营 · 曹营水寨",
    },
    {
      index: 68,
      group: "kanze-and-linked-ships",
      context: "第47回 · 诈降书与连环计",
      title: "阚泽说曹与凤雏连环",
      summary:
        "黄盖的伤与降书，还需阚泽临机应答才能让曹操信服。蔡氏奸细继续传回假消息，蒋干又把庞统引到北岸，一条令战船安稳的建议正把火攻所需的条件接齐。",
      place: "南岸联军营 · 江北曹营",
    },
    {
      index: 69,
      group: "cao-river-feast-and-chains",
      context: "第48回 · 锁船试军与风向隐忧",
      title: "横槊江宴与连舟隐忧",
      summary:
        "拦下庞统的是徐庶，他求得脱身办法。曹操则在江上宴饮、赋诗、试连环船，自信已得渡江之法；程昱提醒的火攻风险，最终又把周瑜的心事引到风上。",
      place: "江北曹营 · 赤壁江面 · 联军山头",
    },
    {
      index: 70,
      group: "east-wind-and-red-cliffs-fire",
      context: "第49回 · 七星坛与赤壁火攻",
      title: "东南风起与赤壁纵火",
      summary:
        "周瑜的心事被孔明点破：火船与连环都已备好，只缺能把火送去的风。祭坛、接船、伏兵与诈降书同时推进，最后由黄盖把漫天烈火带到曹寨。",
      place: "南屏山 · 三江口 · 夏口一带 · 赤壁",
    },
    {
      index: 71,
      group: "huarong-retreat-and-release",
      context: "第50回 · 赤壁余波与华容道",
      title: "败走华容与关羽释曹",
      summary:
        "火光里的黄盖获救，曹操却从江边一路奔进雨泥与伏兵。三次自信的笑声之后，最后一关来到华容：关羽的军令与旧恩，都已没有退让的余地。",
      place: "赤壁 · 乌林 · 彝陵一带 · 华容道 · 南郡 · 夏口",
    },
    {
      index: 72,
      group: "nanjun-siege-and-shared-victory",
      context: "第51回 · 南郡争夺",
      title: "南郡争城与一气公瑾",
      summary:
        "关羽暂获宽免，赤壁盟友却为战后城池起了争执。周瑜攻南郡、救甘宁，又受曹仁伏击；两边各算一步时，孔明把第三种结果摆上了城头。",
      place: "夏口一带 · 油江口 · 南郡 · 彝陵",
    },
    {
      index: 73,
      group: "jingzhou-talks-and-guiyang",
      context: "第52回 · 荆南立足",
      title: "荆州争论与子龙桂阳",
      summary:
        "鲁肃努力把争城留在谈判桌上，孔明则借刘琦的身份缓下索地。马良提出向荆南积粮立足，零陵的诈降、桂阳的结义与拒婚，又让赵云面对另一种攻守。",
      place: "荆州 · 零陵 · 桂阳",
    },
    {
      index: 74,
      group: "changsha-loyalty-and-hefei-loss",
      context: "第53回 · 荆南平定与合肥战事",
      title: "长沙相让与合肥失利",
      summary:
        "荆南最后两郡，一处因城中反变而下，一处因两位武将互相容让而转局。镜头再到合肥，孙权的轻敌与张辽的戒备相对；回到荆州时，刘琦病亡又令旧约到了眼前。",
      place: "武陵 · 长沙 · 合肥 · 南徐 · 荆州",
    },
    {
      index: 75,
      group: "ganlu-marriage-and-hidden-guards",
      context: "第54回 · 南徐招亲",
      title: "甘露相亲与锦囊护行",
      summary:
        "刘琦不在，鲁肃再讨荆州，却带回一纸取西川后再交的借约。周瑜于是借婚事设局，孔明却让赵云带三囊护刘备渡江，把暗计先摆到城中众人面前。",
      place: "荆州 · 柴桑 · 南徐 · 甘露寺",
    },
    {
      index: 76,
      group: "sunlady-chooses-the-return",
      context: "第55回 · 离吴归荆州",
      title: "夫人护归与二气公瑾",
      summary:
        "成亲不是谋局的终点，周瑜又想以富贵把刘备软留江东。第二个锦囊催动归心，第三个则把决定交到孙夫人面前：追兵到来时，她选择亲自护送丈夫归去。",
      place: "南徐 · 柴桑方向 · 江岸渡处",
    },
    {
      index: 77,
      group: "tongque-feast-and-borrowed-road",
      context: "第56回 · 铜雀台与再议荆州",
      title: "铜雀宴射与假途之谋",
      summary:
        "追击失败后，孙刘仍不能公开决裂，曹操也想借两家矛盾取利。铜雀台的竞射宴与荆州的索地谈话交替出现，周瑜最后以代取西川为名，再试一次借路取城。",
      place: "荆州 · 柴桑 · 邺城 · 公安",
    },
    {
      index: 78,
      group: "zhouyu-farewell-pangtong-arrival",
      context: "第57回 · 柴桑吊丧与西凉变局",
      title: "公瑾身后与凤雏出仕",
      summary:
        "周瑜的壮志止于巴丘，遗书仍把接任之人留给江东。孔明吊丧时再遇庞统，凤雏却先后受冷落，直到耒阳理事才显其才；北方一封召令，又把马腾父子引入另一场险局。",
      place: "巴丘 · 柴桑 · 江东 · 耒阳 · 荆州 · 许昌",
    },
    {
      index: 79,
      group: "machao-rises-tongguan-flight",
      context: "第58回 · 西凉兴兵与潼关",
      title: "孟起兴兵与潼关险渡",
      summary:
        "曹操想趁刘备西顾攻江东，孔明却借一封联结西凉的书信牵住他。马超闻父弟遇害而起兵，长安与潼关相继失守；曹操几度险脱，双方又把决胜之处推向河岸。",
      place: "荆州 · 西凉 · 长安 · 潼关 · 渭河",
    },
    {
      index: 80,
      group: "tiger-duel-and-smeared-letter",
      context: "第59回 · 渭水反间与入川前局",
      title: "虎侯恶战与抹书离间",
      summary:
        "勇战仍难使一方立刻屈服，河岸营垒与假和谈便成了另一种兵器。曹操用旧交闲谈和一封涂改书，把马超韩遂的共同战线拆开；西凉战局一变，汉中与西川也被惊动。",
      place: "渭河 · 长安 · 汉中 · 益州",
    },
    {
      index: 81,
      group: "zhangsong-map-and-entry-to-shu",
      context: "第60回 · 图谋西川与入蜀",
      title: "张松献图与两刘相会",
      summary:
        "张松为解张鲁之危出使，却带着自画的西川图另寻能用之人。许都的轻慢与荆州的厚礼形成反差，外交求援逐渐转成献图内应；真正入川后，刘备又要面对义理与夺地的选择。",
      place: "成都 · 许都 · 荆州 · 涪城",
    },
    {
      index: 82,
      group: "river-rescue-and-ruxu-letter",
      context: "第61回 · 入川后与濡须之战",
      title: "截江护幼，濡须退曹",
      summary:
        "刘备不许席间杀刘璋，东边却有人要以阿斗换荆州。看赵云张飞怎样把人接回，再看孙权如何借营垒、江水和一封信结束濡须相持。",
      place: "涪城—荆州江面—濡须",
    },
    {
      index: 83,
      group: "fuguan-seizure-and-luocheng-rivalry",
      context: "第62回 · 入川由客转争",
      title: "取涪关，黄魏争功",
      summary:
        "刘备要兵粮未获满足，庞统建议借辞归夺关。张松一封挽留信泄密，使同宗宴饮转为公开对抗；黄忠魏延的争功，又给雒城前线添了变数。",
      place: "葭萌—成都—涪关—雒城",
    },
    {
      index: 84,
      group: "fallen-phoenix-and-yanyan-release",
      context: "第63回 · 落凤与援川",
      title: "落凤之后，义释严颜",
      summary:
        "彭羕阻下水患，刘备军却在两路进兵中失去庞统。孔明把荆州交给关羽，带援军入川；张飞在巴郡，要学会怎样把一位不肯降的守将变成同行者。",
      place: "涪关—落凤坡—荆州—巴郡",
    },
    {
      index: 85,
      group: "luocheng-trap-and-machao-exile",
      context: "第64回 · 雒城与陇右两线",
      title: "金雁桥计，陇右失路",
      summary:
        "严颜引张飞连过关隘，赵云孔明也到雒城。张任被诱过桥，成都再无近障；另一边马超在陇右因降杀与复仇陷入连环反击，最后投往汉中。",
      place: "巴郡—雒城—冀城—汉中",
    },
    {
      index: 86,
      group: "jiameng-duel-and-yizhou-settlement",
      context: "第65回 · 葭萌解围与益州归并",
      title: "葭萌夜战，成都易主",
      summary:
        "马超来救刘璋，却与张飞在葭萌连战至夜。孔明从汉中主从关系入手，李恢再来说降；成都的结局，最终还要落到刘璋、百姓和新政的选择上。",
      place: "汉中—绵竹—葭萌—成都—荆州",
    },
    {
      index: 87,
      group: "single-blade-meeting-and-empress-fu",
      context: "第66回 · 荆州交涉与许都宫变",
      title: "单刀赴会，宫墙悲声",
      summary:
        "诸葛瑾为三郡往返，最终无地可交。鲁肃邀关羽江边赴会，本想席间定局，却被刀与接应打断；镜头转入许都，伏后一封密信又将无力的帝室推到绝境。",
      place: "成都—荆州—陆口—许都",
    },
    {
      index: 88,
      group: "hanzhong-conquest-and-xiaoyaojin",
      context: "第67回 · 汉中与合肥两线",
      title: "汉中归曹，逍遥津惊变",
      summary:
        "曹操攻汉中，先受险路和夜袭之挫，再借假退、离间取得张鲁与庞德。西川怕下一箭指向自己，便促吴攻合肥；江边一座断桥，忽然成了孙权的生死关口。",
      place: "阳平关—南郑—巴中—江东—合肥",
    },
    {
      index: 89,
      group: "hundred-riders-and-zuoci-miracles",
      context: "第68回 · 濡须攻守与魏王宫神异",
      title: "百骑夜袭，左慈戏曹",
      summary:
        "濡须阵前，甘宁用一百骑破营，也用一支箭解开凌统父仇。守江有胜也有覆舟和牺牲；曹操回朝进爵魏王后，左慈的神异故事忽把权势推入另一种不安。",
      place: "濡须—许昌—邺城",
    },
    {
      index: 90,
      group: "guanlu-divinations-and-xudu-uprising",
      context: "第69回 · 神卜回叙与五臣举事",
      title: "管辂知机，许都夜火",
      summary:
        "左慈风波后，许芝向曹操讲起管辂的许多奇事。神卜似乎预见火灾，真正点燃许都的却是五名汉臣的密谋；王必一次叩门，又把他们的计划暴露在援军赶到之前。",
      place: "邺城—许都—汉中—巴西",
    },
    {
      index: 91,
      group: "wakou-maneuvers-and-tiandang-grain",
      context: "第70回 · 巴西反击与汉中进取",
      title: "智取瓦口，老将夺粮",
      summary:
        "张飞先以假醉空帐诱张郃下山，又靠归乡百姓找到瓦口后路。张郃转攻葭萌，迎来的黄忠严颜也被当作老弱；他们却把连退的营地，变成夺粮的诱饵。",
      place: "阆中—三寨—瓦口—葭萌—天荡",
    },
    {
      index: 92,
      group: "dingjun-heights-and-hanshui-rescue",
      context: "第71回 · 定军山与汉水之战",
      title: "定军夺势，汉水虎威",
      summary:
        "法正随黄忠去定军山，赵云另领接应。双方先以擒将换将相激，再争一座能俯看敌营的对山；斩夏侯渊之后，夺粮却又使黄忠陷围，约定的午时成了救命关口。",
      place: "葭萌—蓝田途经—定军山—汉水",
    },
    {
      index: 93,
      group: "hanzhong-doubt-and-chicken-ribs",
      context: "第72回 · 汉水争夺与斜谷撤军",
      title: "疑兵取汉中，鸡肋动归心",
      summary:
        "徐晃不听王平谏而渡水败，王平转归刘备。孔明随后用夜鼓、空营和多路断粮，让曹军一退再退；斜谷一碗鸡汤里的鸡肋，又引出杨修才智与权势的旧账。",
      place: "汉水—南郑—阳平—斜谷",
    },
    {
      index: 94,
      group: "hanzhong-crown-and-xiangyang-advance",
      context: "第73回 · 称汉中王与襄樊出兵",
      title: "汉中王立，襄樊风起",
      summary:
        "汉中既定，刘备在沔阳进位，关羽却因五虎并列起争。曹吴暗议夹攻，关羽又拒婚得罪孙权；襄阳虽一鼓而下，江边烽火能否保住他身后的荆州？",
      place: "汉中—成都—江东—荆州—襄樊",
    },
    {
      index: 95,
      group: "pangde-coffin-and-seven-armies-flood",
      context: "第74回 · 襄樊救援与大水",
      title: "抬榇决战，秋水没七军",
      summary:
        "庞德带棺出征，先要向曹操证明忠心，再与关羽久战互认劲敌。于禁猜忌压住先锋，七军转屯低谷；秋雨涨江之夜，勇力和军令都得面对水势。",
      place: "曹营—樊城—罾口川",
    },
    {
      index: 96,
      group: "healing-arm-and-white-robed-crossing",
      context: "第75回 · 樊前养伤与江陵失守",
      title: "棋枰疗臂，白衣渡江",
      summary:
        "华佗来治右臂，关羽仍想取樊进许都。北边曹操求吴夹击，东边吕蒙陆逊正利用他的放心，把沿江准备变成无人能报警的空防。",
      place: "樊城—许都—建业—陆口—荆州—公安",
    },
    {
      index: 97,
      group: "mianshui-relief-and-maicheng-isolation",
      context: "第76回 · 荆州失守后与麦城求援",
      title: "沔水破围，麦城孤守",
      summary:
        "傅士仁说动糜芳，徐晃又以假旗和绕后连破关军。北撤才知荆州、公安、南郡俱失，关羽不仅断了粮路，还留不住听见家人平安的军心；麦城附近的援军，能不能来？",
      place: "南郡—沔水—樊城—荆州道—麦城—上庸",
    },
    {
      index: 98,
      group: "linju-capture-and-yuquan-memory",
      context: "第77回 · 关羽遇害与三方回响",
      title: "临沮折戟，玉泉余响",
      summary:
        "麦城北门看似留了出路，临沮山道却已布下套索。关羽父子遇害后，小说让玉泉山、吴军宴席和洛阳木匣都响起余声；而成都收到的消息，仍比战局慢了一步。",
      place: "麦城—临沮—玉泉—荆州—洛阳—成都",
    },
    {
      index: 99,
      group: "huatuo-lost-book-and-cao-last-orders",
      context: "第78回 · 两地悼亡与曹氏继承",
      title: "青囊成灰，魏王遗命",
      summary:
        "成都因关羽发丧，孔明劝刘备先看吴魏相互算计。洛阳的曹操却在惊惧头风中疑华佗欲害，医者与医书同遭毁弃；临终的家事交代之后，邺城又要立新的魏王。",
      place: "成都—洛阳—邺城",
    },
    {
      index: 100,
      group: "caozhi-poems-and-liufeng-sentence",
      context: "第79回 · 曹氏兄弟与上庸失守",
      title: "同根诗泣，刘封伏法",
      summary:
        "贾逵用两句礼法化开曹彰来兵的疑心，曹植却要用诗保命。另一边刘备追究不救关羽，孟达转归魏，刘封既不肯降敌，也没能躲过父亲的怒责。",
      place: "邺城—成都—上庸—襄阳—房陵",
    },
    {
      index: 101,
      group: "coerced-abdication-and-han-succession",
      context: "第80回 · 魏汉两次登位",
      title: "受禅台前，成都继汉",
      summary:
        "百官把祥瑞和退位绑在一起，献帝却明说图谶虚妄。诏书、谦辞与受禅台层层铺好，曹丕终于称帝；成都误闻汉帝遇害，刘备又被推向继汉之位。",
      place: "许昌—繁阳—洛阳—成都",
    },
    {
      index: 102,
      group: "zhangfei-falls-before-eastern-march",
      context: "第81回 · 伐吴议定与张飞遇害",
      title: "阆中惊变，白甲东征",
      summary:
        "赵云劝先魏后吴，张飞却以桃园之誓促成东征。刘备已经警告他酒后鞭人又留左右危险，限期做白旗白甲的暴令仍把范疆张达逼入了杀将之谋。",
      place: "成都—阆中—青城来使—东征军营",
    },
    {
      index: 103,
      group: "wu-vassal-crown-and-yidu-skirmishes",
      context: "第82回 · 求和与宜都战事",
      title: "吴受魏封，宜都初捷",
      summary:
        "诸葛瑾在白帝城再求和，刘备仍不肯回兵。孙权遂向魏称臣受吴王封，却没换来曹丕出兵；前线孙桓朱然迎蜀，关兴张苞初战互相救护，刘备也开始轻看老将。",
      place: "白帝—许都—江东—秭归—宜都—夷陵",
    },
    {
      index: 104,
      group: "xiaoting-revenge-and-luxun-command",
      context: "第83回 · 蜀军连胜与陆逊守势",
      title: "猇亭得仇，书生受命",
      summary:
        "黄忠不服老，孤进后中箭身亡。刘备在猇亭得到多名仇人，仍不愿和；东吴则把指挥权交给众将不服的陆逊。一个急求战，一个要等敌营先变。",
      place: "夷陵—猇亭—江东—沿江林营",
    },
    {
      index: 105,
      group: "burning-camps-and-stone-array",
      context: "第84回 · 猇亭大败至白帝退守",
      title: "火断连营，石阵止追",
      summary:
        "陆逊识破吴班弱营，等到蜀军疲而防疏才出手。火起两岸，刘备从马鞍山一路退向白帝；将士的阵亡、赵云的接应和鱼腹浦的神异石阵，共同构成败退的末段。",
      place: "猇亭—马鞍山—白帝—鱼腹浦",
    },
    {
      index: 106,
      group: "yongan-last-trust-and-five-fronts",
      context: "第85回 · 败后托孤与蜀汉继承",
      title: "永安托孤，五路未合",
      summary:
        "刘备把黄权归魏之责揽回自己身上，也在永安病榻把幼主托给孔明。新君继位，曹丕欲五路进蜀，成都只见相府闭门，却不知道四处部署已先动。",
      place: "白帝永安—濡须—成都—蜀汉边关",
    },
    {
      index: 107,
      group: "dengzhi-alliance-and-xusheng-river-ruse",
      context: "第86回 · 吴蜀通好与魏再攻吴",
      title: "唇齿重修，江岸疑城",
      summary:
        "邓芝从油鼎刀列之间走上吴殿，用共同利害重接吴蜀。张温返礼又遇秦宓天辩；曹丕闻两国通好再来南征，徐盛却先用芦人假城与江面风浪挫其信心。",
      place: "建业—成都—魏朝—南徐—广陵—淮河",
    },
    {
      index: 108,
      group: "southern-expedition-first-capture",
      context: "第87回 · 南征缘起与攻心",
      title: "南征起行，第一次放归",
      summary:
        "永昌受围，孔明亲征南中。三路叛军先在猜忌中瓦解，吕凯的地图和马谡的攻心之论，才把战场从一时胜负推向能否长久安定。",
      place: "成都—永昌—南中山路",
    },
    {
      index: 109,
      group: "lushui-second-third-captures",
      context: "第88回 · 渡泸水与识诈降",
      title: "泸水与粮道，再擒三纵",
      summary:
        "孟获把船留在南岸，想让酷热和泸水替自己挡住蜀军。马岱却从下游断粮，放归士兵的恩怨又回到营中；第二次放行，更把诈降的路也算了进去。",
      place: "泸水两岸—沙口—夹山谷",
    },
    {
      index: 110,
      group: "xierhe-fourth-tulong-fifth-captures",
      context: "第89回 · 四擒五纵与南中异闻",
      title: "西洱诱敌，秃龙寻路",
      summary:
        "西洱河上架起竹桥，孔明却主动撤营，把孟获引向更窄的退路。第四次放归之后，战场转入秃龙洞的山险与毒泉传说，帮助蜀军走出去的仍是当地人。",
      place: "西洱河—秃龙洞—万安溪",
    },
    {
      index: 111,
      group: "silver-cave-seventh-capture-southern-settlement",
      context: "第90回 · 祝融、藤甲与南征收束",
      title: "三江破关，七擒归心",
      summary:
        "孟获退回银坑，祝融出战、木鹿驱兽、藤甲入援，战法接连变化。孔明最后赢得归服，却也在盘蛇谷流泪：攻心的愿望与惨烈的代价，在这一回并存。",
      place: "三江城—银坑洞—盘蛇谷—泸水",
    },
    {
      index: 112,
      group: "lushui-memorial-and-northern-expedition",
      context: "第91回 · 南征返朝与出师表",
      title: "祭泸水，上表北行",
      summary:
        "回程泸水的祭礼，替南征补上一场哀悼；魏国换主与司马懿遭罢，又给北伐打开机会。读《出师表》时，地图把成都留守与汉中出征放回各自的位置。",
      place: "泸水—成都—雍凉—汉中",
    },
    {
      index: 113,
      group: "fengming-veteran-and-three-city-ruse",
      context: "第92回 · 初出北伐与姜维初现",
      title: "凤鸣老将，三城相援之局",
      summary:
        "魏延提奇袭长安，孔明选择陇右大道。赵云先胜后困，年轻将领接他出围；围南安的战事随后变成三城援救与假消息的较量，唯独天水有一人看出了破绽。",
      place: "沔县—凤鸣山—南安—安定—天水",
    },
    {
      index: 114,
      group: "jiangwei-joins-wanglang-debate-night-ruse",
      context: "第93回 · 姜维归蜀与祁山对阵",
      title: "天水得姜维，祁山夜中计",
      summary:
        "姜维两次挫蜀，孔明改从母亲、粮道和君臣疑心下手，让他无路可归。天水得后，王朗阵前论天命，夜间两军又各猜对方会怎样偷营。",
      place: "天水—冀城—上邽—祁山",
    },
    {
      index: 115,
      group: "snow-iron-chariots-mengda-sima-return",
      context: "第94回 · 羌援与司马懿复起",
      title: "雪中破车，新城争时",
      summary:
        "郭淮借羌兵袭后，铁车让关兴张苞一度受挫；孔明借雪地隐蔽破车，却没能让孟达理解另一场战争里的时间。司马懿复起，先争新城，再赴长安。",
      place: "祁山—西平关方向—宛城—新城—长安",
    },
    {
      index: 116,
      group: "jieting-lost-empty-city-retreat",
      context: "第95回 · 失街亭与空城退军",
      title: "街亭断路，西城疑琴",
      summary:
        "街亭不是一座可有可无的小寨，而是蜀军粮路与归路的咽喉。马谡上山、王平争水，失守后孔明的每一步都在争取撤离时间；西城琴声只是其中最险的一步。",
      place: "街亭—列柳城—西城—箕谷—汉中",
    },
    {
      index: 117,
      group: "masu-accountability-and-shiting-ruse",
      context: "第96回 · 街亭善后与石亭之战",
      title: "汉中问责，石亭反间",
      summary:
        "退回汉中后，赵云不受赏、马谡受军法，孔明也请自贬。东线的周鲂则用假降诱曹休深入，贾逵忠告被拒后仍救主帅；同一回继续追问谁值得信、谁该承担判断之失。",
      place: "汉中—成都—陈仓—石亭—武昌",
    },
    {
      index: 118,
      group: "second-memorial-chencang-jiangwei-letter",
      context: "第97回 · 第二次出师与陈仓攻防",
      title: "再上表，陈仓未破",
      summary:
        "石亭的胜负送来再战机会，赵云之死却使汉中宴席变成哀悼。第二篇出师表讲等待的代价，郝昭守陈仓又让孔明的急进遇到真正难题，姜维只好另设书信之局。",
      place: "汉中—成都—陈仓—斜谷—祁山",
    },
    {
      index: 119,
      group: "wangshuang-falls-chencang-surprise-wu-emperor",
      context: "第98回 · 退军斩王双与再袭陈仓",
      title: "先退再取，陈仓换局",
      summary:
        "司马懿看见蜀军真正的难处是粮路，孔明也承认一场胜仗不能替代军粮。退军斩王双后，吴国称帝带来新的盟约讨论；郝昭病重，又让陈仓出现短暂的空隙。",
      place: "祁山—陈仓—汉中—武昌—散关",
    },
    {
      index: 120,
      group: "two-commandery-victory-autumn-rain-invasion",
      context: "第99回 · 祁山得地与魏军入蜀",
      title: "两郡先得，秋雨止兵",
      summary:
        "武都阴平的争夺先赢在抢到时间，张苞追敌受伤却给胜利留下阴影。孔明连退诱追再胜，最终因病回成都；次年魏军反攻，又与蜀军一起被秋雨改变了节奏。",
      place: "武都—阴平—祁山—成都—陈仓",
    },
    {
      index: 121,
      group: "qishan-camps-array-and-increasing-hearths",
      context: "第100回 · 再出祁山与流言召还",
      title: "两谷夺势，增灶退军",
      summary:
        "孔明不追雨中归军，转走两谷夺祁山；司马识破方向，曹真却被赌约绊住。正面布阵赢了也不能防住后方流言，退路上的灶数，又成了最后一道疑兵。",
      place: "箕谷—斜谷—祁山—渭滨—成都",
    },
    {
      index: 122,
      group: "longshang-carts-hundred-days-mumen",
      context: "第101回 · 割麦、轮换与木门伏击",
      title: "陇上疑车，百日守信",
      summary:
        "查清流言后，孔明用百日轮换照顾将士，也用几辆相似小车掩护陇上割麦。战场的信任换来士气，后方的假急报却再次迫他班师，追兵张郃终入木门。",
      place: "成都—祁山—卤城—上邽—木门",
    },
    {
      index: 123,
      group: "weishui-defeat-wooden-ox-grain-ruse",
      context: "第102回 · 第六次出师与运粮之争",
      title: "渭桥失利，木牛争粮",
      summary:
        "三年休整后，关兴之死又使出师失一臂。北原渭桥的多路突击被司马看穿，孔明转向联盟和粮运；木牛流马既为久战解题，也成了引对手仿制的饵。",
      place: "成都—北原—渭桥—上方谷—剑阁",
    },
    {
      index: 124,
      group: "shangfang-rain-wuzhang-lamps",
      context: "第103回 · 上方谷与五丈原",
      title: "谷雨未竟，五丈灯微",
      summary:
        "司马丢盔脱追，东吴援战又因泄密而退。孔明能诱他入上方谷，却不能挡住骤雨；五丈原的长期对峙里，真正消耗主帅的还有事事亲为与难以放下的托付。",
      place: "渭水—合肥—上方谷—五丈原",
    },
    {
      index: 125,
      group: "wuzhang-last-orders-wooden-image-retreat",
      context: "第104回 · 孔明身后与退军",
      title: "秋风遗令，木像护归",
      summary:
        "孔明没有把灯灭归罪魏延，仍安排迎敌、传书、继任和退军。身后木像让司马再一次迟疑，但大军的难题并未随追兵离开：魏延与杨仪的权力冲突正在归路上爆发。",
      place: "五丈原—蜀军归路—长安",
    },
    {
      index: 126,
      group: "weiyan-last-struggle-chengdu-mourning-wei-palaces",
      context: "第105回 · 魏延之死与蜀汉善后",
      title: "归路内争，忠武归山",
      summary:
        "魏延杨仪互奏对方反叛，丧车被断路，成都也不得不作判断。锦囊终结了魏延的争夺，却不能终结杨仪的不平；三国表面罢兵，魏廷的宫室与长生欲望又耗损民力。",
      place: "汉中—成都—定军山—建业—洛阳",
    },
    {
      index: 127,
      group: "xiangping-campaign-sima-feigned-illness",
      context: "第106回 · 辽东征讨与魏廷辅政",
      title: "襄平雨围，病榻藏锋",
      summary:
        "辽东想学渭水固守，司马懿却越过坚垒直指襄平；同样遇雨，粮势不同，选择也不同。回朝受托幼主之后，兵权与名位渐分，真正的较量转入一张假病榻。",
      place: "襄平—洛阳—高平陵",
    },
    {
      index: 128,
      group: "gaoping-power-seizure-jiangwei-niutou",
      context: "第107回 · 高平陵政变与姜维出兵",
      title: "洛水易权，麴山失援",
      summary:
        "司马据洛阳，曹爽在权印与富家翁的想象间放弃抵抗。夏侯霸由惧祸奔蜀，给姜维带来新机会和新敌人线索；麴山的孤城，却很快重演粮道与水源之困。",
      place: "洛阳—雍州—成都—麴山—牛头山",
    },
    {
      index: 129,
      group: "dongxing-snow-zhugeke-banquet",
      context: "第108回 · 司马继权与吴国主幼",
      title: "东兴踏雪，新城失算",
      summary:
        "司马师接父权，孙亮承吴位，新一轮边战在雪中开始。丁奉轻装夺东兴得胜，诸葛恪却把胜势带到久攻新城，耗损军心后又用威权自保，最终走进自己的宴席。",
      place: "阳平关—洛阳—建业—东兴—合肥新城",
    },
    {
      index: 130,
      group: "tielong-spring-guohuai-arrow-caofang-deposed",
      context: "第109回 · 铁笼山与曹芳被废",
      title: "铁笼困敌，魏廷易主",
      summary:
        "姜维把粮道变成诱饵，将司马昭困在铁笼山；羌援却被魏军反用。战场归来的司马兄弟继续专权，曹芳的密诏未能改变朝局，反而引来废立。",
      place: "汉中—陇右—铁笼山—洛阳",
    },
    {
      index: 131,
      group: "wenyang-lejia-simashi-death-taoxi-didao",
      context: "第110回 · 淮南战事与洮西之战",
      title: "乐嘉孤骑，洮水进退",
      summary:
        "文鸯夜入魏营，却等不到父亲接应。司马师病亡后司马昭接掌权力，姜维乘隙出兵洮西；水边大胜之后，继续围城是否仍是好选择？",
      place: "寿春—乐嘉—许昌—洛阳—洮水—狄道",
    },
    {
      index: 132,
      group: "dengai-duangu-zhugedan-huainan-revolt",
      context: "第111回 · 段谷败退与诸葛诞起兵",
      title: "段谷失机，淮南拒命",
      summary:
        "邓艾与姜维都看见蜀军可进的五个理由，区别在谁先占住山川与粮路。段谷兵败后，叙事转到淮南：贾充的一次试探，使诸葛诞与司马昭彻底决裂。",
      place: "祁山—南安—段谷—汉中—洛阳—寿春",
    },
    {
      index: 133,
      group: "shouchun-siege-yuquan-changcheng-stalemate",
      context: "第112回 · 寿春之围与姜维取长城",
      title: "寿春粮尽，长城相持",
      summary:
        "寿春有粮、有援，却在一次次失配中成为孤城。与此同时，姜维想趁魏军东去夺关中粮储；谯周关于民力的警告，与城下越来越急的攻势彼此映照。",
      place: "寿春—安丰—汉中—长城—渭水",
    },
    {
      index: 134,
      group: "sunxiu-dingfeng-sunchen-qishan-array",
      context: "第113回 · 孙休诛孙綝与祁山再战",
      title: "吴宫除权，祁山斗阵",
      summary:
        "邓艾不追退军，吴宫却又迎来一次废立。孙休借丁奉除孙綝后提醒蜀国共防魏；姜维出祁山斗阵取胜，最后拦住他的竟是一道来自成都的诏书。",
      place: "长城—建业—祁山—渭南—成都",
    },
    {
      index: 135,
      group: "caomao-south-gate-wangguan-grain-trap",
      context: "第114回 · 曹髦之死与姜维粮车反计",
      title: "南阙弑君，弃粮争胜",
      summary:
        "姜维从胜势中回朝，曹髦却在受制中决意一搏。魏廷弑君传到蜀中，又成北伐理由；一次假降与反计，最终留下赢了伏击却损了粮路的复杂结果。",
      place: "祁山—成都—洛阳—斜谷—汉中",
    },
    {
      index: 136,
      group: "taoyang-recall-dazhong-farming-wei-plan",
      context: "第115回 · 洮阳兵败与魏筹伐蜀",
      title: "洮阳失将，沓中避祸",
      summary:
        "姜维再出却失夏侯霸，扳回祁山局势时又被召归。沓中屯田既为军粮，也为避黄皓；当主将远离中枢，魏军已在筹划从几条路同时进蜀。",
      place: "洮阳—祁山—成都—沓中—洛阳",
    },
    {
      index: 137,
      group: "three-roads-hanzhong-fuqian-dingjun-yinping",
      context: "第116回 · 钟会入汉中与姜维回援",
      title: "汉中失关，阴平争路",
      summary:
        "魏分两面：钟会破汉中，邓艾缠沓中。姜维的急报被黄皓压下，守将既等不到应援，又面对内部分歧；阳平一失，主将能否及时赶回剑阁成为最后关节。",
      place: "斜谷—汉中—阳平关—定军山—沓中—阴平—剑阁",
    },
    {
      index: 138,
      group: "yinping-mountain-jiangyou-mianzhu-fall",
      context: "第117回 · 邓艾偷渡与诸葛瞻父子",
      title: "阴平越险，绵竹最后一战",
      summary:
        "剑阁关前原来是董厥援军，正面得守，成都后路却被低估。邓艾从阴平绝险深入，抢江油、逼绵竹；诸葛瞻父子临危出战，挡住的已是直逼都城的一支奇兵。",
      place: "剑阁—阴平—江油—涪城—绵竹—成都",
    },
    {
      index: 139,
      group: "chengdu-surrender-jiangwei-zhonghui-rivalry",
      context: "第118回 · 蜀汉降魏与钟邓猜忌",
      title: "成都纳降，二士争功",
      summary:
        "绵竹失后，成都在迁逃、投吴、降魏之间争论。刘禅选择出降，剑阁仍有战意的姜维改以降将身份谋复国；钟会与邓艾的功名竞争，给了他最后一处缝隙。",
      place: "成都—雒城—剑阁—绵竹—洛阳—长安",
    },
    {
      index: 140,
      group: "zhonghui-jiangwei-collapse-jin-abdication",
      context: "第119回 · 钟姜事败与晋代魏",
      title: "成都计败，魏晋易代",
      summary:
        "姜维借钟会反司马求复汉，钟会却控制不了被囚将领与营外军心。二士争功终成同亡；刘禅被迁洛阳，司马氏则照着曹魏受汉禅的旧式完成又一次易代。",
      place: "成都—绵竹—洛阳—建宁",
    },
    {
      index: 141,
      group: "yanghu-duyu-wangjun-wu-unification",
      context: "第120回 · 孙皓失政与晋灭吴",
      title: "楼船东下，三分归一",
      summary:
        "最后一回跨十余年，从孙皓即位写到楼船破锁。羊祜陆抗隔江相敬，杜预王濬继起进军，吴廷却在劝谏被拒与苛役中耗尽支持。三国归一，仍留下人们各自的得失。",
      place: "建业—武昌—襄阳—江陵—长江—牛渚—洛阳",
    },
  ];
  let resume = null;
  try {
    const saved = JSON.parse(
      localStorage.getItem("sanguo-story-guide-progress-v1") || "null",
    );
    const group = window.SANGUO_STORY_SCENES?.groups.find(
      (g) =>
        g.id === saved?.group &&
        g.guide?.steps.some((step) => step.unit === saved?.unit),
    );
    const step = group?.guide.steps.find((step) => step.unit === saved?.unit);
    const index = Number.isInteger(group?.guide.storyIndex)
      ? group.guide.storyIndex
      : group?.passage?.startsWith("chibi-")
        ? Number(group.passage.split("-")[1]) - 1
        : -1;
    if (step && STORY_ENTRIES[index])
      resume = {
        index,
        unit: step.unit,
        title: group.guide.title,
        scene: step.title,
      };
  } catch {}
  $("#story-library-resume").innerHTML = resume
    ? `<button class="story-library-resume" data-library-resume="${resume.index}" data-library-unit="${esc(resume.unit)}"><b>继续上次阅读 →</b><span>${esc(resume.title)} · ${esc(resume.scene)}</span></button>`
    : "";
  const fullyGuidedChapters = new Set(
    (window.SANGUO_STORY_SCENES?.groups || [])
      .filter((group) => group.fullChapter && group.guide?.steps?.length)
      .map((group) => group.chapter),
  );
  $("#story-library-items").innerHTML = cards
    .filter(
      (card) =>
        !card.overview ||
        !card.coveredChapters?.length ||
        !card.coveredChapters.every((chapter) =>
          fullyGuidedChapters.has(chapter),
        ),
    )
    .map((card) => {
      const group = window.SANGUO_STORY_SCENES?.groups.find(
        (g) => g.id === card.group,
      );
      const badge = card.overview
        ? "故事简介 · 原文可读"
        : group?.guide?.steps?.length
          ? `${group.guide.steps.length} 幕 · 地图故事`
          : "导读暂未载入 · 可读原文";
      return `<button class="story-library-card" data-library-story="${card.index}" data-library-group="${card.group}" data-library-era="${eraOfYear(STORY_ENTRIES[card.index]?.year || 208).id}"><span class="library-card-meta">${esc(card.context)} <em>${esc(badge)}</em></span><b>${esc(card.title)}</b><span>${esc(card.summary)}</span><small>${esc(card.place)} <i>→</i></small></button>`;
    })
    .join("");
  window.AtlasExperience?.filterLibrary();
  if (!library.open) library.showModal();
  library.querySelector("[data-library-close]").focus();
}
$("#btn-stories").addEventListener("click", openStoryLibrary);
$("#btn-story-library-home").addEventListener("click", openStoryLibrary);
library.addEventListener("click", (e) => {
  if (e.target.closest("[data-library-close]")) {
    library.close();
    return;
  }
  const resume = e.target.closest("[data-library-resume]");
  if (resume) {
    library.close();
    startStory(Number(resume.dataset.libraryResume));
    window.AtlasGuide?.select(resume.dataset.libraryUnit);
    return;
  }
  const card = e.target.closest("[data-library-story]");
  if (card) {
    library.close();
    window.AtlasGuide?.reset();
    startStory(Number(card.dataset.libraryStory));
    return;
  }
  if (e.target.closest("[data-library-book]")) {
    library.close();
    window.AtlasReader?.open({ chapter: 1, full: true });
  }
});

function drawStoryRoute() {
  storyLayer.clearLayers();
  $("#story-map-note").hidden = storyIndex === null;
  if (storyIndex === null) return;
  if (window.AtlasGuide?.active()) {
    window.AtlasGuide.draw();
    return;
  }
  const steps =
      storyIndex < CHIBI_STORY.length
        ? CHIBI_STORY.slice(0, storyIndex + 1)
        : [STORY_ENTRIES[storyIndex]],
    points = steps.map((s) => locLL(locById.get(s.loc)));
  if (points.length > 1)
    L.polyline(points, {
      pane: "story",
      color: "#a85a43",
      weight: 1.6,
      dashArray: "5 7",
      opacity: 0.75,
      className: "story-route",
      interactive: false,
    }).addTo(storyLayer);
  steps.forEach((s, i) =>
    L.marker(locLL(locById.get(s.loc)), {
      pane: "story",
      icon: L.divIcon({
        className: "",
        html: `<span class="story-waypoint ${i === storyIndex ? "active" : ""}">${i + 1}</span>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      }),
    })
      .on("click", () =>
        startStory(storyIndex < CHIBI_STORY.length ? i : storyIndex),
      )
      .addTo(storyLayer),
  );
  $("#story-map-note").textContent = "虚线连接故事地点 · 非考证行军路线";
}

function startStory(index = 0) {
  window.AtlasExperience?.leaveHome();
  document.body.classList.add("story-active");
  stopPlay();
  if (storyIndex !== index) window.AtlasGuide?.reset();
  storyIndex = Math.max(0, Math.min(STORY_ENTRIES.length - 1, index));
  state.year = STORY_ENTRIES[storyIndex].year || 208;
  state.mode = "window";
  state.activeEra = null;
  state.selectedLoc = null;
  state.fig = null;
  $("#year-slider").value = state.year;
  document.querySelector('input[name="tmode"][value="window"]').checked = true;
  switchTab("place");
  $("#place-empty").hidden = true;
  $("#place-detail").hidden = true;
  $("#story-view").hidden = false;
  renderStory();
  updateAll();
  drawStoryRoute();
  const loc = locById.get(STORY_ENTRIES[storyIndex].loc);
  if (mqMobile.matches) sheetOpen(true);
  if (window.AtlasGuide?.active()) {
    window.AtlasGuide.queueFocus();
    $("#tab-place").scrollTop = 0;
    syncHash();
    return;
  }
  const storyZoom = mqMobile.matches ? 6.3 : 6.4;
  const target = mapFocusTarget(locLL(loc), storyZoom);
  storyMapMoving = true;
  map.once("moveend", () => {
    storyMapMoving = false;
  });
  map.flyTo(target, storyZoom, {
    animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    duration: 1.1,
  });
  $("#tab-place").scrollTop = 0;
  syncHash();
}

document.addEventListener("atlas-story-ready", () => {
  if (storyIndex !== null) renderStory();
});
function storyUnitGuide(passage) {
  const units = window.AtlasStoryIndex?.forPassage(passage) || [];
  if (!units.length) return "";
  return `<details class="story-unit-guide"><summary>沿着情节看地点 <span>${units.length} 场</span></summary>${units.map((u) => `<button data-read-unit="${esc(u.id)}"><b>${esc(u.title)}</b><small>${esc(u.focus ? locById.get(u.focus).name : "原文未明示地点")}</small></button>`).join("")}</details>`;
}
function renderStory() {
  if (storyIndex === null) return;
  if (window.AtlasGuide?.active() && window.AtlasGuide.render($("#story-view")))
    return;
  window.AtlasGuide?.leave();
  if (storyIndex >= CHIBI_STORY.length) {
    const entry = STORY_ENTRIES[storyIndex];
    const chapter = entry.chapter || 1;
    $("#story-view").innerHTML =
      `<header class="story-heading"><button class="story-back" data-story-exit>← ${AtlasNavigation.storyBackLabel()}</button><h2>${esc(entry.title)}</h2></header><article class="story-content"><p>${esc(entry.body)}</p><p>地图导读暂未载入，可以先打开第 ${chapter} 回原文。</p><button class="story-read-original" data-read-chapter="${chapter}">打开第 ${chapter} 回原文 ↗</button><button class="story-detail-link" data-story-directory>查看故事目录 →</button></article>`;
    return;
  }
  const s = CHIBI_STORY[storyIndex],
    loc = locById.get(s.loc);
  const ev =
    (byLoc.get(s.loc) || []).find(
      (e) => e.year === 208 && e.title.includes(s.match),
    ) || (byLoc.get(s.loc) || []).find((e) => e.year === 208);
  $("#story-view").innerHTML =
    `<header class="story-heading"><button class="story-back" data-story-exit>← ${AtlasNavigation.storyBackLabel()}</button><div class="eyebrow">CHAPTER III / THE RED CLIFFS</div><h2>赤壁纪事</h2><p>建安十三年，沿着一江烽火，<br>走进改变天下走向的六个瞬间。</p><div class="story-progress">${CHIBI_STORY.map((_, i) => `<button data-story-step="${i}" aria-label="第${i + 1}节：${esc(CHIBI_STORY[i].title)}" class="${i <= storyIndex ? "visited" : ""} ${i === storyIndex ? "active" : ""}"></button>`).join("")}</div></header>
  <article class="story-content"><button class="story-read-original" data-read-passage="chibi-${String(storyIndex + 1).padStart(2, "0")}">原文 · 注释与延伸 <span>↗</span></button><div class="story-number">0${storyIndex + 1} / 06 · 公元 208 年</div><h3>${s.title}</h3><div class="story-location">${s.tag}</div><p>${s.body}</p>${storyUnitGuide(`chibi-${String(storyIndex + 1).padStart(2, "0")}`)}<div class="story-figures">${s.figures.map((f) => `<button class="fig-chip" data-fig="${f}">${f}</button>`).join("")}</div><div class="story-source">${ev ? esc(ev.chapters.join("；")) : "据《三国演义》相关回目"}<br>小说叙事 · 地点近似。华容义释、借箭等情节含文学演绎。</div><div class="story-nav"><button data-story-step="${storyIndex - 1}" ${storyIndex === 0 ? "disabled" : ""}>← 上一节</button>${storyIndex < 5 ? `<button data-story-step="${storyIndex + 1}">下一节 →</button>` : "<button data-story-exit>纸本地图 →</button>"}</div><button class="story-detail-link" data-story-location="${s.loc}">读${esc(loc.name)}的全部大事 ↗</button></article>`;
}

function exitStory({ home = false } = {}) {
  const homeYear =
    storyIndex !== null ? STORY_ENTRIES[storyIndex]?.year || 208 : 208;
  window.AtlasGuide?.leave();
  document.body.classList.remove("story-active");
  storyIndex = null;
  storyLayer.clearLayers();
  $("#story-view").hidden = true;
  $("#story-map-note").hidden = true;
  if (!state.selectedLoc) $("#place-empty").hidden = false;
  if (!home) refreshMarkers();
  if (home) {
    state.selectedLoc = null;
    state.fig = null;
    state.year = homeYear;
    state.mode = "upto";
    state.activeEra = null;
    $("#year-slider").value = homeYear;
    document.querySelector('input[name="tmode"][value="upto"]').checked = true;
    $("#place-detail").hidden = true;
    $("#place-empty").hidden = false;
    switchTab("place");
    updateAll();
    map.flyTo([33, 112], mqMobile.matches ? 4.8 : 5.8, {
      animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
      duration: 1,
    });
    if (mqMobile.matches) sheetOpen(false);
  }
}

function setFilters(open) {
  $("#filter-panel").hidden = !open;
  $("#btn-filters").setAttribute("aria-expanded", String(open));
}
$("#btn-filters").addEventListener("click", () =>
  setFilters($("#filter-panel").hidden),
);
$("#filter-close").addEventListener("click", () => setFilters(false));
$("#btn-story").addEventListener("click", () => {
  if (currentEra().id === "chibi" && state.year === 208) startStory(0);
  else {
    switchTab("timeline");
    if (mqMobile.matches) sheetOpen(true);
  }
});
$("#mobile-story").addEventListener("click", openEraGuide);
$("#btn-home").addEventListener("click", () => {
  showEraOverview();
  updateAll();
});
$("#toggle-territory").addEventListener("change", (e) => {
  terrVisible = e.target.checked;
  refreshTerritory();
  refreshFactionKey();
  syncHash();
});
$("#toggle-labels").addEventListener("change", (e) => {
  labelsVisible = e.target.checked;
  refreshCityLabels();
  syncHash();
});
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-story-directory]")) {
    openStoryLibrary();
    return;
  }
  const step = e.target.closest("[data-story-step]");
  if (step) {
    startStory(Number(step.dataset.storyStep));
    return;
  }
  if (e.target.closest("[data-story-exit]")) {
    const steps = history.state?.storyLibrarySteps;
    if (steps && steps < history.length && e.target.closest("header")) {
      history.go(-steps);
      return;
    }
    exitStory({ home: true });
    return;
  }
  const detail = e.target.closest("[data-story-location]");
  if (detail) {
    exitStory();
    selectLocation(detail.dataset.storyLocation, { pan: true });
    return;
  }
  const journey = e.target.closest("[data-journey]");
  if (journey) {
    if (journey.dataset.journey === "chibi") startStory(0);
    else {
      exitStory();
      toggleEra(journey.dataset.journey);
      switchTab("timeline");
      if (mqMobile.matches) sheetOpen(true);
    }
  }
  if (!e.target.closest("#filter-panel") && !e.target.closest("#btn-filters"))
    setFilters(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setFilters(false);
});
let mapLayoutFrame = null;
function scheduleMapLayout() {
  if (mapLayoutFrame !== null) return;
  mapLayoutFrame = requestAnimationFrame(() => {
    mapLayoutFrame = null;
    refreshCityLabels();
  });
}
map.on("zoomstart", () => {
  mapZooming = true;
});
map.on("zoomend", () => {
  mapZooming = false;
  refreshMarkers();
  scheduleMapLayout();
});
map.on("moveend", scheduleMapLayout);
map.on("dragstart", () => {
  if (state.playing) stopPlay();
});
map.on("popupopen", () => document.body.classList.add("map-choosing-place"));
map.on("popupclose", () =>
  document.body.classList.remove("map-choosing-place"),
);

/* ─────────── 启动 ─────────── */

/* 1) 先从 URL hash 恢复状态（刷新 / 分享链接可还原画面） */
const initialHash = AtlasNavigation.initialHash;
let bootTarget = null; // { loc? , fig? }
(function restoreFromHash() {
  try {
    const p = new URLSearchParams(initialHash.replace(/^#/, ""));
    const m = p.get("m");
    if (m && ["upto", "window", "era", "all"].includes(m)) state.mode = m;
    const y = parseInt(p.get("y"), 10);
    if (Number.isFinite(y))
      state.year = Math.min(YEAR_MAX, Math.max(YEAR_MIN, y));
    const eId = p.get("e");
    if (eId && ERAS.some((x) => x.id === eId) && state.mode === "era")
      state.activeEra = eId;
    if (state.mode !== "era") state.activeEra = null;
    const t = p.get("t");
    if (["place", "timeline", "chapters", "figure"].includes(t)) state.tab = t;
    const iStr = p.get("i");
    if (iStr !== null)
      state.imps = new Set(
        [...iStr].filter((c) => "123".includes(c)).map(Number),
      );
    const bm = p.get("b");
    if (bm && BASEMAPS[bm]) {
      state.basemap = bm;
      try {
        localStorage.setItem("sanguo-basemap", bm);
      } catch (_) {}
    } else {
      try {
        const saved = localStorage.getItem("sanguo-basemap");
        if (
          localStorage.getItem("sanguo-atlas-edition") === "1" &&
          saved &&
          BASEMAPS[saved]
        )
          state.basemap = saved;
      } catch (_) {}
    }
    if (p.get("v") === "0") {
      terrVisible = false;
      $("#toggle-territory").checked = false;
    }
    if (p.get("labels") === "0") {
      labelsVisible = false;
      $("#toggle-labels").checked = false;
    }
    const l = p.get("l");
    const f = p.get("f");
    if (f && figEvents.has(f)) state.fig = f;
    if (l && locById.has(l)) {
      state.selectedLoc = l;
      if (!t || t === "place") bootTarget = { loc: l };
      if (t === "figure" && f && figEvents.has(f)) bootTarget = { fig: f };
    } // 地点优先归位地点頁籤
    else if (f && figEvents.has(f) && (!t || t === "figure"))
      bootTarget = { fig: f };
  } catch (_) {
    /* 异常 hash 直接忽略 */
  }
})();

/* 2) 控件与恢复后的状态对齐 */
buildBasemapBar();
applyBasemap(state.basemap);
$("#basemap-bar").addEventListener("click", (e) => {
  const btn = e.target.closest(".bm-btn");
  if (btn) applyBasemap(btn.dataset.bm);
});
$("#year-slider").value = state.year;
document.querySelectorAll('input[name="tmode"]').forEach((r) => {
  r.checked = r.value === state.mode;
});
for (const n of [1, 2, 3]) $(`#imp-${n}`).checked = state.imps.has(n);

/* 3) 首次渲染与目标定位 */
syncLayerHeights();
setTimeout(syncLayerHeights, 350); // 字体加载后页签条高度可能微变
buildEraBar();
buildDensity();
buildFactionBar();
updateAll();
switchTab(state.tab);
if (bootTarget?.loc) {
  const loc = locById.get(bootTarget.loc);
  map.setView(locLL(loc), Math.max(map.getZoom(), 7), { animate: false });
  selectLocation(bootTarget.loc, { pan: true });
} else if (bootTarget?.fig) {
  openFigure(bootTarget.fig);
}
console.log(
  `[三国沙盘] ${DATA.stats.eventCount} 事件 / ${DATA.stats.locationCount} 地点 / ${figEvents.size} 人物 已就绪`,
);

if (typeof ResizeObserver !== "undefined") {
  const layerResizeObserver = new ResizeObserver(syncLayerHeights);
  layerResizeObserver.observe(document.getElementById("time-console"));
  layerResizeObserver.observe(document.getElementById("sidebar-tabs"));
}

const storyParam = new URLSearchParams(initialHash.slice(1)).get("s");
if (storyParam !== null && /^\d+$/.test(storyParam))
  startStory(Number(storyParam));
