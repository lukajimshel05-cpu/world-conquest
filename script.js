window.onerror = function (msg, src, line) {
  var m = document.getElementById("lobbyMsg");
  if (m) m.textContent = "⚠ JS error: " + msg + " (line " + line + ")";
};

// თუ HTML-ში რომელიმე ელემენტი აკლია, კოდი არ გაჩერდება
var _stub = {
  addEventListener: function () {},
  classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } },
  style: {}, value: "", textContent: "", innerHTML: ""
};

/* =====================================================
   გარჩევადობა: DL = უჯრის ზომა გრადუსებში
   0.5 = ძველი (მსუბუქი), 0.25 = ორჯერ უფრო დეტალური
   ===================================================== */
var DL = 0.25;
var K = 0.5 / DL;          // გარჩევადობის კოეფიციენტი (1 = ძველი)
var KK = K * K;            // ფართობის კოეფიციენტი
var COLS = Math.round(360 / DL), ROWS = Math.round(142 / DL), LON0 = -180, LAT1 = 84;
var CELL = 2 / K, SS = 2, REACH = Math.round(5 * K), TICK_MS = 300;
var NAVY_SPEED = Math.round(3 * K), MAX_FLEETS = 36;
var ZMAX = 16;
var N = COLS * ROWS;
var NSIDES = 4;
var SIDE_NAME = ["Neutral", "SIDE A", "SIDE B", "SIDE C", "SIDE D"];
var SIDE_COL = ["#888888", "#4ea0f5", "#f05a5a", "#3fcf6a", "#f0b030"];
var SIDE_HUE = [40, 212, 2, 135, 42];
var CUSTOM_KEY = "mw_custom_v2";
var TOPO_URLS = [
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json",
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
];

/* =====================================================
   რეკლამა (რედაქტორის ველების განბლოკვა)
   ADS_ENABLED = false  → რეკლამის გარეშე
   ===================================================== */
var ADS_ENABLED = true;
var AD_SECONDS = 5;
var EDIT_FIELDS = ["edPop", "edGdp", "edArmy", "edTech", "edMsl", "edRange", "edAdef"];

/* =====================================================
   აქ ჩასვი შენი რეკლამის ქსელის (SDK) გამოძახება.
   თუ ეს ფუნქცია არსებობს, დემო რეკლამა აღარ გამოჩნდება.
   onReward() გამოიძახე, როცა მომხმარებელმა რეკლამა ნახა;
   onFail() — თუ დახურა ან რეკლამა ვერ ჩაიტვირთა.

   მაგალითი (Google AdSense for Games, adBreak) — მხოლოდ
   საკუთარ საიტზე და დამტკიცების შემდეგ:

   window.MW_showRewardedAd = function (onReward, onFail) {
     adBreak({
       type: "reward", name: "unlock-edit",
       beforeReward: function (showAdFn) { showAdFn(); },
       adViewed: onReward,
       adDismissed: onFail,
       adBreakDone: function (info) { if (info.breakStatus !== "viewed") onFail(); }
     });
   };
   ===================================================== */

/* =====================================================
   ქვეყნების მონაცემები: [მოსახლეობა მლნ, მშპ მლრდ $]
   (მიახლოებითი, ~2023; თამაშშივე შეგიძლია შეცვალო: ✎ EDIT)
   ===================================================== */
var DATA = {
  "United States of America": [335, 27400], "China": [1412, 17800], "India": [1428, 3550],
  "Russia": [144, 2020], "Japan": [124, 4210], "Germany": [84, 4450],
  "United Kingdom": [68, 3340], "France": [68, 3030], "Italy": [59, 2250],
  "Canada": [40, 2140], "Brazil": [216, 2170], "South Korea": [52, 1710],
  "Australia": [26, 1720], "Mexico": [128, 1790], "Spain": [48, 1580],
  "Indonesia": [277, 1370], "Turkey": [85, 1110], "Netherlands": [17.6, 1120],
  "Saudi Arabia": [36, 1070], "Switzerland": [8.8, 885], "Poland": [37, 810],
  "Taiwan": [23.5, 755], "Belgium": [11.7, 630], "Argentina": [46, 640],
  "Sweden": [10.5, 590], "Ireland": [5.3, 550], "Austria": [9.1, 516],
  "Israel": [9.8, 510], "Thailand": [72, 510], "United Arab Emirates": [9.4, 510],
  "Norway": [5.5, 485], "Bangladesh": [171, 437], "Vietnam": [99, 430],
  "Malaysia": [34, 400], "Iran": [89, 400], "Egypt": [112, 400],
  "Nigeria": [224, 360], "Denmark": [5.9, 405], "South Africa": [60, 380],
  "Philippines": [117, 437], "Colombia": [52, 363], "Pakistan": [240, 340],
  "Chile": [19.6, 335], "Finland": [5.5, 300], "Romania": [19, 350],
  "Czechia": [10.9, 330], "Portugal": [10.3, 290], "New Zealand": [5.2, 250],
  "Greece": [10.4, 240], "Peru": [34, 267], "Iraq": [45, 250],
  "Kazakhstan": [20, 260], "Algeria": [45, 240], "Ukraine": [37, 180],
  "Hungary": [9.6, 210], "Kuwait": [4.3, 164], "Morocco": [37.8, 144],
  "Ethiopia": [126, 156], "Kenya": [55, 108], "Ecuador": [18, 120],
  "Dominican Rep.": [11.3, 120], "Guatemala": [17.6, 102], "Oman": [4.6, 105],
  "Slovakia": [5.4, 127], "Qatar": [2.7, 213], "Cuba": [11, 107],
  "Venezuela": [28.8, 100], "Belarus": [9.2, 72], "Uzbekistan": [36, 90],
  "Bulgaria": [6.4, 100], "Serbia": [6.7, 75], "Croatia": [3.9, 82],
  "Lithuania": [2.8, 79], "Slovenia": [2.1, 68], "Tanzania": [67, 79],
  "Ghana": [34, 76], "Côte d'Ivoire": [28, 79], "Dem. Rep. Congo": [102, 66],
  "Angola": [36, 84], "Sri Lanka": [22, 84], "Myanmar": [54, 65],
  "Uruguay": [3.4, 77], "Panama": [4.4, 83], "Costa Rica": [5.2, 86],
  "Luxembourg": [0.66, 85], "Libya": [6.9, 50], "Latvia": [1.9, 43],
  "Estonia": [1.4, 41], "Tunisia": [12, 48], "Jordan": [11.3, 51],
  "Uganda": [48, 49], "Lebanon": [5.5, 18], "Cameroon": [28, 48],
  "Bolivia": [12.4, 45], "Paraguay": [6.8, 42], "Zambia": [20.6, 28],
  "Azerbaijan": [10.4, 72], "Turkmenistan": [6.5, 55], "Georgia": [3.7, 30.5],
  "Armenia": [2.8, 24], "Syria": [22, 20], "Yemen": [34, 21],
  "Afghanistan": [41, 15], "Nepal": [30, 40], "Cambodia": [16.9, 31],
  "Laos": [7.5, 15], "Mongolia": [3.4, 19], "North Korea": [26, 18],
  "Senegal": [17.7, 31], "Mozambique": [33, 20], "Madagascar": [30, 16],
  "Zimbabwe": [16.3, 35], "Botswana": [2.6, 20], "Namibia": [2.6, 12],
  "Gabon": [2.4, 20], "Eq. Guinea": [1.7, 12], "Congo": [6, 15],
  "Sudan": [48, 30], "S. Sudan": [11, 5], "Somalia": [18, 10],
  "Chad": [18, 13], "Niger": [27, 17], "Mali": [23, 20],
  "Burkina Faso": [23, 20], "Mauritania": [4.9, 10], "Guinea": [14, 21],
  "Sierra Leone": [8.6, 4], "Liberia": [5.3, 4], "Togo": [9, 9],
  "Benin": [13.7, 19], "Malawi": [20.9, 13], "Rwanda": [14, 14],
  "Burundi": [13, 3], "Eritrea": [3.7, 2.5], "Djibouti": [1.1, 3.5],
  "Central African Rep.": [5.7, 2.6], "Lesotho": [2.3, 2], "eSwatini": [1.2, 4.7],
  "Gambia": [2.7, 2.3], "Guinea-Bissau": [2.1, 1.9], "W. Sahara": [0.6, 1],
  "Honduras": [10.5, 34], "El Salvador": [6.3, 34], "Nicaragua": [7, 17],
  "Haiti": [11.7, 20], "Jamaica": [2.8, 19], "Trinidad and Tobago": [1.4, 28],
  "Guyana": [0.8, 16], "Suriname": [0.6, 3.5], "Belize": [0.4, 3],
  "Moldova": [2.6, 17], "Albania": [2.8, 23], "North Macedonia": [1.8, 14],
  "Bosnia and Herz.": [3.2, 28], "Montenegro": [0.62, 7], "Kosovo": [1.8, 10],
  "Iceland": [0.38, 31], "Cyprus": [1.3, 32], "Kyrgyzstan": [7, 12],
  "Tajikistan": [10, 12], "Bhutan": [0.78, 2.9], "Brunei": [0.45, 15],
  "Papua New Guinea": [10.3, 31], "Fiji": [0.93, 5.5], "Solomon Is.": [0.7, 1.6],
  "Vanuatu": [0.33, 1], "Timor-Leste": [1.4, 2], "Palestine": [5.4, 17],
  "Greenland": [0.056, 3.2], "Puerto Rico": [3.2, 117], "New Caledonia": [0.29, 10],
  "Falkland Is.": [0.003, 0.3], "Somaliland": [6, 2.5], "N. Cyprus": [0.4, 4]
};

// სამხედროობის კოეფიციენტი (ჯარი მოსახლეობასთან შედარებით)
var MIL = {
  "North Korea": 4.0, "Eritrea": 3.0, "Israel": 2.3, "Ukraine": 2.4, "Russia": 2.2,
  "South Korea": 1.8, "Iran": 1.6, "Pakistan": 1.6, "Armenia": 1.6, "Azerbaijan": 1.6,
  "United States of America": 1.5, "Turkey": 1.5, "Saudi Arabia": 1.5, "Taiwan": 1.5,
  "Greece": 1.5, "Syria": 1.5, "Vietnam": 1.4, "Poland": 1.4, "Finland": 1.4,
  "Jordan": 1.4, "Algeria": 1.4, "United Arab Emirates": 1.4, "China": 1.3, "Cuba": 1.3,
  "Egypt": 1.2, "India": 1.2, "Morocco": 1.2, "Norway": 1.2, "Kuwait": 1.2,
  "Oman": 1.2, "Qatar": 1.2
};

/* =====================================================
   მსოფლიოს სამხედრო რეიტინგი (1 = ყველაზე ძლიერი)
   (Global Firepower-ის მიახლოებით; შეცვალე რიგი სურვილისამებრ)
   ===================================================== */
var RANK = [
  "United States of America", "Russia", "China", "India", "South Korea",
  "United Kingdom", "Japan", "Turkey", "Pakistan", "Italy",
  "France", "Brazil", "Indonesia", "Germany", "Israel",
  "Iran", "Ukraine", "Spain", "Australia", "Egypt",
  "Poland", "Taiwan", "Vietnam", "Saudi Arabia", "Thailand",
  "Algeria", "Sweden", "Canada", "Greece", "Mexico",
  "Argentina", "Netherlands", "North Korea", "Nigeria", "Colombia",
  "Bangladesh", "Philippines", "Myanmar", "Finland", "Norway",
  "Romania", "Switzerland", "Denmark", "Morocco", "South Africa",
  "Iraq", "Ethiopia", "Malaysia", "Chile", "Peru",
  "United Arab Emirates", "Venezuela", "Czechia", "Portugal", "Belgium",
  "Austria", "Uzbekistan", "Kazakhstan", "Cuba", "Syria",
  "Azerbaijan", "Jordan"
];

var ALIAS = {
  unitedstates: "unitedstatesofamerica", usa: "unitedstatesofamerica",
  russianfederation: "russia", czechrepublic: "czechia", ivorycoast: "cotedivoire",
  macedonia: "northmacedonia", drcongo: "demrepcongo",
  democraticrepublicofthecongo: "demrepcongo", republicofthecongo: "congo",
  swaziland: "eswatini", burma: "myanmar", bosniaandherzegovina: "bosniaandherz",
  centralafricanrepublic: "centralafricanrep", dominicanrepublic: "dominicanrep",
  equatorialguinea: "eqguinea", southsudan: "ssudan", westernsahara: "wsahara",
  solomonislands: "solomonis", falklandislands: "falklandis", timorleste: "timorleste",
  northerncyprus: "ncyprus"
};

function norm(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
}
var LOOK = {}, LOOKMIL = {}, RANKIDX = {};
Object.keys(DATA).forEach(function (k) { LOOK[norm(k)] = DATA[k]; });
Object.keys(MIL).forEach(function (k) { LOOKMIL[norm(k)] = MIL[k]; });
RANK.forEach(function (n, i) { RANKIDX[norm(n)] = i + 1; });

// სამხედრო ძალა რეიტინგის მიხედვით (1 = 12000)
function rankPower(r) {
  if (r <= 10) return 12000 * Math.pow(0.93, r - 1);
  if (r <= 40) return 6250 * Math.pow(0.9, r - 10);
  return 265 * Math.pow(0.97, r - 40);
}

// რაკეტები: მარაგი, დაშორება (უჯრებში), საჰაერო თავდაცვა
function deriveMissiles(c) {
  c.msl0 = Math.round(Math.min(400, 4 + c.power0 * 0.02 + c.gdp * 0.01));
  c.mrange = (c.power0 >= 3000 ? 60 : (c.power0 >= 800 ? 36 : 20)) * K;
  c.adef = Math.max(0.1, Math.min(0.75, 0.15 + 0.5 * (1 - Math.exp(-c.gdppc / 25000))));
}

// მოსახლეობა → ჯარის მასა; რეიტინგი → საერთო ძალა; მშპ → ხარისხი/აღდგენა/ფლოტი
function applyStats(c) {
  var key = norm(c.name);
  if (ALIAS[key]) key = ALIAS[key];
  var d = LOOK[key], pop, gdp;
  if (d) { pop = d[0]; gdp = d[1]; }
  else { pop = Math.max(0.2, c.n0 * 0.01 / KK); gdp = pop * 3; }
  c.pop = pop;
  c.gdp = gdp;
  c.gdppc = gdp / pop * 1000;
  var techGdp = 0.5 + 0.75 * (1 - Math.exp(-c.gdppc / 30000));
  c.mil = LOOKMIL[key] || 1;
  var mpop = Math.max(25, 12 * Math.pow(pop, 0.95) * c.mil);
  var rk = RANKIDX[key] || 0;
  c.rank = rk;
  if (rk) {
    var P = rankPower(rk);
    var q = Math.max(0.6, Math.min(2.6, P / mpop));
    c.tech = q;
    c.troops0 = Math.max(25, Math.round(P / q));
    c.power0 = P;
  } else {
    var P2 = mpop * techGdp;
    c.tech = techGdp;
    if (P2 > 120) { c.troops0 = Math.round(120 / techGdp); P2 = 120; }
    else { c.troops0 = Math.round(mpop); }
    c.power0 = P2;
  }
  deriveMissiles(c);
}

// ეკონომიკიდან ავტომატური გადათვლა (რეიტინგის გარეშე)
function autoFromEconomy(c) {
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  var techGdp = 0.5 + 0.75 * (1 - Math.exp(-c.gdppc / 30000));
  var mpop = Math.max(25, 12 * Math.pow(c.pop, 0.95) * c.mil);
  c.tech = techGdp;
  c.troops0 = Math.round(mpop);
  c.power0 = c.troops0 * c.tech;
  deriveMissiles(c);
}

/* ---------- შენახული ცვლილებები ---------- */

function loadCustomAll() {
  try {
    var s = localStorage.getItem(CUSTOM_KEY);
    return s ? JSON.parse(s) : {};
  } catch (e) { return {}; }
}
function saveCustomAll(d) {
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(d)); } catch (e) {}
}
function snapDef(c) {
  return { pop: c.pop, gdp: c.gdp, troops0: c.troops0, tech: c.tech, msl0: c.msl0, mrange: c.mrange, adef: c.adef };
}
// შენახვისას დაშორება კილომეტრებშია (გარჩევადობისგან დამოუკიდებელი)
function toSaved(c) {
  return {
    pop: c.pop, gdp: c.gdp, troops0: c.troops0, tech: c.tech, msl0: c.msl0,
    rangeKm: Math.round(c.mrange * 55 / K), adef: c.adef
  };
}
function validOverride(o) {
  return o && isFinite(o.pop) && isFinite(o.gdp) && isFinite(o.troops0) &&
    isFinite(o.tech) && isFinite(o.msl0) && isFinite(o.rangeKm) && isFinite(o.adef);
}
function applyOverride(c, o) {
  c.pop = o.pop;
  c.gdp = o.gdp;
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  c.troops0 = o.troops0;
  c.tech = o.tech;
  c.msl0 = o.msl0;
  c.mrange = o.rangeKm * K / 55;
  c.adef = o.adef;
  c.power0 = c.troops0 * c.tech;
  c.edited = true;
}

function fmtPop(m) {
  if (m >= 1) return (m < 10 ? m.toFixed(1) : Math.round(m)) + "M";
  return Math.round(m * 1000) + "k";
}
function fmtGdp(b) {
  if (b >= 1000) return "$" + (b / 1000).toFixed(1) + "T";
  if (b >= 10) return "$" + Math.round(b) + "B";
  return "$" + b.toFixed(1) + "B";
}
function fmtPow(p) {
  var v = p / 120;
  return v < 10 ? v.toFixed(1) : String(Math.round(v));
}

var land = new Uint8Array(N);
var owner = new Int16Array(N);
var ownerInit = new Int16Array(N);
var stamp = new Int32Array(N), stampN = 0;
var vstamp = new Int32Array(N), vstampN = 0;
var prevArr = new Int32Array(N);
var queue = new Int32Array(N);
var sideArr = new Int8Array(512);
var threat = new Int32Array(512);
var allyCount = new Int16Array(512);
var allyMat = new Uint8Array(512 * 512);
var attMat = new Uint8Array(512 * 512);
var landList = [], countries = [], tg = [], tsrc = [];
var coastCells = [], coastOf = [];

var DR = [-1, -1, -1, 0, 0, 1, 1, 1];
var DC = [-1, 0, 1, -1, 1, -1, 0, 1];

var R8 = Math.round(8 * K);
var NEAR8 = [];
(function () {
  for (var dr = -R8; dr <= R8; dr++) {
    for (var dc = -R8; dc <= R8; dc++) {
      if (dr || dc) NEAR8.push([dr, dc]);
    }
  }
  NEAR8.sort(function (a, b) { return (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]); });
})();

var cv = document.getElementById("map");
var ctx = cv.getContext("2d");
cv.width = Math.round(COLS * CELL);
cv.height = Math.round(ROWS * CELL);
var base = document.createElement("canvas");
base.width = cv.width * SS;
base.height = cv.height * SS;
var bctx = base.getContext("2d");
var dirty = true;

var view = { z: 1, x: 0, y: 0 };
var pdrag = null;

var phase = "setup";          // setup | war | over
var tool = 1;                 // 1..4 = მხარეები, 0 = ნეიტრალური, 9 = რედაქტორი
var paused = false, speed = 1, acc = 0, lastTs = 0;
var hoverK = -1, hoverCells = [];
var flashes = [], frontList = [], pending = [];
var noFront = 0, tickCount = 0, logLines = [];
var lobbyOpen = true;
var activeSides = [false, false, false, false, false];
var edK = -1;

// ფლოტი, რაკეტები და მოკავშირეები
var fleets = [], navalFx = [], arcs = [], shots = [], rockets = [];
var fleetId = 0, bfsBudget = 3, lastAidLog = -99, lastJointLog = -99, lastMslLog = {};

// რეკლამა
var adUnlocked = {};
var adBusy = false, adTimer = null;

function el(id) { return document.getElementById(id) || _stub; }
function rawEl(id) { return document.getElementById(id); }
function setMsg(t) { el("msg").textContent = t; }
function addLog(t) {
  logLines.unshift(t);
  if (logLines.length > 40) logLines.pop();
}

function maxFleets(k) { return Math.min(4, 1 + Math.floor(countries[k].gdp / 1500)); }
function armyCap(c) { return c.troops0 * 1.5 + 20; }

/* ---------- ფერები ---------- */

function colorFor(k, s) {
  var v = (k * 7) % 18;
  if (s >= 1 && s <= NSIDES) return "hsl(" + SIDE_HUE[s] + ",72%," + (36 + v) + "%)";
  return "hsl(" + (40 + (k * 13) % 40) + ",9%," + (28 + v) + "%)";
}

function setSide(k, s) {
  countries[k].side = s;
  sideArr[k] = s;
  countries[k].color = colorFor(k, s);
  dirty = true;
}

/* ---------- რუკის ჩატვირთვა ---------- */

function decodeTopo(topo) {
  var obj = topo.objects.countries;
  var hasT = !!topo.transform;
  var sc = hasT ? topo.transform.scale : [1, 1];
  var tr = hasT ? topo.transform.translate : [0, 0];
  var arcsT = topo.arcs.map(function (arc) {
    var x = 0, y = 0;
    return arc.map(function (p) {
      if (hasT) { x += p[0]; y += p[1]; return [x * sc[0] + tr[0], y * sc[1] + tr[1]]; }
      return [p[0], p[1]];
    });
  });
  function arcPts(i) { return i >= 0 ? arcsT[i] : arcsT[~i].slice().reverse(); }
  function ring(idxs) {
    var pts = [];
    idxs.forEach(function (ai) {
      var a = arcPts(ai);
      for (var k = (pts.length ? 1 : 0); k < a.length; k++) pts.push(a[k]);
    });
    return pts;
  }
  var out = [];
  obj.geometries.forEach(function (g) {
    var rings = [];
    if (g.type === "Polygon") {
      g.arcs.forEach(function (r) { rings.push(ring(r)); });
    } else if (g.type === "MultiPolygon") {
      g.arcs.forEach(function (poly) { poly.forEach(function (r) { rings.push(ring(r)); }); });
    }
    out.push({ name: (g.properties && g.properties.name) || ("Country " + out.length), rings: rings });
  });
  return out;
}

// 180° მერიდიანის გადაკვეთის გასწორება
function unwrapRing(ring) {
  var out = [], off = 0, prev = ring[0][0];
  for (var i = 0; i < ring.length; i++) {
    var x = ring[i][0] + off;
    if (x - prev > 180) { off -= 360; x -= 360; }
    else if (x - prev < -180) { off += 360; x += 360; }
    out.push([x, ring[i][1]]);
    prev = x;
  }
  return out;
}

function wrapCopies(rings) {
  var out = [];
  rings.forEach(function (rg) {
    if (!rg.length) return;
    var u = unwrapRing(rg), mn = 1e9, mx = -1e9;
    u.forEach(function (p) {
      if (p[0] < mn) mn = p[0];
      if (p[0] > mx) mx = p[0];
    });
    out.push(u);
    if (mx > 180) out.push(u.map(function (p) { return [p[0] - 360, p[1]]; }));
    if (mn < -180) out.push(u.map(function (p) { return [p[0] + 360, p[1]]; }));
  });
  return out;
}

function rasterize(rings, k) {
  rings = wrapCopies(rings);
  var rows = {};
  rings.forEach(function (rg) {
    for (var a = 0, b = rg.length - 1; a < rg.length; b = a++) {
      var x1 = rg[b][0], y1 = rg[b][1], x2 = rg[a][0], y2 = rg[a][1];
      if (y1 === y2) continue;
      var ylo = Math.min(y1, y2), yhi = Math.max(y1, y2);
      var rMin = Math.floor((LAT1 - yhi) / DL - 0.5) + 1;
      var rMax = Math.floor((LAT1 - ylo) / DL - 0.5);
      if (rMin < 0) rMin = 0;
      if (rMax > ROWS - 1) rMax = ROWS - 1;
      for (var r = rMin; r <= rMax; r++) {
        var lat = LAT1 - (r + 0.5) * DL;
        var x = x1 + (lat - y1) * (x2 - x1) / (y2 - y1);
        if (!rows[r]) rows[r] = [];
        rows[r].push(x);
      }
    }
  });
  var cnt = 0;
  for (var key in rows) {
    var xs = rows[key].sort(function (p, q) { return p - q; });
    var rr = +key;
    for (var m = 0; m + 1 < xs.length; m += 2) {
      var c0 = Math.ceil((xs[m] - LON0) / DL - 0.5);
      var c1 = Math.floor((xs[m + 1] - LON0) / DL - 0.5);
      if (c0 < 0) c0 = 0;
      if (c1 > COLS - 1) c1 = COLS - 1;
      for (var c = c0; c <= c1; c++) {
        var i = rr * COLS + c;
        if (!land[i]) { land[i] = 1; owner[i] = k; cnt++; }
      }
    }
  }
  return cnt;
}

function buildWorld(topo) {
  land.fill(0);
  owner.fill(-1);
  countries = [];
  tg = [];
  tsrc = [];
  var custom = loadCustomAll();

  decodeTopo(topo).forEach(function (f) {
    if (f.name === "Antarctica" || f.name === "Fr. S. Antarctic Lands") return;
    var k = countries.length;
    var cnt = rasterize(f.rings, k);
    if (!cnt) return;
    var c = {
      name: f.name, cells: cnt, n0: cnt, sx: 0, sy: 0, sx0: 0, sy0: 0,
      army: 0, side: 0, alive: true, color: "#777", shield: 0, surge: 0, disrupt: 0,
      pop: 1, gdp: 3, gdppc: 3000, tech: 0.6, mil: 1, troops0: 25, rank: 0, power0: 10,
      msl0: 5, mrange: 20 * K, adef: 0.2, missiles: 0, edited: false, def: null
    };
    applyStats(c);
    c.def = snapDef(c);
    var saved = custom[c.name];
    if (validOverride(saved)) applyOverride(c, saved);
    countries.push(c);
    tg.push([]);
    tsrc.push([]);
  });

  landList = [];
  coastCells = [];
  for (var i = 0; i < N; i++) {
    if (!land[i]) continue;
    landList.push(i);
    var o = owner[i], r = (i / COLS) | 0, c = i - r * COLS;
    countries[o].sx += c;
    countries[o].sy += r;
    var coastal =
      (r > 0 && !land[i - COLS]) || (r < ROWS - 1 && !land[i + COLS]) ||
      (c > 0 && !land[i - 1]) || (c < COLS - 1 && !land[i + 1]);
    if (coastal) coastCells.push(i);
  }
  coastOf = countries.map(function () { return []; });
  countries.forEach(function (c, k) {
    c.sx0 = c.sx;
    c.sy0 = c.sy;
    sideArr[k] = 0;
    c.color = colorFor(k, 0);
  });
  ownerInit.set(owner);
  dirty = true;
}

function loadWorld(i) {
  if (i >= TOPO_URLS.length) {
    el("lobbyMsg").textContent = "⚠ Could not load the world map. Check your internet and reload.";
    return;
  }
  fetch(TOPO_URLS[i])
    .then(function (r) {
      if (!r.ok) throw new Error("bad");
      return r.json();
    })
    .then(function (topo) {
      el("lobbyMsg").textContent = "Building the map…";
      setTimeout(function () {
        buildWorld(topo);
        drawBase();
        dirty = false;
        paintLobbyMap();
        el("btnPlay").disabled = false;
        el("lobbyMsg").textContent = countries.length + " countries ready.";
        updateSideUI();
      }, 30);
    })
    .catch(function () { loadWorld(i + 1); });
}

function paintLobbyMap() {
  var lc = rawEl("lobbyMap");
  if (!lc) return;
  lc.width = cv.width;
  lc.height = cv.height;
  lc.getContext("2d").drawImage(base, 0, 0, lc.width, lc.height);
}

/* ---------- ხატვა: ძირითადი ფენა ---------- */

function edgeSegs(i, bp, cp) {
  var r = (i / COLS) | 0, c = i - r * COLS;
  var x = c * CELL, y = r * CELL, o = owner[i];

  if (c === COLS - 1 || !land[i + 1]) { cp.moveTo(x + CELL, y); cp.lineTo(x + CELL, y + CELL); }
  else if (owner[i + 1] !== o) { bp.moveTo(x + CELL, y); bp.lineTo(x + CELL, y + CELL); }

  if (c === 0 || !land[i - 1]) { cp.moveTo(x, y); cp.lineTo(x, y + CELL); }
  else if (owner[i - 1] !== o) { bp.moveTo(x, y); bp.lineTo(x, y + CELL); }

  if (r === ROWS - 1 || !land[i + COLS]) { cp.moveTo(x, y + CELL); cp.lineTo(x + CELL, y + CELL); }
  else if (owner[i + COLS] !== o) { bp.moveTo(x, y + CELL); bp.lineTo(x + CELL, y + CELL); }

  if (r === 0 || !land[i - COLS]) { cp.moveTo(x, y); cp.lineTo(x + CELL, y); }
  else if (owner[i - COLS] !== o) { bp.moveTo(x, y); bp.lineTo(x + CELL, y); }
}

function strokePaths(g, bp, cp) {
  g.lineWidth = Math.max(0.5, 0.35 * CELL);
  g.strokeStyle = "rgba(0,0,0,0.65)";
  g.stroke(bp);
  g.lineWidth = Math.max(0.4, 0.25 * CELL);
  g.strokeStyle = "rgba(255,255,255,0.28)";
  g.stroke(cp);
}

function drawBase() {
  var g = bctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#0b2239";
  g.fillRect(0, 0, base.width, base.height);
  g.setTransform(SS, 0, 0, SS, 0, 0);

  var n, i, r, c;
  for (n = 0; n < landList.length; n++) {
    i = landList[n];
    r = (i / COLS) | 0;
    c = i - r * COLS;
    g.fillStyle = countries[owner[i]].color;
    g.fillRect(c * CELL, r * CELL, CELL, CELL);
  }
  var bp = new Path2D(), cp = new Path2D();
  for (n = 0; n < landList.length; n++) edgeSegs(landList[n], bp, cp);
  strokePaths(g, bp, cp);
}

// ცვლილების შემდეგ მხოლოდ შეცვლილი უჯრების გადახატვა
function repaintCells(list) {
  stampN++;
  var set = [];
  for (var a = 0; a < list.length; a++) {
    var t = list[a], r = (t / COLS) | 0, c = t - r * COLS;
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        var rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
        var j = rr * COLS + cc;
        if (land[j] && stamp[j] !== stampN) { stamp[j] = stampN; set.push(j); }
      }
    }
  }
  var g = bctx;
  g.setTransform(SS, 0, 0, SS, 0, 0);
  var n, i, r2, c2;
  for (n = 0; n < set.length; n++) {
    i = set[n];
    r2 = (i / COLS) | 0;
    c2 = i - r2 * COLS;
    g.fillStyle = countries[owner[i]].color;
    g.fillRect(c2 * CELL, r2 * CELL, CELL, CELL);
  }
  var bp = new Path2D(), cp = new Path2D();
  for (n = 0; n < set.length; n++) edgeSegs(set[n], bp, cp);
  strokePaths(g, bp, cp);
}

/* ---------- ზუმი ---------- */

function clampView() {
  view.z = Math.max(1, Math.min(ZMAX, view.z));
  view.x = Math.min(0, Math.max(cv.width * (1 - view.z), view.x));
  view.y = Math.min(0, Math.max(cv.height * (1 - view.z), view.y));
}

function zoomAt(sx, sy, f) {
  var nz = Math.max(1, Math.min(ZMAX, view.z * f));
  if (nz === view.z) return;
  var wx = (sx - view.x) / view.z, wy = (sy - view.y) / view.z;
  view.z = nz;
  view.x = sx - wx * nz;
  view.y = sy - wy * nz;
  clampView();
}

/* =====================================================
   ფლოტი: ტიპები, შემადგენლობა
   CV = ავიამზიდი, DD = გამანადგურებელი,
   SS = წყალქვეშა ნავი, LS = სადესანტო გემი
   ===================================================== */

var TYPES = ["CV", "DD", "SS", "LS"];
var SHP = { CV: 90, DD: 40, SS: 30, LS: 30 };
var W_SURF = { CV: 2, DD: 1.5, LS: 3, SS: 0 };
var W_TORP = { CV: 3, DD: 2, LS: 2, SS: 0 };
var W_ANY = { CV: 1, DD: 1, LS: 1, SS: 0.3 };
var W_ASW = { SS: 1 };

function composeFleet(B, withLanding) {
  var cv0 = B >= 140 ? Math.min(3, 1 + Math.floor((B - 140) / 220)) : 0;
  var dd = Math.max(1, Math.min(8, Math.floor(B / 45)));
  var ss = B >= 60 ? Math.min(5, Math.floor(B / 70)) : 0;
  var ls = withLanding ? Math.max(1, Math.min(6, Math.floor(B / 55))) : 0;
  var ships = [], i;
  for (i = 0; i < cv0; i++) ships.push({ t: "CV", hp: SHP.CV, max: SHP.CV });
  for (i = 0; i < dd; i++) ships.push({ t: "DD", hp: SHP.DD, max: SHP.DD });
  for (i = 0; i < ss; i++) ships.push({ t: "SS", hp: SHP.SS, max: SHP.SS });
  for (i = 0; i < ls; i++) ships.push({ t: "LS", hp: SHP.LS, max: SHP.LS });
  return ships;
}

function cntType(f, t) {
  var n = 0;
  for (var i = 0; i < f.ships.length; i++) if (f.ships[i].t === t && f.ships[i].hp > 0) n++;
  return n;
}
function fleetHp(f) {
  var h = 0;
  f.ships.forEach(function (s) { if (s.hp > 0) h += s.hp; });
  return h;
}
function fleetMax(f) {
  var h = 0;
  f.ships.forEach(function (s) { h += s.max; });
  return h;
}
function fleetLabel(f) {
  var out = [];
  TYPES.forEach(function (t) {
    var n = cntType(f, t);
    if (n) out.push(t + n);
  });
  return out.join(" ");
}
function lostLabel(lost) {
  var out = [];
  TYPES.forEach(function (t) { if (lost[t]) out.push(t + lost[t]); });
  return out.length ? out.join(" ") : "nothing";
}
function fleetCell(f) { return f.path[f.pi]; }

function troopsNow(f) {
  if (!f.troops0) return 0;
  var hp = 0, mx = 0;
  f.ships.forEach(function (s) {
    if (s.t === "LS") { mx += s.max; if (s.hp > 0) hp += s.hp; }
  });
  return mx ? f.troops0 * hp / mx : 0;
}

function returnFleet(f) {
  var hf = fleetHp(f) / Math.max(1, fleetMax(f));
  countries[f.k].army += Math.round(troopsNow(f) + f.B * 0.5 * hf);
}

function pickShip(f, w) {
  var total = 0, i, s;
  for (i = 0; i < f.ships.length; i++) {
    s = f.ships[i];
    if (s.hp > 0) total += (w[s.t] || 0);
  }
  if (total <= 0) return -1;
  var r = Math.random() * total;
  for (i = 0; i < f.ships.length; i++) {
    s = f.ships[i];
    if (s.hp > 0) {
      r -= (w[s.t] || 0);
      if (r <= 0) return i;
    }
  }
  return -1;
}

function addShot(a, b, kind) {
  var ar = (a / COLS) | 0, ac = a - ar * COLS;
  var br = (b / COLS) | 0, bc = b - br * COLS;
  shots.push({
    x1: (ac + 0.5) * CELL, y1: (ar + 0.5) * CELL,
    x2: (bc + 0.5) * CELL, y2: (br + 0.5) * CELL,
    t: performance.now(), kind: kind
  });
  if (shots.length > 300) shots.splice(0, shots.length - 300);
}

/* ---------- ხატვა: ფლოტი, რაკეტები, რკალები, ეფექტები ---------- */

function drawFleets(now) {
  var lw = 1 / Math.sqrt(view.z);
  for (var n = 0; n < fleets.length; n++) {
    var f = fleets[n];
    var cur = fleetCell(f);
    var r = (cur / COLS) | 0, c = cur - r * COLS;
    var nx = f.path[Math.min(f.pi + 1, f.path.length - 1)];
    var dx = 1, dy = 0;
    if (nx !== cur) {
      var nr = (nx / COLS) | 0;
      dy = nr - r;
      dx = (nx - nr * COLS) - c;
    } else if (f.pi > 0) {
      var pv = f.path[f.pi - 1], pr = (pv / COLS) | 0;
      dy = r - pr;
      dx = c - (pv - pr * COLS);
    }
    if (f.retreat) { dx = -dx; dy = -dy; }
    var x = (c + 0.5) * CELL, y = (r + 0.5) * CELL;
    var sz = (6 + f.ships.length * 0.7) / Math.pow(view.z, 0.55);

    if (f.fight) {
      ctx.beginPath();
      ctx.arc(x, y, sz * (1.5 + 0.3 * Math.sin(now / 90)), 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,120,40,0.9)";
      ctx.lineWidth = 1.5 * lw;
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz * 0.7, sz * 0.6);
    ctx.lineTo(-sz * 0.35, 0);
    ctx.lineTo(-sz * 0.7, -sz * 0.6);
    ctx.closePath();
    ctx.fillStyle = SIDE_COL[f.side] || "#888";
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    if (cntType(f, "CV")) {                       // ავიამზიდი: თეთრი წრე
      ctx.beginPath();
      ctx.arc(sz * 0.05, 0, sz * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    if (cntType(f, "LS")) {                       // სადესანტო: კვადრატი
      ctx.fillStyle = "#ffd45c";
      ctx.fillRect(-sz * 0.62, -sz * 0.16, sz * 0.3, sz * 0.32);
    }
    if (cntType(f, "SS")) {                       // წყალქვეშა: ბნელი წერტილი
      ctx.beginPath();
      ctx.arc(-sz * 0.25, 0, sz * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = "#0a1a2a";
      ctx.fill();
    }
    ctx.restore();

    var hf = fleetHp(f) / Math.max(1, fleetMax(f));
    var bw = sz * 2, bh = Math.max(1.2 * lw, sz * 0.2);
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(x - bw / 2, y - sz * 1.5, bw, bh);
    ctx.fillStyle = hf > 0.6 ? "#4cc46a" : (hf > 0.3 ? "#e0b030" : "#e04646");
    ctx.fillRect(x - bw / 2, y - sz * 1.5, bw * hf, bh);
  }
}

function drawShots(now) {
  shots = shots.filter(function (s) { return now - s.t < 450; });
  shots.forEach(function (s) {
    var p = (now - s.t) / 450;
    var col = s.kind === "air" ? "255,230,80" :
      (s.kind === "torp" ? "90,200,255" : (s.kind === "asw" ? "150,255,150" : "255,150,60"));
    ctx.strokeStyle = "rgba(" + col + "," + (0.9 * (1 - p)) + ")";
    ctx.lineWidth = (s.kind === "torp" ? 1.8 : 1.2) / Math.sqrt(view.z);
    ctx.setLineDash(s.kind === "air" ? [3, 3] : (s.kind === "asw" ? [1, 3] : []));
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (s.kind === "air") {
      var px = s.x1 + (s.x2 - s.x1) * p, py = s.y1 + (s.y2 - s.y1) * p;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 / Math.sqrt(view.z), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,240,120," + (1 - p * 0.5) + ")";
      ctx.fill();
    }
  });
}

// რაკეტის ტრაექტორია (რკალი)
function msPoint(m, u) {
  var dx = m.x2 - m.x1, dy = m.y2 - m.y1;
  var len = Math.sqrt(dx * dx + dy * dy);
  var mx = (m.x1 + m.x2) / 2, my = (m.y1 + m.y2) / 2 - len * 0.25;
  var a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
  return { x: a * m.x1 + b * mx + c * m.x2, y: a * m.y1 + b * my + c * m.y2 };
}

function drawRockets(now) {
  rockets = rockets.filter(function (m) { return now - m.t0 < m.dur + 200; });
  var lw = 1.6 / Math.sqrt(view.z);
  rockets.forEach(function (m) {
    var p = (now - m.t0) / m.dur;
    if (p < 0 || p > 1) return;
    if (m.ic && p > 0.62) return;
    var steps = 6, pts = [], i;
    for (i = 0; i <= steps; i++) {
      pts.push(msPoint(m, Math.max(0, p - 0.16 * (1 - i / steps))));
    }
    ctx.lineWidth = lw * 1.8;
    ctx.strokeStyle = "rgba(255,120,40,0.35)";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.lineWidth = lw;
    ctx.strokeStyle = "rgba(255,230,160,0.95)";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    var h = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(h.x, h.y, 2.4 / Math.sqrt(view.z), 0, Math.PI * 2);
    ctx.fillStyle = SIDE_COL[m.side] || "#fff";
    ctx.fill();
    ctx.lineWidth = 0.8 / Math.sqrt(view.z);
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  });
}

function drawArcs(now) {
  arcs = arcs.filter(function (a) { return now - a.t < 1600; });
  arcs.forEach(function (a) {
    var A = countries[a.a], B = countries[a.b];
    if (!A.cells || !B.cells) return;
    var x1 = (A.sx / A.cells + 0.5) * CELL, y1 = (A.sy / A.cells + 0.5) * CELL;
    var x2 = (B.sx / B.cells + 0.5) * CELL, y2 = (B.sy / B.cells + 0.5) * CELL;
    var mx = (x1 + x2) / 2;
    var my = (y1 + y2) / 2 - Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) * 0.25;
    var f = (now - a.t) / 1600;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.6 / Math.sqrt(view.z);
    ctx.strokeStyle = "rgba(90,255,150," + (0.9 * (1 - f)) + ")";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    var px = (1 - f) * (1 - f) * x1 + 2 * (1 - f) * f * mx + f * f * x2;
    var py = (1 - f) * (1 - f) * y1 + 2 * (1 - f) * f * my + f * f * y2;
    ctx.beginPath();
    ctx.arc(px, py, 3 / Math.sqrt(view.z), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(150,255,190," + (1 - f * 0.6) + ")";
    ctx.fill();
  });
}

function drawFx(now) {
  navalFx = navalFx.filter(function (f) { return now - f.t < 700; });
  navalFx.forEach(function (f) {
    var p = (now - f.t) / 700;
    if (p < 0) return;
    ctx.beginPath();
    ctx.arc(f.x, f.y, (2 + f.size * p) / Math.pow(view.z, 0.4), 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(" + f.col + "," + (0.9 * (1 - p)) + ")";
    ctx.lineWidth = 1.6 / Math.sqrt(view.z);
    ctx.stroke();
  });
}

function addFx(cell, col, size) {
  var r = (cell / COLS) | 0, c = cell - r * COLS;
  navalFx.push({ x: (c + 0.5) * CELL, y: (r + 0.5) * CELL, t: performance.now(), col: col, size: size });
  if (navalFx.length > 320) navalFx.splice(0, navalFx.length - 320);
}

/* ---------- ხატვა: დინამიკა ---------- */

function render() {
  if (!landList.length) return;
  if (dirty) { drawBase(); dirty = false; }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0b2239";
  ctx.fillRect(0, 0, cv.width, cv.height);

  ctx.setTransform(view.z, 0, 0, view.z, view.x, view.y);
  ctx.imageSmoothingEnabled = view.z < 2.5;
  ctx.drawImage(base, 0, 0, cv.width, cv.height);

  var now = performance.now(), n, i, r, c;

  if (phase === "setup" && hoverCells.length) {
    ctx.fillStyle = "rgba(255,255,255,0.30)";
    for (n = 0; n < hoverCells.length; n++) {
      i = hoverCells[n];
      r = (i / COLS) | 0;
      c = i - r * COLS;
      ctx.fillRect(c * CELL, r * CELL, CELL + 0.06, CELL + 0.06);
    }
  }

  if (phase === "war" && frontList.length) {
    ctx.fillStyle = "rgba(255,255,255," + (0.35 + 0.3 * Math.sin(now / 160)) + ")";
    for (n = 0; n < frontList.length; n++) {
      i = frontList[n];
      r = (i / COLS) | 0;
      c = i - r * COLS;
      if (((r + c) & 1) === 0) ctx.fillRect(c * CELL - 0.3, r * CELL - 0.3, CELL + 0.6, CELL + 0.6);
    }
  }

  for (n = 0; n < flashes.length; n++) {
    var age = now - flashes[n].t;
    if (age > 500) continue;
    ctx.fillStyle = "rgba(255,255,255," + (0.9 * (1 - age / 500)) + ")";
    i = flashes[n].i;
    r = (i / COLS) | 0;
    c = i - r * COLS;
    ctx.fillRect(c * CELL - 0.5, r * CELL - 0.5, CELL + 1, CELL + 1);
  }

  drawArcs(now);
  drawShots(now);
  drawRockets(now);
  drawFx(now);
  drawFleets(now);

  // ქვეყნების სახელები (ეკრანის კოორდინატებში)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  var rect = cv.getBoundingClientRect();
  if (rect.width > 0) {
    var scale = cv.width / rect.width;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.font = "bold " + Math.round(10 * scale) + "px Arial";
    for (n = 0; n < countries.length; n++) {
      var ct = countries[n];
      if (!ct.alive || ct.cells < 4 * KK) continue;
      var w = Math.sqrt(ct.cells) * CELL * view.z;
      if (w < (ct.name.length * 2.2 + 10) * scale) continue;
      var x = (ct.sx / ct.cells + 0.5) * CELL * view.z + view.x;
      var y = (ct.sy / ct.cells + 0.5) * CELL * view.z + view.y;
      if (x < 0 || y < 0 || x > cv.width || y > cv.height) continue;
      ctx.lineWidth = 3 * scale;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.strokeText(ct.name, x, y);
      ctx.fillStyle = "#fff";
      ctx.fillText(ct.name, x, y);
    }

    // ფლოტის შემადგენლობა (ახლოს მიზუმებისას)
    if (view.z >= 2.2) {
      ctx.font = "bold " + Math.round(9 * scale) + "px Arial";
      for (n = 0; n < fleets.length; n++) {
        var fl = fleets[n], fc = fleetCell(fl);
        var fr = (fc / COLS) | 0, fcc = fc - fr * COLS;
        var fx = (fcc + 0.5) * CELL * view.z + view.x;
        var fy = (fr + 0.5) * CELL * view.z + view.y + 18 * scale;
        if (fx < 0 || fy < 0 || fx > cv.width || fy > cv.height) continue;
        var txt = fleetLabel(fl) + (fl.retreat ? " ↩" : "");
        ctx.lineWidth = 3 * scale;
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.strokeText(txt, fx, fy);
        ctx.fillStyle = SIDE_COL[fl.side] || "#fff";
        ctx.fillText(txt, fx, fy);
      }
    }
  }
}

/* ---------- სიმულაცია: ხმელეთი ---------- */

function rebuildTargets() {
  var k, n, i, r, c, d, s, o, oj, so;
  for (k = 0; k < tg.length; k++) { tg[k].length = 0; tsrc[k].length = 0; }
  threat.fill(0);
  allyMat.fill(0);
  attMat.fill(0);
  frontList.length = 0;

  for (n = 0; n < landList.length; n++) {
    i = landList[n];
    o = owner[i];
    so = sideArr[o];
    if (so === 0) continue;
    r = (i / COLS) | 0;
    c = i - r * COLS;
    for (d = 0; d < 8; d++) {
      for (s = 1; s <= REACH; s++) {
        var rr = r + DR[d] * s, cc = c + DC[d] * s;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) break;
        var j = rr * COLS + cc;
        if (land[j]) {
          oj = owner[j];
          if (oj !== o) {
            var sj = sideArr[oj];
            if (sj === so) {
              allyMat[o * 512 + oj] = 1;               // მოკავშირე მეზობელი
            } else if (sj !== 0) {
              tg[o].push(j);
              tsrc[o].push(i);
              threat[oj]++;
              attMat[oj * 512 + o] = 1;                 // o თავს ესხმის oj-ს
              if (frontList.length < 4000 && (n & 3) === 0) frontList.push(j);
            }
          }
          break;
        }
      }
    }
  }

  for (k = 0; k < countries.length; k++) {
    var cntA = 0;
    if (sideArr[k] !== 0 && countries[k].alive) {
      for (var m = 0; m < countries.length; m++) {
        if (allyMat[k * 512 + m] && countries[m].alive) cntA++;
      }
    }
    allyCount[k] = cntA;
  }
}

// რამდენი მოკავშირე უტევს იმავე მტერს ერთდროულად
function coordOf(a, d) {
  var cnt = 0, s = sideArr[a];
  for (var m = 0; m < countries.length; m++) {
    if (m !== a && attMat[d * 512 + m] && sideArr[m] === s && countries[m].alive) cnt++;
  }
  return cnt;
}

function defBonus(dk) {
  var D = countries[dk];
  return (1 + 0.10 * Math.min(4, allyCount[dk])) * (D.shield > 0 ? 1.25 : 1);
}

function rebuildCoast() {
  var k, n, i;
  for (k = 0; k < coastOf.length; k++) coastOf[k].length = 0;
  for (n = 0; n < coastCells.length; n++) {
    i = coastCells[n];
    if (sideArr[owner[i]] !== 0) coastOf[owner[i]].push(i);
  }
}

function conquerSim(k, t) {
  var dk = owner[t], A = countries[k], D = countries[dk];
  var r = (t / COLS) | 0, c = t - r * COLS;
  owner[t] = k;
  A.cells++; D.cells--;
  A.sx += c; A.sy += r;
  D.sx -= c; D.sy -= r;
  pending.push(t);
  flashes.push({ i: t, t: performance.now() });
  if (flashes.length > 2500 * KK) flashes.splice(0, flashes.length - 2500 * KK);

  if (D.cells <= 0) {
    D.alive = false;
    D.army = 0;
    addLog("☠ " + D.name + " was eliminated by " + A.name);
  } else if (D.cells === Math.floor(D.n0 / 2)) {
    addLog("⚠ " + D.name + " lost half of its land");
  }
}

/* ---------- სიმულაცია: რაკეტები ---------- */

function jitterEnemyCell(t0, side, rad) {
  var r0 = (t0 / COLS) | 0, c0 = t0 - r0 * COLS;
  rad = Math.max(1, Math.round(rad));
  for (var a = 0; a < 8; a++) {
    var rr = r0 + ((Math.random() * (2 * rad + 1)) | 0) - rad;
    var cc = c0 + ((Math.random() * (2 * rad + 1)) | 0) - rad;
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (land[j]) {
      var so = sideArr[owner[j]];
      if (so !== 0 && so !== side && countries[owner[j]].alive) return j;
    }
  }
  return -1;
}

// გაშვების წერტილი: ქვეყნის ყველაზე ახლო სანაპირო (ან ცენტრი)
function launchSite(k, t) {
  var A = countries[k], ports = coastOf[k];
  var cr = Math.max(0, Math.min(ROWS - 1, Math.round(A.sy / Math.max(1, A.cells))));
  var cc = Math.max(0, Math.min(COLS - 1, Math.round(A.sx / Math.max(1, A.cells))));
  var cen = cr * COLS + cc;
  var best = cen, bd = cheb(cen, t);
  for (var n = 0; n < 10 && ports.length; n++) {
    var p = ports[(Math.random() * ports.length) | 0];
    var d = cheb(p, t);
    if (d < bd) { bd = d; best = p; }
  }
  return { cell: best, d: bd };
}

function launchRocket(src, tcell, jitter, ic, side, delay, dur) {
  var sr = (src / COLS) | 0, sc = src - sr * COLS;
  var tr = (tcell / COLS) | 0, tc = tcell - tr * COLS;
  var jr = tr + (jitter ? Math.round((Math.random() * 5 - 2) * K) : 0);
  var jc = tc + (jitter ? Math.round((Math.random() * 5 - 2) * K) : 0);
  var now = performance.now();
  var m = {
    x1: (sc + 0.5) * CELL, y1: (sr + 0.5) * CELL,
    x2: (jc + 0.5) * CELL, y2: (jr + 0.5) * CELL,
    t0: now + delay, dur: dur, ic: ic, side: side
  };
  rockets.push(m);
  if (rockets.length > 260) rockets.splice(0, rockets.length - 260);
  if (ic) {
    var ip = msPoint(m, 0.62);
    navalFx.push({ x: ip.x, y: ip.y, t: m.t0 + dur * 0.62, col: "255,255,255", size: 6 });
  } else {
    navalFx.push({ x: m.x2, y: m.y2, t: m.t0 + dur, col: "255,90,40", size: 12 });
  }
}

function salvoDur(src, t) {
  var sr = (src / COLS) | 0, sc = src - sr * COLS;
  var tr = (t / COLS) | 0, tc = t - tr * COLS;
  var dist = Math.max(1, Math.sqrt((tr - sr) * (tr - sr) + (tc - sc) * (tc - sc)));
  return 500 + dist * 28 / K;
}

// მიწისზედა დარტყმა
function fireSalvo(k, src, t, n) {
  var A = countries[k], dk = owner[t];
  if (dk < 0) return;
  var D = countries[dk];
  if (!D.alive || sideArr[dk] === 0 || sideArr[dk] === sideArr[k]) return;

  var adef = Math.min(0.9, D.adef + 0.05 * Math.min(3, allyCount[dk]));
  var hitsN = 0, icpt = 0, dur = salvoDur(src, t);
  for (var i = 0; i < n; i++) {
    var ic = Math.random() < adef;
    if (ic) icpt++; else hitsN++;
    launchRocket(src, t, true, ic, A.side, i * 90, dur);
  }
  A.missiles = Math.max(0, A.missiles - n);

  var dmg = 0;
  if (hitsN) {
    dmg = hitsN * (2 + 0.004 * D.army) * (0.8 + 0.4 * Math.min(1.5, A.tech));
    D.army = Math.max(0, D.army - dmg);
    D.disrupt = 3;
  }
  if (n >= 3 && tickCount - (lastMslLog[k] === undefined ? -99 : lastMslLog[k]) > 6) {
    lastMslLog[k] = tickCount;
    addLog("🚀 " + A.name + " fired " + n + " missiles at " + D.name + ": " + hitsN + " hit, " +
      icpt + " intercepted (−" + Math.round(dmg) + "k troops)");
  }
}

function missileGround(k, n) {
  var A = countries[k], t = -1, src = -1;
  if (tg[k].length && Math.random() < 0.7) {
    var m = (Math.random() * tg[k].length) | 0;
    var t0 = tg[k][m];
    src = tsrc[k][m];
    t = jitterEnemyCell(t0, sideArr[k], Math.min(A.mrange, 10 * K));
    if (t < 0 || cheb(src, t) > A.mrange) t = t0;
  } else {
    var pool = [];
    for (var i = 0; i < countries.length; i++) {
      if (countries[i].alive && sideArr[i] !== 0 && sideArr[i] !== sideArr[k] && coastOf[i].length) pool.push(i);
    }
    for (var tries = 0; tries < 4 && pool.length; tries++) {
      var dk = pool[(Math.random() * pool.length) | 0];
      var tt = coastOf[dk][(Math.random() * coastOf[dk].length) | 0];
      var ls = launchSite(k, tt);
      if (ls.d <= A.mrange) { t = tt; src = ls.cell; break; }
    }
  }
  if (t < 0 || src < 0) return false;
  fireSalvo(k, src, t, n);
  return true;
}

// გემსაწინააღმდეგო დარტყმა
function missileShip(k, n) {
  var A = countries[k], bestF = -1, bd = 1e9, srcBest = -1;
  for (var i = 0; i < fleets.length; i++) {
    var F = fleets[i];
    if (F.side === A.side || fleetHp(F) <= 0) continue;
    var ls = launchSite(k, fleetCell(F));
    if (ls.d <= Math.min(A.mrange, 30 * K) && ls.d < bd) { bd = ls.d; bestF = i; srcBest = ls.cell; }
  }
  if (bestF < 0) return false;

  var F2 = fleets[bestF], fc = fleetCell(F2), dur = salvoDur(srcBest, fc);
  var adefF = Math.min(0.85, 0.15 + 0.12 * cntType(F2, "DD") + 0.08 * cntType(F2, "CV"));
  var hitsN = 0, icpt = 0;
  for (var j = 0; j < n; j++) {
    var ic = Math.random() < adefF;
    if (ic) icpt++;
    else {
      hitsN++;
      var si = pickShip(F2, W_SURF);
      if (si < 0) si = pickShip(F2, W_ANY);
      if (si >= 0) {
        var sp = F2.ships[si];
        sp.hp -= 28 * (0.8 + 0.4 * Math.random()) * Math.min(1.5, A.tech);
        if (sp.hp <= 0) F2.lost[sp.t]++;
      }
    }
    launchRocket(srcBest, fc, true, ic, A.side, j * 90, dur);
  }
  A.missiles = Math.max(0, A.missiles - n);
  if (n >= 2 && tickCount - (lastMslLog[k] === undefined ? -99 : lastMslLog[k]) > 6) {
    lastMslLog[k] = tickCount;
    addLog("🚀 " + A.name + " anti-ship salvo (" + n + ") at " + countries[F2.k].name + " fleet [" +
      fleetLabel(F2) + "]: " + hitsN + " hit, " + icpt + " intercepted");
  }
  return true;
}

function missileStep() {
  for (var k = 0; k < countries.length; k++) {
    var c = countries[k];
    if (!c.alive || sideArr[k] === 0 || c.missiles < 1) continue;
    var pLaunch = c.missiles > c.msl0 * 0.3 ? 0.10 : 0.05;
    if (Math.random() > pLaunch) continue;
    var salvo = Math.min(Math.floor(c.missiles), 1 + Math.floor(c.missiles / 25) + ((Math.random() * 3) | 0), 14);
    if (salvo < 1) continue;
    var done = false;
    if (fleets.length && Math.random() < 0.4) done = missileShip(k, salvo);
    if (!done) missileGround(k, salvo);
  }
}

/* ---------- სიმულაცია: ფლოტი ---------- */

function waterAdj(i) {
  var r = (i / COLS) | 0, c = i - r * COLS;
  var start = (Math.random() * 8) | 0;
  for (var q = 0; q < 8; q++) {
    var d = (start + q) & 7;
    var rr = r + DR[d], cc = c + DC[d];
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (!land[j]) return j;
  }
  return -1;
}

function bfsPath(s, g) {
  if (s === g) return [s];
  vstampN++;
  var qh = 0, qt = 0, found = false;
  queue[qt++] = s;
  vstamp[s] = vstampN;
  prevArr[s] = -1;
  while (qh < qt) {
    var cur = queue[qh++];
    var r = (cur / COLS) | 0, c = cur - r * COLS;
    for (var d = 0; d < 8; d++) {
      var rr = r + DR[d], cc = c + DC[d];
      if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
      var j = rr * COLS + cc;
      if (land[j] || vstamp[j] === vstampN) continue;
      if (DR[d] !== 0 && DC[d] !== 0) {
        if (land[r * COLS + cc] || land[rr * COLS + c]) continue;
      }
      vstamp[j] = vstampN;
      prevArr[j] = cur;
      queue[qt++] = j;
      if (j === g) { found = true; break; }
    }
    if (found) break;
  }
  if (!found) return null;
  var path = [], p = g;
  while (p !== -1) { path.push(p); p = prevArr[p]; }
  path.reverse();
  return path;
}

function cheb(a, b) {
  var ar = (a / COLS) | 0, ac = a - ar * COLS;
  var br = (b / COLS) | 0, bc = b - br * COLS;
  return Math.max(Math.abs(ar - br), Math.abs(ac - bc));
}

function fleetCount(k) {
  var n = 0;
  for (var i = 0; i < fleets.length; i++) if (fleets[i].k === k) n++;
  return n;
}

function spawnFleet(k, goalWater, landTarget, frac) {
  if (bfsBudget <= 0 || goalWater < 0) return false;
  var A = countries[k], ports = coastOf[k];
  if (!ports.length) return false;

  var best = -1, bd = 1e9;
  for (var n = 0; n < 10; n++) {
    var p = ports[(Math.random() * ports.length) | 0];
    var d = cheb(p, goalWater);
    if (d < bd) { bd = d; best = p; }
  }
  var sw = waterAdj(best);
  if (sw < 0) return false;

  // ფლოტის ბიუჯეტი დამოკიდებულია ეკონომიკაზე (მშპ)
  var B = Math.round(Math.min(A.army * 0.10, 40 + A.gdp * 0.03 + A.cells * 0.2 / KK) * frac);
  if (B < 25 || A.army - B < 30) return false;

  bfsBudget--;
  var path = bfsPath(sw, goalWater);
  if (!path) return false;

  A.army -= B;
  var withL = landTarget >= 0;
  var f = {
    id: ++fleetId, k: k, side: A.side, path: path, pi: 0,
    ships: composeFleet(B, withL), troops0: withL ? B * 0.35 : 0, B: B,
    land: landTarget, fight: false, age: 0, resp: -99, retreat: false,
    opp: -1, oppK: -1, lost: { CV: 0, DD: 0, SS: 0, LS: 0 }, label0: ""
  };
  f.label0 = fleetLabel(f);
  fleets.push(f);
  return true;
}

function pickInvasion(k) {
  var side = sideArr[k], pool = [], total = 0;
  for (var i = 0; i < countries.length; i++) {
    if (countries[i].alive && sideArr[i] !== 0 && sideArr[i] !== side && coastOf[i].length) {
      var w = 1 + threat[i] * 0.5 / KK;     // მოკავშირეების მიერ უკვე თავდასხმული ქვეყნები უპირატესია
      pool.push([i, w]);
      total += w;
    }
  }
  if (!pool.length) return null;
  var r = Math.random() * total, dk = pool[0][0];
  for (var q = 0; q < pool.length; q++) {
    r -= pool[q][1];
    if (r <= 0) { dk = pool[q][0]; break; }
  }
  var t = coastOf[dk][(Math.random() * coastOf[dk].length) | 0];
  var gw = waterAdj(t);
  if (gw < 0) return null;
  return { t: t, gw: gw };
}

function navySpawn() {
  if (fleets.length >= MAX_FLEETS) return;
  for (var k = 0; k < countries.length; k++) {
    if (bfsBudget <= 0 || fleets.length >= MAX_FLEETS) return;
    var A = countries[k];
    if (!A.alive || sideArr[k] === 0 || !coastOf[k].length || A.army < 100) continue;
    if (fleetCount(k) >= maxFleets(k)) continue;
    var p = tg[k].length ? 0.015 : 0.08;
    p *= Math.min(2.2, 0.4 + A.gdp / 3000);
    if (Math.random() > p) continue;
    var inv = pickInvasion(k);
    if (!inv) continue;
    spawnFleet(k, inv.gw, inv.t, 0.5 + Math.random() * 0.5);
  }
}

function navyDefend() {
  if (fleets.length >= MAX_FLEETS) return;
  for (var n = 0; n < fleets.length && bfsBudget > 0; n++) {
    var e = fleets[n];
    if (e.land < 0) continue;
    if (tickCount - e.resp < 8) continue;
    var cur = fleetCell(e), cr = (cur / COLS) | 0, cc = cur - cr * COLS;

    var near = -1;
    for (var q = 0; q < NEAR8.length; q++) {
      var rr = cr + NEAR8[q][0], c2 = cc + NEAR8[q][1];
      if (rr < 0 || rr >= ROWS || c2 < 0 || c2 >= COLS) continue;
      var j = rr * COLS + c2;
      if (land[j]) { near = j; break; }
    }
    if (near < 0) continue;
    var vs = sideArr[owner[near]];
    if (vs === 0 || vs === e.side) continue;
    e.resp = tickCount;

    var cands = [];
    for (var k = 0; k < countries.length; k++) {
      if (countries[k].alive && sideArr[k] === vs && coastOf[k].length && countries[k].army > 100) cands.push(k);
    }
    if (!cands.length) continue;
    var bestK = -1, bestD = 1e9;
    for (var t = 0; t < 12; t++) {
      var kk = cands[(Math.random() * cands.length) | 0];
      var port = coastOf[kk][(Math.random() * coastOf[kk].length) | 0];
      var d = cheb(port, cur);
      if (d < bestD) { bestD = d; bestK = kk; }
    }
    if (bestK < 0 || fleetCount(bestK) >= maxFleets(bestK) + 2) continue;
    spawnFleet(bestK, cur, -1, 1);
  }
}

function findEnemyLandNear(cell, side, rad) {
  var r = (cell / COLS) | 0, c = cell - r * COLS;
  for (var q = 0; q < NEAR8.length; q++) {
    var dr = NEAR8[q][0], dc = NEAR8[q][1];
    if (Math.abs(dr) > rad || Math.abs(dc) > rad) continue;
    var rr = r + dr, cc = c + dc;
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (land[j]) {
      var so = sideArr[owner[j]];
      if (so !== 0 && so !== side && countries[owner[j]].alive) return j;
    }
  }
  return -1;
}

function landing(f) {
  var A = countries[f.k];
  var gw = fleetCell(f);
  var t = f.land, tgt = -1;
  if (t >= 0 && land[t] && sideArr[owner[t]] !== 0 && sideArr[owner[t]] !== f.side && countries[owner[t]].alive) {
    tgt = t;
  } else {
    tgt = findEnemyLandNear(gw, f.side, Math.round(3 * K));
  }
  var troops = troopsNow(f);
  if (tgt < 0 || troops < 6) { returnFleet(f); return; }

  var tr0 = Math.round(troops);
  var label = fleetLabel(f);
  var ddN = cntType(f, "DD"), cvN = cntType(f, "CV");
  var m = Math.max(1, Math.min(15 * KK, Math.floor(troops / 14 * KK)));
  var tr = (tgt / COLS) | 0, tc = tgt - tr * COLS;
  var cand = [tgt];
  for (var q = 0; q < 24 * KK && q < NEAR8.length; q++) {
    var rr = tr + NEAR8[q][0], cc = tc + NEAR8[q][1];
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (land[j] && j !== tgt) {
      var so = sideArr[owner[j]];
      if (so !== 0 && so !== f.side) cand.push(j);
    }
  }

  var gained = 0, firstName = countries[owner[tgt]].name;
  for (var n = 0; n < cand.length && gained < m && troops > 5; n++) {
    var cell = cand[n], dk = owner[cell], D = countries[dk];
    if (!D.alive || sideArr[dk] === 0 || sideArr[dk] === f.side) continue;
    var dB = defBonus(dk);
    // ავიამზიდის საჰაერო საფარი და გამანადგურებლების საარტილერიო მხარდაჭერა
    var ratio = (troops * A.tech * (1 + 0.08 * ddN + 0.10 * cvN)) / (D.army * D.tech * 1.25 * dB + 1);
    var lossA = Math.max(0.3 / KK, 0.0045 * D.army * D.tech / KK);
    var lossD = Math.max(0.3 / KK, 0.003 * troops * A.tech / dB / KK);
    troops = Math.max(0, troops - lossA);
    D.army = Math.max(0, D.army - lossD);
    if (Math.random() < ratio / (ratio + 1)) {
      conquerSim(f.k, cell);
      gained++;
    }
  }

  var hf = fleetHp(f) / Math.max(1, fleetMax(f));
  A.army += Math.round(f.B * 0.5 * hf);

  if (gained) {
    A.army += troops * 0.7;
    addLog("🚢 " + A.name + " [" + label + "] landed " + tr0 + "k troops in " + firstName +
      " (+" + gained + " cells" + (cvN ? ", air cover" : "") + (ddN ? ", " + ddN + " DD fire support" : "") + ")");
    addFx(tgt, "255,255,255", 14);
  } else {
    addLog("✖ " + A.name + " [" + label + "] landing in " + firstName + " was repelled");
    addFx(tgt, "255,70,70", 10);
  }
}

function navyStep() {
  var n = fleets.length;
  if (!n) return;
  var i, j, pr = [], pc = [];
  for (i = 0; i < n; i++) {
    var c0 = fleetCell(fleets[i]);
    pr[i] = (c0 / COLS) | 0;
    pc[i] = c0 - pr[i] * COLS;
    fleets[i].fight = false;
    fleets[i].age++;
  }

  var hits = [];
  function hit(fi, si, d) { if (si >= 0) hits.push({ f: fi, s: si, d: d }); }
  function rnd() { return 0.7 + 0.6 * Math.random(); }

  // საზღვაო ბრძოლა: ავიაცია, არტილერია, ტორპედოები, ASW
  for (i = 0; i < n; i++) {
    var F = fleets[i], bestJ = -1, bd = 99 * K;
    for (j = 0; j < n; j++) {
      if (fleets[j].side === F.side) continue;
      var dd = Math.max(Math.abs(pr[i] - pr[j]), Math.abs(pc[i] - pc[j]));
      if (dd < bd) { bd = dd; bestJ = j; }
    }
    if (bestJ < 0 || bd > 7 * K) continue;

    var G = fleets[bestJ], q = countries[F.k].tech;
    F.fight = true;
    F.opp = G.id;
    F.oppK = G.k;
    var cF = fleetCell(F), cG = fleetCell(G);
    var cvN = cntType(F, "CV"), ddN = cntType(F, "DD"), ssN = cntType(F, "SS");
    var gDD = cntType(G, "DD"), gSS = cntType(G, "SS");

    if (cvN) {
      var aa = Math.max(0.35, 1 - 0.14 * gDD);
      for (var a = 0; a < cvN; a++) hit(bestJ, pickShip(G, W_SURF), 9 * q * aa * rnd());
      addShot(cF, cG, "air");
    }
    if (ddN && bd <= 3 * K) {
      for (var g = 0; g < ddN; g++) hit(bestJ, pickShip(G, W_ANY), 4.5 * q * rnd());
      addShot(cF, cG, "gun");
    }
    if (ssN && bd <= 2 * K && (F.age & 1) === 0) {
      for (var u = 0; u < ssN; u++) hit(bestJ, pickShip(G, W_TORP), 16 * q * rnd());
      addShot(cF, cG, "torp");
    }
    if (ddN && gSS && bd <= 4 * K) {
      var any = false;
      for (var w = 0; w < ddN; w++) {
        if (Math.random() < 0.35) { hit(bestJ, pickShip(G, W_ASW), 14 * q); any = true; }
      }
      if (any) addShot(cF, cG, "asw");
    }
  }

  // სანაპირო არტილერია
  var SR = Math.round(2 * K);
  for (i = 0; i < n; i++) {
    var Fi = fleets[i];
    if (Fi.fight) continue;
    var done = false;
    for (var dr = -SR; dr <= SR && !done; dr++) {
      for (var dc = -SR; dc <= SR && !done; dc++) {
        var rr = pr[i] + dr, cc = pc[i] + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
        var lc = rr * COLS + cc;
        if (!land[lc]) continue;
        var dk = owner[lc], so = sideArr[dk];
        if (so !== 0 && so !== Fi.side && countries[dk].alive) {
          var Dk = countries[dk];
          var dm = 0.003 * Dk.army * Dk.tech * (Dk.shield > 0 ? 1.2 : 1) + 0.5;
          hit(i, pickShip(Fi, W_ANY), dm * 0.5);
          hit(i, pickShip(Fi, W_SURF), dm * 0.5);
          addShot(lc, fleetCell(Fi), "gun");
          done = true;
        }
      }
    }
  }

  // დანაკარგების გამოყენება
  hits.forEach(function (h) {
    var fl = fleets[h.f], sp = fl.ships[h.s];
    if (sp.hp <= 0) return;
    sp.hp -= h.d;
    if (sp.hp <= 0) {
      fl.lost[sp.t]++;
      addFx(fleetCell(fl), "255,70,70", 9);
    }
  });

  // განადგურებული ფლოტები და უკან დახევა
  var keep = [];
  for (i = 0; i < fleets.length; i++) {
    var X = fleets[i];
    var alive = false;
    for (j = 0; j < X.ships.length; j++) if (X.ships[j].hp > 0) alive = true;

    if (!alive || !countries[X.k].alive) {
      if (countries[X.k].alive && X.B >= 60) {
        var oppLost = "";
        for (j = 0; j < fleets.length; j++) {
          if (fleets[j].id === X.opp) oppLost = " · enemy lost: " + lostLabel(fleets[j].lost);
        }
        addLog("💥 " + countries[X.k].name + " task force [" + X.label0 + "] destroyed" +
          (X.oppK >= 0 ? " by " + countries[X.oppK].name : "") +
          " · lost: " + lostLabel(X.lost) + oppLost);
      }
      addFx(fleetCell(X), "255,70,70", 14);
      continue;
    }

    var hfr = fleetHp(X) / Math.max(1, fleetMax(X));
    if (!X.retreat && hfr < 0.3 && X.fight && Math.random() < 0.35) {
      X.retreat = true;
      if (X.B >= 60) {
        addLog("↩ " + countries[X.k].name + " task force [" + fleetLabel(X) + "] retreats · lost: " + lostLabel(X.lost));
      }
    }
    keep.push(X);
  }
  fleets = keep;

  // გადაადგილება
  var out = [];
  for (i = 0; i < fleets.length; i++) {
    var sh = fleets[i];
    var last = sh.path.length - 1;

    if (sh.retreat) {
      sh.pi = Math.max(0, sh.pi - NAVY_SPEED);
      if (sh.pi === 0) { returnFleet(sh); continue; }
      out.push(sh);
      continue;
    }

    if (!sh.fight && sh.pi < last) {
      sh.pi = Math.min(last, sh.pi + NAVY_SPEED);
    }
    if (sh.pi >= last && !sh.fight) {
      if (sh.land >= 0) {
        landing(sh);
        continue;
      }
      // თავდაცვითი ფლოტი: ეძებს ახლომდებარე მტრის ფლოტს
      if (bfsBudget > 0) {
        var cu = fleetCell(sh), bestE = -1, bdd = 15 * K;
        for (j = 0; j < fleets.length; j++) {
          if (fleets[j].side === sh.side) continue;
          var d2 = cheb(cu, fleetCell(fleets[j]));
          if (d2 < bdd) { bdd = d2; bestE = j; }
        }
        if (bestE >= 0) {
          var np = bfsPath(cu, fleetCell(fleets[bestE]));
          bfsBudget--;
          if (np && np.length > 1) { sh.path = np; sh.pi = 0; }
        }
      }
      if (sh.age > 60) {
        returnFleet(sh);
        continue;
      }
    }
    if (sh.age > 500) {
      returnFleet(sh);
      continue;
    }
    out.push(sh);
  }
  fleets = out;
}

/* ---------- სიმულაცია: მოკავშირეები ---------- */

function aidStep() {
  var now = performance.now();
  for (var s = 1; s <= NSIDES; s++) {
    var needy = [], donors = [], k;
    for (k = 0; k < countries.length; k++) {
      var c = countries[k];
      if (!c.alive || c.side !== s) continue;
      if (threat[k] > 0) needy.push(k);
      else if (c.army > 150) donors.push(k);
    }
    if (!needy.length || !donors.length) continue;
    needy.sort(function (a, b) {
      var sa = threat[a] * (2 - countries[a].army / armyCap(countries[a]));
      var sb = threat[b] * (2 - countries[b].army / armyCap(countries[b]));
      return sb - sa;
    });
    donors.sort(function (a, b) { return countries[b].army - countries[a].army; });

    for (var n = 0; n < Math.min(4, needy.length); n++) {
      var X = countries[needy[n]];
      var yk = donors[Math.min(donors.length - 1, (Math.random() * 3) | 0)];
      var Y = countries[yk];
      var give = Math.min(Y.army * 0.12, 600, armyCap(X) * 1.4 - X.army);
      if (give < 3) continue;
      Y.army -= give;
      X.army += give;
      X.shield = 4;      // დროებითი თავდაცვის ფარი
      X.surge = 4;       // დროებითი შეტევის ზრდა
      arcs.push({ a: yk, b: needy[n], t: now });
      if (tickCount - lastAidLog > 12) {
        addLog("🤝 " + Y.name + " sent " + Math.round(give) + "k troops and air cover to " + X.name);
        lastAidLog = tickCount;
      }
    }
  }
}

/* ---------- სიმულაცია: ერთი ტაქტი ---------- */

function simTick() {
  tickCount++;
  bfsBudget = K > 1 ? 1 : 3;
  rebuildTargets();
  rebuildCoast();

  var total = 0, k;
  for (k = 0; k < tg.length; k++) total += tg[k].length;
  if (total === 0 && fleets.length === 0) {
    noFront++;
    if (noFront >= 12) {
      paused = true;
      updatePauseBtn();
      setMsg("⚠ The sides cannot reach each other (landlocked or no sea route). Choose other countries.");
      return;
    }
  } else {
    noFront = 0;
  }

  var order = [];
  for (k = 0; k < countries.length; k++) {
    if (countries[k].alive && sideArr[k] !== 0 && tg[k].length) order.push(k);
  }
  for (var q = order.length - 1; q > 0; q--) {
    var z = (Math.random() * (q + 1)) | 0, tmp = order[q];
    order[q] = order[z];
    order[z] = tmp;
  }

  order.forEach(function (ak) {
    var A = countries[ak], list = tg[ak];
    var steps = Math.min(6 * KK, KK * (1 + Math.floor(A.army / 600))) + (A.surge > 0 ? 2 * KK : 0);
    for (var s = 0; s < steps; s++) {
      var t = list[(Math.random() * list.length) | 0];
      var dk = owner[t];
      var D = countries[dk];
      if (dk === ak || !D.alive || sideArr[dk] === 0 || sideArr[dk] === sideArr[ak]) continue;

      var coord = coordOf(ak, dk);
      var coordB = 1 + 0.12 * Math.min(3, coord);
      var dB = defBonus(dk);
      if (coord >= 1 && tickCount - lastJointLog > 20) {
        addLog("⚔ Joint offensive: " + A.name + " + " + coord + " ally vs " + D.name);
        lastJointLog = tickCount;
      }

      var ratio = (A.army * A.tech * coordB) / (D.army * D.tech * 1.25 * dB + 1);
      var lossA = Math.max(0.2 / KK, 0.0045 * D.army * D.tech / KK);
      var lossD = Math.max(0.2 / KK, 0.003 * A.army * A.tech / dB / KK);
      A.army = Math.max(0, A.army - lossA);
      D.army = Math.max(0, D.army - lossD);
      if (Math.random() < ratio / (ratio + 1)) conquerSim(ak, t);
    }
  });

  // რაკეტები
  missileStep();

  // ფლოტი
  navySpawn();
  if (tickCount % 2 === 0) navyDefend();
  navyStep();

  // მოკავშირეების დახმარება
  if (tickCount % 2 === 0) aidStep();

  // ჯარის და რაკეტების აღდგენა
  countries.forEach(function (c) {
    if (!c.alive || c.side === 0) return;
    var regen = c.troops0 * 0.004 + c.gdp * 0.0004 + 0.1;
    if (c.disrupt > 0) { regen *= 0.5; c.disrupt--; }
    c.army = Math.min(armyCap(c), c.army + regen);
    c.missiles = Math.min(c.msl0 * 1.5 + 10, c.missiles + c.gdp * 0.00001 + 0.02);
    if (c.shield > 0) c.shield--;
    if (c.surge > 0) c.surge--;
  });

  if (pending.length) {
    repaintCells(pending);
    pending.length = 0;
  }

  // გამარჯვება: დარჩენილი მხოლოდ ერთი მხარე
  var aliveBy = [0, 0, 0, 0, 0];
  countries.forEach(function (c) { if (c.alive && c.side > 0) aliveBy[c.side]++; });
  var live = [];
  for (var sd = 1; sd <= NSIDES; sd++) {
    if (activeSides[sd] && aliveBy[sd] > 0) live.push(sd);
  }
  if (live.length <= 1) endWar(live.length ? live[0] : 0);

  if (tickCount % 3 === 0 || phase !== "war") updateSideUI();
  if (phase === "war") {
    setMsg("War in progress · tick " + tickCount + " · ⚓ " + fleets.length + " fleets · 🚀 " +
      rockets.length + " · " + speed + "x");
  }
}

function endWar(winner) {
  phase = "over";
  fleets = [];
  shots = [];
  rockets = [];
  updateSideUI();
  if (winner) {
    var st = sideStats(winner);
    el("ovTitle").textContent = SIDE_NAME[winner] + " WINS 🏆";
    el("ovTitle").style.color = SIDE_COL[winner];
    el("ovText").textContent = st.n + " countries survive · " + st.cells + " cells · " + tickCount + " ticks";
    addLog("🏆 " + SIDE_NAME[winner] + " won the war");
  } else {
    el("ovTitle").textContent = "NO WINNER";
    el("ovTitle").style.color = "#fff";
    el("ovText").textContent = "All sides were destroyed.";
  }
  el("overlay").classList.remove("hidden");
  updateSideUI();
}

/* ---------- ინტერფეისი ---------- */

function sideStats(s) {
  var n = 0, tot = 0, cells = 0, army = 0;
  countries.forEach(function (c) {
    if (c.side === s) {
      tot++;
      if (c.alive) { n++; cells += c.cells; army += Math.round(c.army); }
    }
  });
  return { n: n, tot: tot, cells: cells, army: army };
}

function listHtml(s) {
  var arr = countries.filter(function (c) { return c.side === s; });
  arr.sort(function (a, b) { return b.cells - a.cells; });
  var fleetsBy = {};
  fleets.forEach(function (fl) { fleetsBy[fl.k] = (fleetsBy[fl.k] || 0) + 1; });
  var html = "";
  arr.slice(0, 60).forEach(function (c) {
    var k = countries.indexOf(c);
    var amt = phase !== "setup" ? Math.round(c.army) : c.troops0;
    html += '<div class="row' + (c.alive ? "" : " dead") + '"><i style="background:' + c.color + '"></i>' +
      "<span>" + c.name + (c.edited ? " ✎" : "") + (fleetsBy[k] ? " ⚓" + fleetsBy[k] : "") +
      "</span><b>" + c.cells + "</b><em>⚔" + amt + "</em></div>";
  });
  return html || '<div class="empty">— none —</div>';
}

function updateSideUI() {
  var st = [], totCells = 0, s;
  for (s = 1; s <= NSIDES; s++) {
    st[s] = sideStats(s);
    if (st[s].tot) totCells += st[s].cells;
  }
  var chips = "", segs = "", lists = "";
  for (s = 1; s <= NSIDES; s++) {
    if (!st[s].tot) continue;
    chips += '<div class="chip" style="border-color:' + SIDE_COL[s] + '"><b style="color:' + SIDE_COL[s] + '">' +
      SIDE_NAME[s] + "</b><span>" + st[s].n + " countries · " + st[s].cells + " cells</span></div>";
    if (totCells) {
      segs += '<div style="background:' + SIDE_COL[s] + ";width:" + (st[s].cells / totCells * 100) + '%"></div>';
    }
    lists += '<h3 style="color:' + SIDE_COL[s] + '">' + SIDE_NAME[s] + '</h3><div class="lst">' + listHtml(s) + "</div>";
  }
  el("chips").innerHTML = chips || '<span class="hint">Choose a tool and click countries to form sides</span>';
  el("balance").innerHTML = segs;
  el("sideLists").innerHTML = lists || '<div class="empty">No sides yet</div>';

  var lh = "";
  logLines.slice(0, 16).forEach(function (t) { lh += "<div>" + t + "</div>"; });
  el("log").innerHTML = lh;
}

function updatePauseBtn() {
  el("btnPause").textContent = paused ? "▶ RESUME" : "⏸ PAUSE";
}

var TOOL_IDS = { 1: "toolA", 2: "toolB", 3: "toolC", 4: "toolD", 0: "toolN", 9: "toolE" };

function setTool(t) {
  tool = t;
  Object.keys(TOOL_IDS).forEach(function (key) {
    el(TOOL_IDS[key]).classList.toggle("on", +key === t);
  });
}

function toolLabel() {
  if (tool === 9) return "edit";
  return tool ? SIDE_NAME[tool] : "Neutral";
}

function setSpeed(s) {
  speed = s;
  [1, 2, 4, 8].forEach(function (v) {
    el("spd" + v).classList.toggle("on", v === s);
  });
}

function showMode() {
  var war = (phase !== "setup");
  el("tools").classList.toggle("hidden", war);
  el("war").classList.toggle("hidden", !war);
}

/* =====================================================
   რეკლამა: ფანჯარა, საკეტები, განბლოკვა
   ===================================================== */

function injectAdStyles() {
  var st = document.createElement("style");
  st.textContent =
    ".adlocked input{opacity:.55;cursor:pointer;background:#13263d!important}" +
    ".adlockbtn{margin-top:4px;padding:5px 8px;font-size:10px;font-weight:700;letter-spacing:1px;" +
    "color:#ffd45c;background:rgba(255,212,92,.1);border:1px dashed rgba(255,212,92,.6);" +
    "border-radius:6px;cursor:pointer}" +
    ".adlockbtn:hover{background:rgba(255,212,92,.25)}" +
    "#adModal{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;" +
    "background:rgba(2,6,12,.88)}" +
    "#adModal.hidden{display:none!important}" +
    ".adbox{width:420px;max-width:92%;padding:18px;background:#0e1b2c;" +
    "border:1px solid rgba(120,170,220,.35);border-radius:14px;text-align:center;color:#fff}" +
    ".adtag{font-size:11px;letter-spacing:4px;color:#9fc4ea;margin-bottom:10px}" +
    "#adSlot{min-height:200px;display:flex;align-items:center;justify-content:center;border-radius:10px;" +
    "background:linear-gradient(135deg,#1c3a5c,#2a1c4a,#1c3a5c);background-size:300% 300%;" +
    "animation:adbg 4s ease infinite}" +
    "@keyframes adbg{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}" +
    ".adfake b{display:block;font-size:20px;letter-spacing:3px;margin-bottom:6px}" +
    ".adfake span{font-size:12px;color:#c8d8ee}" +
    ".adprog{height:8px;margin:14px 0 8px;background:#2a3442;border-radius:6px;overflow:hidden}" +
    "#adBar{height:100%;width:0;background:linear-gradient(90deg,#43c466,#8fe0a0)}" +
    "#adTxt{font-size:13px;color:#ffd45c;font-weight:700;margin-bottom:12px}" +
    ".adbtns{display:flex;gap:8px;justify-content:center}" +
    ".adbtns button{padding:10px 16px;border:none;border-radius:10px;color:#fff;font-weight:700;" +
    "letter-spacing:1px;cursor:pointer}" +
    "#adClaim{background:linear-gradient(135deg,#43c466,#1f8a3d)}" +
    "#adClaim:disabled{opacity:.4;cursor:not-allowed}" +
    "#adCancel{background:linear-gradient(135deg,#3b4a5e,#27323f)}";
  document.head.appendChild(st);
}

function buildAdModal() {
  var m = document.createElement("div");
  m.id = "adModal";
  m.className = "hidden";
  m.innerHTML =
    '<div class="adbox">' +
    '<div class="adtag">ADVERTISEMENT</div>' +
    '<div id="adSlot"><div class="adfake"><b>YOUR AD HERE</b>' +
    "<span>Demo ad: connect your ad network in window.MW_showRewardedAd</span></div></div>" +
    '<div class="adprog"><div id="adBar"></div></div>' +
    '<div id="adTxt">Reward in 5s</div>' +
    '<div class="adbtns"><button id="adClaim" disabled>✔ UNLOCK</button>' +
    '<button id="adCancel">CANCEL</button></div>' +
    "</div>";
  document.body.appendChild(m);
}

// რეკლამის ჩვენება; onReward გამოიძახება, როცა მომხმარებელმა ნახა
function showRewardedAd(onReward) {
  if (!ADS_ENABLED) { onReward(); return; }
  if (adBusy) return;
  adBusy = true;
  var done = false;

  function finish(ok) {
    if (done) return;
    done = true;
    adBusy = false;
    if (adTimer) { clearInterval(adTimer); adTimer = null; }
    var mm = rawEl("adModal");
    if (mm) mm.classList.add("hidden");
    if (ok) onReward();
  }

  // რეალური რეკლამის ქსელი (თუ ჩართე)
  if (typeof window.MW_showRewardedAd === "function") {
    try {
      window.MW_showRewardedAd(function () { finish(true); }, function () { finish(false); });
      return;
    } catch (e) { /* დემო რეკლამა */ }
  }

  // დემო რეკლამა
  var m = rawEl("adModal"), bar = rawEl("adBar"), txt = rawEl("adTxt");
  var claim = rawEl("adClaim"), cancel = rawEl("adCancel");
  if (!m || !bar || !txt || !claim || !cancel) { finish(true); return; }
  claim.disabled = true;
  bar.style.width = "0%";
  txt.textContent = "Reward in " + AD_SECONDS + "s";
  m.classList.remove("hidden");
  var t0 = performance.now(), dur = AD_SECONDS * 1000;
  adTimer = setInterval(function () {
    var el2 = performance.now() - t0;
    if (el2 >= dur) {
      clearInterval(adTimer);
      adTimer = null;
      bar.style.width = "100%";
      txt.textContent = "✔ Reward ready";
      claim.disabled = false;
    } else {
      bar.style.width = (el2 / dur * 100) + "%";
      txt.textContent = "Reward in " + Math.ceil((dur - el2) / 1000) + "s";
    }
  }, 100);
  claim.onclick = function () { finish(true); };
  cancel.onclick = function () { finish(false); };
}

function setLocked(id, locked) {
  var inp = rawEl(id);
  if (!inp) return;
  inp.readOnly = locked;
  var lab = inp.parentNode;
  if (lab && lab.classList) lab.classList.toggle("adlocked", locked);
  var btn = lab && lab.querySelector ? lab.querySelector(".adlockbtn") : null;
  if (btn) btn.style.display = locked ? "" : "none";
}

function requestUnlock(id, cb) {
  if (!ADS_ENABLED || adUnlocked[id]) { if (cb) cb(); return; }
  showRewardedAd(function () {
    adUnlocked[id] = true;
    if (EDIT_FIELDS.indexOf(id) >= 0) {
      setLocked(id, false);
      var inp = rawEl(id);
      if (inp) inp.focus();
    }
    if (cb) cb();
  });
}

function resetLocks() {
  adUnlocked = {};
  EDIT_FIELDS.forEach(function (id) { setLocked(id, ADS_ENABLED); });
}

function initAdUI() {
  injectAdStyles();
  buildAdModal();
  EDIT_FIELDS.forEach(function (id) {
    var inp = rawEl(id);
    if (!inp || !inp.parentNode) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "adlockbtn";
    btn.textContent = "🔒 WATCH AD TO EDIT";
    btn.addEventListener("click", function (e) { e.preventDefault(); requestUnlock(id); });
    inp.parentNode.appendChild(btn);
    inp.addEventListener("mousedown", function (e) {
      if (inp.readOnly) { e.preventDefault(); requestUnlock(id); }
    });
    inp.addEventListener("focus", function () {
      if (inp.readOnly) { inp.blur(); requestUnlock(id); }
    });
  });
  // დაშორება ახლა კილომეტრებშია
  var rl = rawEl("edRange");
  if (rl && rl.parentNode && rl.parentNode.childNodes[0] && rl.parentNode.childNodes[0].nodeType === 3) {
    rl.parentNode.childNodes[0].nodeValue = "Missile range (km)\n";
  }
  resetLocks();
}

/* ---------- ქვეყნის რედაქტორი ---------- */

function openEditor(k) {
  if (phase !== "setup") { setMsg("Edit countries before the war starts."); return; }
  edK = k;
  var c = countries[k];
  el("edTitle").textContent = c.name + (c.edited ? " ✎" : "");
  el("edSide").value = String(c.side);
  el("edPop").value = +c.pop.toFixed(3);
  el("edGdp").value = +c.gdp.toFixed(1);
  el("edArmy").value = c.troops0;
  el("edTech").value = c.tech.toFixed(2);
  el("edMsl").value = c.msl0;
  el("edRange").value = Math.round(c.mrange * 55 / K);
  el("edAdef").value = Math.round(c.adef * 100);
  resetLocks();
  el("editor").classList.remove("hidden");
}

function closeEditor() {
  el("editor").classList.add("hidden");
  edK = -1;
}

function readNum(id) {
  var x = parseFloat(el(id).value);
  return isFinite(x) ? x : null;
}

function applyEditor() {
  if (edK < 0) return;
  var c = countries[edK];
  var pop = readNum("edPop"), gdp = readNum("edGdp"), army = readNum("edArmy");
  var tech = readNum("edTech"), msl = readNum("edMsl"), rng = readNum("edRange"), ad = readNum("edAdef");

  if (pop !== null && pop > 0) c.pop = pop;
  if (gdp !== null && gdp >= 0) c.gdp = gdp;
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  if (army !== null && army >= 0) c.troops0 = Math.round(army);
  if (tech !== null && tech > 0) c.tech = Math.min(4, tech);
  if (msl !== null && msl >= 0) c.msl0 = Math.round(msl);
  if (rng !== null && rng >= 0) c.mrange = rng * K / 55;
  if (ad !== null) c.adef = Math.max(0, Math.min(0.95, ad / 100));
  c.power0 = c.troops0 * c.tech;
  c.edited = true;
  setSide(edK, parseInt(el("edSide").value, 10) || 0);

  var all = loadCustomAll();
  all[c.name] = toSaved(c);
  saveCustomAll(all);

  setMsg(c.name + " updated ✎");
  closeEditor();
  updateSideUI();
}

function autoEditor() {
  if (edK < 0) return;
  var c = countries[edK];
  var pop = readNum("edPop"), gdp = readNum("edGdp");
  if (pop !== null && pop > 0) c.pop = pop;
  if (gdp !== null && gdp >= 0) c.gdp = gdp;
  autoFromEconomy(c);
  el("edArmy").value = c.troops0;
  el("edTech").value = c.tech.toFixed(2);
  el("edMsl").value = c.msl0;
  el("edRange").value = Math.round(c.mrange * 55 / K);
  el("edAdef").value = Math.round(c.adef * 100);
}

function resetEditor() {
  if (edK < 0) return;
  var c = countries[edK];
  var d = c.def;
  c.pop = d.pop;
  c.gdp = d.gdp;
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  c.troops0 = d.troops0;
  c.tech = d.tech;
  c.msl0 = d.msl0;
  c.mrange = d.mrange;
  c.adef = d.adef;
  c.power0 = c.troops0 * c.tech;
  c.edited = false;
  var all = loadCustomAll();
  delete all[c.name];
  saveCustomAll(all);
  openEditor(edK);
  updateSideUI();
}

/* ---------- თამაშის მდგომარეობა ---------- */

function clearSides() {
  countries.forEach(function (c, k) { setSide(k, 0); });
  updateSideUI();
}

function randomSides() {
  clearSides();
  var pool = [];
  countries.forEach(function (c, k) { if (c.cells > 120 * KK) pool.push(k); });
  for (var q = pool.length - 1; q > 0; q--) {
    var z = (Math.random() * (q + 1)) | 0, tmp = pool[q];
    pool[q] = pool[z];
    pool[z] = tmp;
  }
  var ns = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (var n = 0; n < Math.min(12, pool.length); n++) setSide(pool[n], (n % ns) + 1);
  updateSideUI();
  setMsg("Random sides assigned. Adjust them or press START WAR.");
}

function resetToSetup() {
  owner.set(ownerInit);
  countries.forEach(function (c) {
    c.cells = c.n0;
    c.sx = c.sx0;
    c.sy = c.sy0;
    c.alive = true;
    c.army = 0;
    c.missiles = 0;
    c.shield = 0;
    c.surge = 0;
    c.disrupt = 0;
  });
  phase = "setup";
  paused = false;
  acc = 0;
  noFront = 0;
  tickCount = 0;
  flashes = [];
  frontList = [];
  pending = [];
  fleets = [];
  navalFx = [];
  arcs = [];
  shots = [];
  rockets = [];
  lastAidLog = -99;
  lastJointLog = -99;
  lastMslLog = {};
  logLines = [];
  el("overlay").classList.add("hidden");
  updatePauseBtn();
  setSpeed(1);
  showMode();
  dirty = true;
  updateSideUI();
  setMsg("Pick a tool, then click countries on the map.");
}

function startWar() {
  var cnt = [0, 0, 0, 0, 0], active = 0, s;
  countries.forEach(function (c) { if (c.side > 0) cnt[c.side]++; });
  for (s = 1; s <= NSIDES; s++) {
    activeSides[s] = cnt[s] > 0;
    if (activeSides[s]) active++;
  }
  if (active < 2) {
    setMsg("Choose countries for at least two different sides.");
    return;
  }
  countries.forEach(function (c) {
    c.army = c.troops0;
    c.missiles = c.msl0;
    c.shield = 0;
    c.surge = 0;
    c.disrupt = 0;
  });
  phase = "war";
  paused = false;
  acc = 0;
  noFront = 0;
  tickCount = 0;
  fleets = [];
  navalFx = [];
  arcs = [];
  shots = [];
  rockets = [];
  lastMslLog = {};
  logLines = [];
  addLog("⚔ The war begins: " + active + " sides");
  updatePauseBtn();
  showMode();
  updateSideUI();
  setMsg("War in progress…");
}

/* ---------- მაუსი ---------- */

function canvasPoint(e) {
  var rc = cv.getBoundingClientRect();
  return {
    x: (e.clientX - rc.left) * cv.width / rc.width,
    y: (e.clientY - rc.top) * cv.height / rc.height
  };
}

function cellFromEvent(e) {
  if (!landList.length) return -1;
  var p = canvasPoint(e);
  var x = (p.x - view.x) / view.z, y = (p.y - view.y) / view.z;
  var c = Math.floor(x / CELL), r = Math.floor(y / CELL);
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return -1;
  var i = r * COLS + c;
  return land[i] ? i : -1;
}

function setHover(k) {
  if (k === hoverK) return;
  hoverK = k;
  hoverCells = [];
  if (k >= 0 && phase === "setup") {
    for (var n = 0; n < landList.length; n++) {
      if (owner[landList[n]] === k) hoverCells.push(landList[n]);
    }
  }
}

function showTip(e, i) {
  var tip = el("tip");
  if (i < 0) { tip.classList.add("hidden"); return; }
  var C = countries[owner[i]];
  var sname = C.side ? SIDE_NAME[C.side] : "Neutral";
  var curMsl = phase === "setup" ? C.msl0 : Math.floor(C.missiles);
  var text = "<b>" + C.name + "</b> · " + sname + (C.edited ? " ✎" : "") +
    "<br>Population: " + fmtPop(C.pop) + " · GDP: " + fmtGdp(C.gdp) +
    "<br>Military rank: " + (C.rank ? "#" + C.rank : "—") + " · Power: " + fmtPow(C.power0) +
    "<br>Soldier quality: " + C.tech.toFixed(2) + " · Cells: " + C.cells +
    "<br>Missiles: " + curMsl + " · Range ~" + Math.round(C.mrange * 55 / K) + " km · Air def " + Math.round(C.adef * 100) + "%";
  if (phase !== "setup") text += "<br>Army: " + Math.round(C.army) + "k";
  else text += "<br>Army: " + C.troops0 + "k<br>Click to " + (tool === 9 ? "edit" : "set as " + toolLabel());
  tip.innerHTML = text;
  tip.classList.remove("hidden");
  var box = el("mapBox").getBoundingClientRect();
  var left = e.clientX - box.left + 14, top = e.clientY - box.top + 14;
  if (left > box.width - 260) left = e.clientX - box.left - 260;
  tip.style.left = left + "px";
  tip.style.top = top + "px";
}

function onMapClick(i) {
  if (i < 0 || phase !== "setup") return;
  var k = owner[i];
  if (tool === 9) { openEditor(k); return; }
  setSide(k, tool);
  updateSideUI();
  setMsg(countries[k].name + " → " + (tool ? SIDE_NAME[tool] : "Neutral"));
}

cv.addEventListener("pointerdown", function (e) {
  if (!landList.length) return;
  pdrag = { cx: e.clientX, cy: e.clientY, vx: view.x, vy: view.y, moved: false, btn: e.button };
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
});

cv.addEventListener("pointermove", function (e) {
  if (pdrag) {
    var dxp = e.clientX - pdrag.cx, dyp = e.clientY - pdrag.cy;
    if (!pdrag.moved && Math.sqrt(dxp * dxp + dyp * dyp) > 5) pdrag.moved = true;
    if (pdrag.moved) {
      if (view.z > 1) {
        var rc = cv.getBoundingClientRect();
        view.x = pdrag.vx + dxp * cv.width / rc.width;
        view.y = pdrag.vy + dyp * cv.height / rc.height;
        clampView();
        el("tip").classList.add("hidden");
      }
      return;
    }
  }
  var i = cellFromEvent(e);
  showTip(e, i);
  setHover(i >= 0 ? owner[i] : -1);
});

cv.addEventListener("pointerup", function (e) {
  var d = pdrag;
  pdrag = null;
  try { cv.releasePointerCapture(e.pointerId); } catch (err) {}
  if (!d || d.moved || d.btn !== 0) return;
  onMapClick(cellFromEvent(e));
});

cv.addEventListener("pointercancel", function () { pdrag = null; });
cv.addEventListener("pointerleave", function () {
  if (pdrag) return;
  el("tip").classList.add("hidden");
  setHover(-1);
});

cv.addEventListener("wheel", function (e) {
  e.preventDefault();
  if (!landList.length) return;
  var p = canvasPoint(e);
  zoomAt(p.x, p.y, e.deltaY < 0 ? 1.25 : 1 / 1.25);
}, { passive: false });

cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });

/* ---------- მთავარი ციკლი ---------- */

function loop(ts) {
  if (!lastTs) lastTs = ts;
  var dt = ts - lastTs;
  lastTs = ts;
  if (dt > 200) dt = 200;

  if (!lobbyOpen && landList.length) {
    if (phase === "war" && !paused) {
      acc += dt * speed;
      var guard = 0;
      while (acc >= TICK_MS && guard++ < 4) {
        acc -= TICK_MS;
        simTick();
        if (phase !== "war" || paused) break;
      }
      if (acc > TICK_MS * 4) acc = 0;
    }
    render();
  }
  requestAnimationFrame(loop);
}

/* ---------- ღილაკები ---------- */

el("zIn").addEventListener("click", function () { zoomAt(cv.width / 2, cv.height / 2, 1.5); });
el("zOut").addEventListener("click", function () { zoomAt(cv.width / 2, cv.height / 2, 1 / 1.5); });
el("zReset").addEventListener("click", function () { view.z = 1; view.x = 0; view.y = 0; });

el("toolA").addEventListener("click", function () { setTool(1); });
el("toolB").addEventListener("click", function () { setTool(2); });
el("toolC").addEventListener("click", function () { setTool(3); });
el("toolD").addEventListener("click", function () { setTool(4); });
el("toolN").addEventListener("click", function () { setTool(0); });
el("toolE").addEventListener("click", function () { setTool(9); });
el("btnRandom").addEventListener("click", randomSides);
el("btnClear").addEventListener("click", function () { clearSides(); setMsg("All countries are neutral again."); });
el("btnStart").addEventListener("click", startWar);

el("btnPause").addEventListener("click", function () {
  if (phase !== "war") return;
  paused = !paused;
  if (!paused) noFront = 0;
  updatePauseBtn();
});
[1, 2, 4, 8].forEach(function (v) {
  el("spd" + v).addEventListener("click", function () { setSpeed(v); });
});
el("btnRestart").addEventListener("click", resetToSetup);
el("btnAgain").addEventListener("click", resetToSetup);

el("edApply").addEventListener("click", applyEditor);
el("edAuto").addEventListener("click", function () { requestUnlock("auto", autoEditor); });
el("edReset").addEventListener("click", resetEditor);
el("edClose").addEventListener("click", closeEditor);

el("btnMenu").addEventListener("click", function () {
  lobbyOpen = true;
  el("lobby").classList.remove("hidden");
  el("mainMenu").style.display = "flex";
  el("helpMenu").style.display = "none";
});

el("btnPlay").addEventListener("click", function () {
  lobbyOpen = false;
  el("lobby").classList.add("hidden");
  resetToSetup();
});
el("btnHelp").addEventListener("click", function () {
  el("mainMenu").style.display = "none";
  el("helpMenu").style.display = "flex";
});
el("btnHelpBack").addEventListener("click", function () {
  el("helpMenu").style.display = "none";
  el("mainMenu").style.display = "flex";
});

initAdUI();
showMode();
updateSideUI();
requestAnimationFrame(loop);
loadWorld(0);
