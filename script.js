const gameCanvas = document.getElementById("map");
const ctx = gameCanvas.getContext("2d");

const W = 160;
const H = 100;
const SIZE = 7;

const colors = {
  sea: "#183452",
  neutral: "#778568",
  player: "#287dcc",
  red: "#d64b4b",
  green: "#36a66b",
  purple: "#9660c9",
  orange: "#d58a35",
  pink: "#d65c9d"
};

const botColors = [
  colors.red,
  colors.green,
  colors.purple,
  colors.orange,
  colors.pink
];

let map = [];
let cities = [];
let factories = [];
let ports = [];
let ships = [];
let defensePosts = [];
let bots = [];

let gameStarted = false;
let startedNation = false;
let aiDifficulty = "medium";

let player = { army: 100, gold: 500 };

let selectedShipTarget = null;
let buildingMode = null;

let zoom = 1;
let offsetX = 0;
let offsetY = 0;

let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

const DEFENSE_RADIUS = 5;

const lobby = document.getElementById("lobby");
const difficultyMenu = document.getElementById("difficultyMenu");
const lobbyMessage = document.getElementById("lobbyMessage");
const gameUI = document.getElementById("gameUI");
const bottomBar = document.getElementById("bottomBar");

const mainMenuView = document.getElementById("mainMenuView");
const multiplayerMenu = document.getElementById("multiplayerMenu");
const roomLobby = document.getElementById("roomLobby");

let selectedMap = "world";
let currentRoomCode = "";
let isReady = false;

// =====================================================
// SHARP ORGANIC MAP BORDERS + TERRAIN RELIEF
// NO BLUR
// =====================================================

let smoothMapCanvas = null;
let smoothMapCacheKey = "";

const SMOOTH_SCALE = 4;

function terrainNoise(x, y) {
  const value =
    Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;

  return value - Math.floor(value);
}

function getMapOwnerKey() {
  let key = "";

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      key += map[y][x].owner + "|";
    }
  }

  return key;
}

function getVerticalBorderOffset(edgeX, segmentY, localY) {
  const t = localY / SIZE;
  const envelope = Math.sin(Math.PI * t);

  const wave =
    Math.sin(edgeX * 2.17 + segmentY * 1.83 + localY * 0.38) * 0.65 +
    Math.sin(edgeX * 0.91 - segmentY * 2.71 + localY * 0.19) * 0.35;

  return wave * (1.65 * SIZE / 10) * envelope;
}

function getHorizontalBorderOffset(edgeY, segmentX, localX) {
  const t = localX / SIZE;
  const envelope = Math.sin(Math.PI * t);

  const wave =
    Math.sin(edgeY * 2.31 + segmentX * 1.67 + localX * 0.36) * 0.65 +
    Math.sin(edgeY * 0.83 - segmentX * 2.53 + localX * 0.21) * 0.35;

  return wave * (1.65 * SIZE / 10) * envelope;
}

function addMapSidePoints(points, side, x, y, hasBorder) {
  const steps = [
    0,
    SIZE * 0.2,
    SIZE * 0.4,
    SIZE * 0.6,
    SIZE * 0.8,
    SIZE
  ];

  if (side === "top") {
    steps.forEach(localX => {
      const offset = hasBorder
        ? getHorizontalBorderOffset(y, x, localX)
        : 0;

      points.push([
        (x * SIZE + localX) * SMOOTH_SCALE,
        (y * SIZE + offset) * SMOOTH_SCALE
      ]);
    });
  }

  if (side === "right") {
    steps.forEach(localY => {
      const offset = hasBorder
        ? getVerticalBorderOffset(x + 1, y, localY)
        : 0;

      points.push([
        ((x + 1) * SIZE + offset) * SMOOTH_SCALE,
        (y * SIZE + localY) * SMOOTH_SCALE
      ]);
    });
  }

  if (side === "bottom") {
    [...steps].reverse().forEach(localX => {
      const offset = hasBorder
        ? getHorizontalBorderOffset(y + 1, x, localX)
        : 0;

      points.push([
        (x * SIZE + localX) * SMOOTH_SCALE,
        ((y + 1) * SIZE + offset) * SMOOTH_SCALE
      ]);
    });
  }

  if (side === "left") {
    [...steps].reverse().forEach(localY => {
      const offset = hasBorder
        ? getVerticalBorderOffset(x, y, localY)
        : 0;

      points.push([
        (x * SIZE + offset) * SMOOTH_SCALE,
        (y * SIZE + localY) * SMOOTH_SCALE
      ]);
    });
  }
}

function getSmoothMapCanvas() {
  const key = getMapOwnerKey();

  if (smoothMapCanvas && smoothMapCacheKey === key) {
    return smoothMapCanvas;
  }

  const scale = SMOOTH_SCALE;

  const canvas = document.createElement("canvas");
  canvas.width = W * SIZE * scale;
  canvas.height = H * SIZE * scale;

  const mapCtx = canvas.getContext("2d");

  mapCtx.fillStyle = colors.sea;
  mapCtx.fillRect(0, 0, canvas.width, canvas.height);

  mapCtx.lineJoin = "round";
  mapCtx.lineCap = "round";

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tile = map[y][x];
      const owner = tile.owner;

      const topOwner = valid(x, y - 1)
        ? map[y - 1][x].owner
        : "sea";

      const rightOwner = valid(x + 1, y)
        ? map[y][x + 1].owner
        : "sea";

      const bottomOwner = valid(x, y + 1)
        ? map[y + 1][x].owner
        : "sea";

      const leftOwner = valid(x - 1, y)
        ? map[y][x - 1].owner
        : "sea";

      const points = [];

      addMapSidePoints(points, "top", x, y, topOwner !== owner);
      addMapSidePoints(points, "right", x, y, rightOwner !== owner);
      addMapSidePoints(points, "bottom", x, y, bottomOwner !== owner);
      addMapSidePoints(points, "left", x, y, leftOwner !== owner);

      if (!points.length) continue;

      const fillColor =
        colors[owner] ||
        (botColors.includes(owner) ? owner : colors.sea);

      mapCtx.beginPath();
      mapCtx.moveTo(points[0][0], points[0][1]);

      for (let i = 1; i < points.length; i++) {
        mapCtx.lineTo(points[i][0], points[i][1]);
      }

      mapCtx.closePath();

      mapCtx.fillStyle = fillColor;
      mapCtx.fill();

      mapCtx.strokeStyle = fillColor;
      mapCtx.lineWidth = 0.45 * scale;
      mapCtx.stroke();
    }
  }

  mapCtx.lineWidth = 0.65 * scale;
  mapCtx.strokeStyle = "rgba(25, 35, 30, 0.48)";

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const owner = map[y][x].owner;

      if (x + 1 < W && map[y][x + 1].owner !== owner) {
        mapCtx.beginPath();

        for (let localY = 0; localY <= SIZE; localY += 1) {
          const px =
            ((x + 1) * SIZE +
              getVerticalBorderOffset(x + 1, y, localY)) * scale;

          const py = (y * SIZE + localY) * scale;

          if (localY === 0) mapCtx.moveTo(px, py);
          else mapCtx.lineTo(px, py);
        }

        mapCtx.stroke();
      }

      if (y + 1 < H && map[y + 1][x].owner !== owner) {
        mapCtx.beginPath();

        for (let localX = 0; localX <= SIZE; localX += 1) {
          const px = (x * SIZE + localX) * scale;

          const py =
            ((y + 1) * SIZE +
              getHorizontalBorderOffset(y + 1, x, localX)) * scale;

          if (localX === 0) mapCtx.moveTo(px, py);
          else mapCtx.lineTo(px, py);
        }

        mapCtx.stroke();
      }
    }
  }

  smoothMapCanvas = canvas;
  smoothMapCacheKey = key;

  return smoothMapCanvas;
}

function drawSmoothMap() {
  const mapCanvas = getSmoothMapCanvas();

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.drawImage(
    mapCanvas,
    0,
    0,
    mapCanvas.width,
    mapCanvas.height,
    0,
    0,
    W * SIZE,
    H * SIZE
  );

  ctx.restore();
}

// =====================================================
// TERRAIN RELIEF
// =====================================================

function drawTerrainRelief() {
  ctx.save();

  for (let y = 2; y < H - 2; y += 3) {
    for (let x = 2; x < W - 2; x += 3) {
      if (map[y][x].owner === "sea") continue;

      const noise = terrainNoise(x, y);

      const px = x * SIZE + SIZE / 2;
      const py = y * SIZE + SIZE / 2;

      const radius = SIZE * (1 + noise * 1.7);

      const gradient = ctx.createRadialGradient(
        px - SIZE * 0.4,
        py - SIZE * 0.5,
        SIZE * 0.1,
        px,
        py,
        radius
      );

      gradient.addColorStop(0, "rgba(230,235,190,0.12)");
      gradient.addColorStop(0.55, "rgba(190,205,150,0.055)");
      gradient.addColorStop(1, "rgba(30,50,30,0)");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let y = 2; y < H - 2; y += 2) {
    for (let x = 2; x < W - 2; x += 2) {
      if (map[y][x].owner === "sea") continue;

      const noise = terrainNoise(x * 3, y * 7);
      if (noise < 0.965) continue;

      const px = x * SIZE + SIZE / 2;
      const py = y * SIZE + SIZE / 2;
      const mountainSize = SIZE * (0.5 + noise * 0.5);

      ctx.fillStyle = "rgba(20,30,25,0.28)";
      ctx.beginPath();
      ctx.moveTo(px - mountainSize, py + mountainSize * 0.55);
      ctx.lineTo(px + mountainSize * 0.8, py + mountainSize * 0.65);
      ctx.lineTo(px + mountainSize * 0.2, py - mountainSize * 0.7);
      ctx.closePath();
      ctx.fill();

      const mountainGradient = ctx.createLinearGradient(
        px - mountainSize,
        py + mountainSize,
        px,
        py - mountainSize
      );

      mountainGradient.addColorStop(0, "rgba(75,85,70,0.75)");
      mountainGradient.addColorStop(0.55, "rgba(145,150,125,0.85)");
      mountainGradient.addColorStop(1, "rgba(225,225,205,0.95)");

      ctx.fillStyle = mountainGradient;
      ctx.beginPath();
      ctx.moveTo(px - mountainSize, py + mountainSize * 0.5);
      ctx.lineTo(px, py - mountainSize);
      ctx.lineTo(px + mountainSize, py + mountainSize * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(245,245,225,0.8)";
      ctx.beginPath();
      ctx.moveTo(px, py - mountainSize);
      ctx.lineTo(px - mountainSize * 0.3, py - mountainSize * 0.25);
      ctx.lineTo(px + mountainSize * 0.1, py - mountainSize * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  }

  for (let y = 1; y < H - 1; y += 4) {
    for (let x = 1; x < W - 1; x += 4) {
      if (map[y][x].owner === "sea") continue;

      const noise = terrainNoise(x * 11, y * 13);
      if (noise < 0.42) continue;

      const px = x * SIZE + SIZE / 2;
      const py = y * SIZE + SIZE / 2;
      const radius = SIZE * (0.7 + noise * 0.7);

      const hill = ctx.createRadialGradient(
        px - SIZE * 0.3,
        py - SIZE * 0.3,
        SIZE * 0.1,
        px,
        py,
        radius
      );

      hill.addColorStop(0, "rgba(225,230,185,0.17)");
      hill.addColorStop(0.65, "rgba(140,160,105,0.09)");
      hill.addColorStop(1, "rgba(45,65,35,0)");

      ctx.fillStyle = hill;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

// =====================================================
// CANVAS
// =====================================================

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;

  gameCanvas.width = window.innerWidth * dpr;
  gameCanvas.height = window.innerHeight * dpr;

  gameCanvas.style.width = window.innerWidth + "px";
  gameCanvas.style.height = window.innerHeight + "px";

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setMessage(message) {
  const el = document.getElementById("message");
  if (el) el.textContent = message;
}

// =====================================================
// MENU HELPERS
// =====================================================

function showMenu(menu) {
  if (mainMenuView) mainMenuView.style.display = "none";
  if (multiplayerMenu) multiplayerMenu.style.display = "none";
  if (roomLobby) roomLobby.style.display = "none";

  difficultyMenu.style.display = "none";

  if (menu) menu.style.display = "flex";
}

document.getElementById("singleplayer").onclick = () => {
  showMenu(difficultyMenu);
  lobbyMessage.textContent = "";
};

document.getElementById("back").onclick = () => {
  showMenu(mainMenuView);
  lobbyMessage.textContent = "";
};

document.getElementById("easy").onclick = () => startGame("easy");
document.getElementById("medium").onclick = () => startGame("medium");
document.getElementById("hard").onclick = () => startGame("hard");

document.getElementById("settings").onclick = () => {
  lobbyMessage.textContent = "SETTINGS - COMING SOON...";

  setTimeout(() => {
    lobbyMessage.textContent = "";
  }, 3000);
};

// =====================================================
// BUILDING BUTTONS
// =====================================================

(function addBuildingInterface() {
  const portButton = document.createElement("button");
  portButton.id = "buildPort";
  portButton.type = "button";
  portButton.innerHTML = "⚓ PORT <span>3</span>";

  const defenseButton = document.createElement("button");
  defenseButton.id = "buildDefense";
  defenseButton.type = "button";
  defenseButton.innerHTML = "🛡️ DEFENSE <span>4</span>";

  const cityButton = document.getElementById("buildCity");

  if (cityButton && cityButton.parentNode) {
    cityButton.parentNode.insertBefore(portButton, cityButton.nextSibling);
    cityButton.parentNode.insertBefore(defenseButton, portButton.nextSibling);
  } else if (bottomBar) {
    bottomBar.appendChild(portButton);
    bottomBar.appendChild(defenseButton);
  }

  const portCounter = document.createElement("div");
  portCounter.className = "resource";
  portCounter.id = "portCounter";
  portCounter.innerHTML = '⚓ PORTS: <b id="portCount">0</b>';

  const defenseCounter = document.createElement("div");
  defenseCounter.className = "resource";
  defenseCounter.id = "defenseCounter";
  defenseCounter.innerHTML = '🛡️ DEFENSE: <b id="defenseCount">0</b>';

  if (bottomBar) {
    bottomBar.appendChild(portCounter);
    bottomBar.appendChild(defenseCounter);
  }

  const style = document.createElement("style");

  style.textContent = `
    #buildPort {
      background: linear-gradient(135deg, #246b85, #153d55);
      border: 1px solid #5ab4d5;
      color: white;
      border-radius: 6px;
      padding: 11px 15px;
      font-weight: bold;
      cursor: pointer;
    }

    #buildPort:hover { background: #287fa3; }

    #buildDefense {
      background: linear-gradient(135deg, #386d58, #193e35);
      border: 1px solid #69c99b;
      color: white;
      border-radius: 6px;
      padding: 11px 15px;
      font-weight: bold;
      cursor: pointer;
    }

    #buildDefense:hover { background: #287b59; }

    #buildPort span,
    #buildDefense span {
      color: #ffd45c;
      margin-left: 5px;
    }

    #portCounter,
    #defenseCounter {
      font-size: 14px;
      font-weight: bold;
      white-space: nowrap;
    }

    #portCounter b { color: #ffd45c; }
    #defenseCounter b { color: #75e5a7; }

    @media (max-width: 650px) {
      #buildPort,
      #buildDefense {
        padding: 9px;
        font-size: 11px;
      }

      #portCounter,
      #defenseCounter {
        font-size: 11px;
      }
    }
  `;

  document.head.appendChild(style);
})();

// =====================================================
// START GAME
// =====================================================

function startGame(difficulty) {
  aiDifficulty = difficulty || "medium";

  gameStarted = true;
  startedNation = false;

  player = { army: 100, gold: 500 };

  selectedShipTarget = null;
  buildingMode = null;

  smoothMapCanvas = null;
  smoothMapCacheKey = "";

  lobby.style.display = "none";
  difficultyMenu.style.display = "none";

  gameUI.style.display = "block";
  bottomBar.style.display = "flex";

  generateMap();
  createBots();
  centerMap();
  updateStats();

  setMessage("CHOOSE AN UNCLAIMED LAND TILE TO START!");
}

// =====================================================
// STATS
// =====================================================

function updateStats() {
  const armyEl = document.getElementById("army");
  const goldEl = document.getElementById("gold");

  if (armyEl) armyEl.textContent = player.army;
  if (goldEl) goldEl.textContent = player.gold;

  updateBottomBar();
}

function updateBottomBar() {
  const bottomGold = document.getElementById("bottomGold");
  const bottomArmy = document.getElementById("bottomArmy");
  const cityCount = document.getElementById("cityCount");
  const factoryCount = document.getElementById("factoryCount");

  if (bottomGold) bottomGold.textContent = player.gold;
  if (bottomArmy) bottomArmy.textContent = player.army;

  if (cityCount) {
    cityCount.textContent =
      cities.filter(c => c.owner === "player").length;
  }

  if (factoryCount) {
    factoryCount.textContent =
      factories.filter(f => f.owner === "player").length;
  }

  const portCount = document.getElementById("portCount");
  if (portCount) {
    portCount.textContent =
      ports.filter(p => p.owner === "player").length;
  }

  const defenseCount = document.getElementById("defenseCount");
  if (defenseCount) {
    defenseCount.textContent =
      defensePosts.filter(p => p.owner === "player").length;
  }
}

// =====================================================
// HELPERS
// =====================================================

function valid(x, y) {
  return x >= 0 && x < W && y >= 0 && y < H;
}

function ownsLand(x, y, owner) {
  return valid(x, y) && map[y][x].owner === owner;
}

function getNeighbors(x, y) {
  return [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1]
  ].filter(([nx, ny]) => valid(nx, ny));
}

function isCoastal(x, y) {
  if (!valid(x, y) || map[y][x].owner !== "player") {
    return false;
  }

  return getNeighbors(x, y).some(([nx, ny]) => {
    return map[ny][nx].owner === "sea";
  });
}

function isProtectedByDefensePost(x, y) {
  return defensePosts.some(post => {
    if (post.owner !== "player") return false;

    const dx = x - post.x;
    const dy = y - post.y;

    return Math.sqrt(dx * dx + dy * dy) <= DEFENSE_RADIUS;
  });
}

// =====================================================
// MAP GENERATION
// =====================================================

function generateMap() {
  map = [];
  cities = [];
  factories = [];
  ports = [];
  ships = [];
  defensePosts = [];
  bots = [];

  smoothMapCanvas = null;
  smoothMapCacheKey = "";

  const mode = selectedMap || "world";

  for (let y = 0; y < H; y++) {
    map[y] = [];

    for (let x = 0; x < W; x++) {
      const nx = (x + 0.5) / W;
      const ny = (y + 0.5) / H;

      const land = isLandAt(nx, ny, mode);

      map[y][x] = {
        owner: land ? "neutral" : "sea",
        city: false,
        factory: false,
        port: false,
        defensePost: false
      };
    }
  }
}

function createBots() {
  const positions = [
    [24, 20],
    [128, 20],
    [24, 75],
    [128, 75],
    [80, 13]
  ];

  positions.forEach((pos, i) => {
    const bot = {
      color: botColors[i],
      army: 100,
      gold: 300,
      alive: true,
      level: 1,
      allied: false,
      angry: false
    };

    bots.push(bot);

    let bestTile = null;
    let bestDistance = Infinity;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (map[y][x].owner !== "neutral") continue;

        const distance =
          Math.abs(x - pos[0]) + Math.abs(y - pos[1]);

        if (distance < bestDistance) {
          bestDistance = distance;
          bestTile = { x, y };
        }
      }
    }

    if (!bestTile) return;

    for (let y = bestTile.y - 1; y <= bestTile.y + 1; y++) {
      for (let x = bestTile.x - 1; x <= bestTile.x + 1; x++) {
        if (valid(x, y) && map[y][x].owner === "neutral") {
          map[y][x].owner = bot.color;
        }
      }
    }
  });

  smoothMapCacheKey = "";
}

// =====================================================
// DRAWING
// =====================================================

function draw() {
  drawSmoothMap();
  drawTerrainRelief();

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tile = map[y][x];

      if (tile.city) drawCity(x, y);
      if (tile.factory) drawFactory(x, y);
      if (tile.port) drawPort(x, y);
      if (tile.defensePost) drawDefensePost(x, y);
    }
  }

  defensePosts.forEach(post => {
    if (post.owner !== "player") return;

    const centerX = post.x * SIZE + SIZE / 2;
    const centerY = post.y * SIZE + SIZE / 2;

    ctx.beginPath();
    ctx.arc(
      centerX,
      centerY,
      DEFENSE_RADIUS * SIZE,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(70, 220, 140, 0.08)";
    ctx.fill();

    ctx.strokeStyle = "rgba(90, 255, 160, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineWidth = 1;
  });

  ships.forEach(ship => {
    const s = SIZE / 10;

    ctx.fillStyle = "#e9f5ff";
    ctx.fillRect(
      ship.x * SIZE + 2 * s,
      ship.y * SIZE + 2 * s,
      6 * s,
      6 * s
    );

    ctx.fillStyle = "#24394d";
    ctx.fillRect(
      ship.x * SIZE + 3 * s,
      ship.y * SIZE + 4 * s,
      4 * s,
      2 * s
    );
  });

  if (selectedShipTarget) {
    ctx.strokeStyle = "#ffe36a";
    ctx.lineWidth = 2;

    ctx.strokeRect(
      selectedShipTarget.x * SIZE,
      selectedShipTarget.y * SIZE,
      SIZE,
      SIZE
    );

    ctx.lineWidth = 1;
  }
}

function drawCity(x, y) {
  const px = x * SIZE;
  const py = y * SIZE;
  const s = SIZE / 10;

  ctx.fillStyle = "#168f7a";
  ctx.beginPath();
  ctx.arc(px + 5 * s, py + 5 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#263b43";
  ctx.fillRect(px + 1 * s, py + 3 * s, 3 * s, 5 * s);
  ctx.fillRect(px + 5 * s, py + 1 * s, 3 * s, 7 * s);

  ctx.fillStyle = "#d9e8dc";
  ctx.fillRect(px + 1 * s, py + 2 * s, 3 * s, 2 * s);
  ctx.fillRect(px + 5 * s, py, 3 * s, 2 * s);

  ctx.fillStyle = "#ffdf65";
  ctx.fillRect(px + 2 * s, py + 5 * s, 1 * s, 1 * s);
  ctx.fillRect(px + 6 * s, py + 4 * s, 1 * s, 1 * s);
}

function drawFactory(x, y) {
  const px = x * SIZE;
  const py = y * SIZE;
  const s = SIZE / 10;

  ctx.fillStyle = "#bd9454";
  ctx.beginPath();
  ctx.arc(px + 5 * s, py + 5 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#333b40";
  ctx.fillRect(px + 1 * s, py + 4 * s, 8 * s, 5 * s);
  ctx.fillRect(px + 6 * s, py + 1 * s, 2 * s, 4 * s);

  ctx.fillStyle = "#e3c69b";
  ctx.fillRect(px + 1 * s, py + 3 * s, 8 * s, 2 * s);

  ctx.fillStyle = "#ffda64";
  ctx.fillRect(px + 3 * s, py + 6 * s, 2 * s, 2 * s);
}

function drawPort(x, y) {
  const px = x * SIZE;
  const py = y * SIZE;
  const s = SIZE / 10;

  ctx.fillStyle = "#795333";
  ctx.fillRect(px + 1 * s, py + 5 * s, 8 * s, 3 * s);

  ctx.fillStyle = "#e6e9ed";
  ctx.beginPath();
  ctx.moveTo(px + 2 * s, py + 4 * s);
  ctx.lineTo(px + 8 * s, py + 4 * s);
  ctx.lineTo(px + 7 * s, py + 7 * s);
  ctx.lineTo(px + 3 * s, py + 7 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f5d77b";
  ctx.fillRect(px + 4 * s, py + 1 * s, 1 * s, 4 * s);

  ctx.fillStyle = "#ffdf65";
  ctx.fillRect(px + 5 * s, py + 1 * s, 3 * s, 2 * s);
}

function drawDefensePost(x, y) {
  const px = x * SIZE;
  const py = y * SIZE;
  const s = SIZE / 10;

  ctx.fillStyle = "#244b3b";
  ctx.fillRect(px + 2 * s, py + 3 * s, 6 * s, 6 * s);

  ctx.fillStyle = "#72d49b";
  ctx.fillRect(px + 1 * s, py + 1 * s, 8 * s, 3 * s);

  ctx.fillStyle = "#d5f5df";
  ctx.fillRect(px + 4 * s, py + 3 * s, 2 * s, 5 * s);

  ctx.fillStyle = "#fff0a0";
  ctx.fillRect(px + 6 * s, py, 3 * s, 2 * s);
}

// =====================================================
// ZOOM AND POSITION
// =====================================================

function centerMap() {
  resizeCanvas();

  const cw = window.innerWidth;
  const ch = window.innerHeight;

  zoom = Math.min(
    cw / (W * SIZE),
    ch / (H * SIZE),
    1
  );

  offsetX = (cw - W * SIZE * zoom) / 2;
  offsetY = (ch - H * SIZE * zoom) / 2;

  redrawZoom();
}

function redrawZoom() {
  const dpr = window.devicePixelRatio || 1;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

  ctx.setTransform(
    dpr * zoom, 0,
    0, dpr * zoom,
    dpr * offsetX, dpr * offsetY
  );

  if (gameStarted && map.length) draw();

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function mouseTile(event) {
  const rect = gameCanvas.getBoundingClientRect();

  const sx = event.clientX - rect.left;
  const sy = event.clientY - rect.top;

  return {
    x: Math.floor((sx - offsetX) / (SIZE * zoom)),
    y: Math.floor((sy - offsetY) / (SIZE * zoom))
  };
}

gameCanvas.addEventListener("wheel", event => {
  if (!gameStarted) return;

  event.preventDefault();

  const rect = gameCanvas.getBoundingClientRect();

  const mx = event.clientX - rect.left;
  const my = event.clientY - rect.top;

  const oldZoom = zoom;

  zoom *= event.deltaY < 0 ? 1.1 : 0.9;
  zoom = Math.max(0.3, Math.min(4, zoom));

  offsetX = mx - (mx - offsetX) * (zoom / oldZoom);
  offsetY = my - (my - offsetY) * (zoom / oldZoom);

  redrawZoom();
}, { passive: false });

// =====================================================
// START NATION
// =====================================================

function startNation(x, y) {
  if (!ownsLand(x, y, "neutral")) {
    setMessage("CHOOSE NEUTRAL LAND!");
    return;
  }

  map[y][x].owner = "player";
  startedNation = true;

  smoothMapCacheKey = "";

  setMessage("YOUR NATION HAS BEEN CREATED!");

  updateStats();
  redrawZoom();
}

// =====================================================
// EXPANSION
// =====================================================

function expandFrom(x, y) {
  if (!ownsLand(x, y, "player")) return;

  const candidates = [];

  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < W; xx++) {
      if (
        map[yy][xx].owner === "neutral" &&
        getNeighbors(xx, yy).some(([nx, ny]) =>
          ownsLand(nx, ny, "player")
        )
      ) {
        candidates.push({ x: xx, y: yy });
      }
    }
  }

  let expanded = 0;

  const timer = setInterval(() => {
    if (
      expanded >= 20 ||
      !candidates.length ||
      player.army < 2
    ) {
      clearInterval(timer);
      updateStats();
      redrawZoom();
      return;
    }

    const index = Math.floor(Math.random() * candidates.length);
    const tile = candidates.splice(index, 1)[0];

    map[tile.y][tile.x].owner = "player";
    smoothMapCacheKey = "";

    player.army -= 2;
    expanded++;

    updateStats();
    redrawZoom();
  }, 100);
}

function expandRandom() {
  const owned = [];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (map[y][x].owner === "player") {
        owned.push({ x, y });
      }
    }
  }

  if (owned.length) {
    const tile = owned[Math.floor(Math.random() * owned.length)];
    expandFrom(tile.x, tile.y);
  }
}

// =====================================================
// ATTACK
// =====================================================

function attackTile(x, y) {
  if (!valid(x, y)) return;

  if (player.army < 20) {
    setMessage("NOT ENOUGH ARMY!");
    return;
  }

  const adjacent = getNeighbors(x, y).some(([nx, ny]) =>
    ownsLand(nx, ny, "player")
  );

  if (
    !adjacent ||
    map[y][x].owner === "sea" ||
    map[y][x].owner === "player"
  ) return;

  player.army -= 20;
  map[y][x].owner = "player";
  smoothMapCacheKey = "";

  updateStats();
  redrawZoom();

  setMessage("ENEMY LAND CAPTURED!");
}

function attackAllBots() {
  if (!startedNation) return;

  bots.forEach(bot => {
    if (!bot.alive || player.army < 20) return;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (map[y][x].owner !== bot.color) continue;

        const adjacent = getNeighbors(x, y).some(([nx, ny]) =>
          ownsLand(nx, ny, "player")
        );

        if (adjacent && player.army >= 20) {
          player.army -= 20;
          map[y][x].owner = "player";
          smoothMapCacheKey = "";

          updateStats();
          redrawZoom();
          break;
        }
      }
    }
  });
}

// =====================================================
// BUILDINGS
// =====================================================

function buildCity(x, y) {
  if (!ownsLand(x, y, "player")) {
    setMessage("SELECT YOUR OWN LAND!");
    return;
  }

  if (
    map[y][x].city ||
    map[y][x].factory ||
    map[y][x].port ||
    map[y][x].defensePost
  ) {
    setMessage("BUILDING ALREADY EXISTS!");
    return;
  }

  if (player.gold < 200) {
    setMessage("NOT ENOUGH GOLD!");
    return;
  }

  player.gold -= 200;
  map[y][x].city = true;

  cities.push({ x, y, owner: "player" });

  buildingMode = null;

  setMessage("CITY BUILT!");
  updateStats();
  redrawZoom();
}

function buildFactory(x, y) {
  if (!ownsLand(x, y, "player")) {
    setMessage("SELECT YOUR OWN LAND!");
    return;
  }

  if (
    map[y][x].city ||
    map[y][x].factory ||
    map[y][x].port ||
    map[y][x].defensePost
  ) {
    setMessage("BUILDING ALREADY EXISTS!");
    return;
  }

  if (player.gold < 300) {
    setMessage("NOT ENOUGH GOLD!");
    return;
  }

  player.gold -= 300;
  map[y][x].factory = true;

  factories.push({ x, y, owner: "player" });

  buildingMode = null;

  setMessage("FACTORY BUILT!");
  updateStats();
  redrawZoom();
}

function buildPort(x, y) {
  if (!ownsLand(x, y, "player")) {
    setMessage("SELECT YOUR OWN LAND!");
    return;
  }

  if (!isCoastal(x, y)) {
    setMessage("PORT MUST BE BUILT ON COASTAL LAND!");
    return;
  }

  if (
    map[y][x].city ||
    map[y][x].factory ||
    map[y][x].port ||
    map[y][x].defensePost
  ) {
    setMessage("THIS TILE ALREADY HAS A BUILDING!");
    return;
  }

  if (player.gold < 250) {
    setMessage("NOT ENOUGH GOLD! PORT COSTS 250.");
    return;
  }

  player.gold -= 250;
  map[y][x].port = true;

  ports.push({ x, y, owner: "player" });

  buildingMode = null;

  setMessage("⚓ PORT BUILT! YOU CAN NOW SEND SHIPS FROM HERE.");
  updateStats();
  redrawZoom();
}

function buildDefensePost(x, y) {
  if (!ownsLand(x, y, "player")) {
    setMessage("SELECT YOUR OWN LAND!");
    return;
  }

  if (
    map[y][x].city ||
    map[y][x].factory ||
    map[y][x].port ||
    map[y][x].defensePost
  ) {
    setMessage("THIS TILE ALREADY HAS A BUILDING!");
    return;
  }

  if (player.gold < 350) {
    setMessage("NOT ENOUGH GOLD! DEFENSE POST COSTS 350.");
    return;
  }

  player.gold -= 350;
  map[y][x].defensePost = true;

  defensePosts.push({
    x,
    y,
    owner: "player"
  });

  buildingMode = null;

  setMessage(
    "🛡️ DEFENSE POST BUILT! NEARBY LAND IS NOW PROTECTED."
  );

  updateStats();
  redrawZoom();
}

// =====================================================
// SHIPS
// =====================================================

function sendShip(x, y) {
  if (!selectedShipTarget) return;

  if (!valid(x, y) || !map[y][x].port) {
    setMessage("SELECT ONE OF YOUR PORTS TO SEND THE SHIP!");
    return;
  }

  if (player.army < 30) {
    setMessage("NOT ENOUGH ARMY!");
    return;
  }

  const target = selectedShipTarget;

  if (
    map[target.y][target.x].owner === "sea" ||
    map[target.y][target.x].owner === "player"
  ) {
    setMessage("INVALID SHIP TARGET!");
    return;
  }

  player.army -= 30;

  const ship = {
    x,
    y,
    targetX: target.x,
    targetY: target.y
  };

  ships.push(ship);
  selectedShipTarget = null;

  updateStats();
  redrawZoom();

  setMessage("SHIP HAS LEFT THE PORT!");

  const timer = setInterval(() => {
    if (ship.x < ship.targetX) ship.x++;
    else if (ship.x > ship.targetX) ship.x--;

    if (ship.y < ship.targetY) ship.y++;
    else if (ship.y > ship.targetY) ship.y--;

    if (ship.x === ship.targetX && ship.y === ship.targetY) {
      map[ship.y][ship.x].owner = "player";
      smoothMapCacheKey = "";

      ships = ships.filter(s => s !== ship);

      clearInterval(timer);
      setMessage("SHIP ARRIVED! LAND CAPTURED!");
      updateStats();
    }

    redrawZoom();
  }, 350);
}

// =====================================================
// RECRUIT
// =====================================================

function recruit() {
  if (player.gold < 100) {
    setMessage("NOT ENOUGH GOLD!");
    return;
  }

  player.gold -= 100;
  player.army += 25;

  updateStats();
  setMessage("25 ARMY RECRUITED!");
}

// =====================================================
// STRONGER BOT AI
// =====================================================

function getBotLandCount(bot) {
  let count = 0;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (map[y][x].owner === bot.color) count++;
    }
  }

  return count;
}

function getBotTiles(bot) {
  const tiles = [];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (map[y][x].owner === bot.color) {
        tiles.push({ x, y });
      }
    }
  }

  return tiles;
}

function getBotDistanceToPlayer(x, y) {
  let bestDistance = Infinity;

  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < W; xx++) {
      if (map[yy][xx].owner !== "player") continue;

      const distance =
        Math.abs(x - xx) + Math.abs(y - yy);

      if (distance < bestDistance) bestDistance = distance;
    }
  }

  return bestDistance;
}

function updateBotStatus(bot) {
  bot.alive = getBotLandCount(bot) > 0;
  return bot.alive;
}

function botExpand(bot) {
  if (!updateBotStatus(bot) || bot.army < 2) return;

  const candidates = new Map();
  const botTiles = getBotTiles(bot);

  botTiles.forEach(tile => {
    getNeighbors(tile.x, tile.y).forEach(([nx, ny]) => {
      if (map[ny][nx].owner !== "neutral") return;

      const key = nx + "," + ny;

      if (!candidates.has(key)) {
        candidates.set(key, { x: nx, y: ny });
      }
    });
  });

  const list = Array.from(candidates.values());
  if (!list.length) return;

  const scored = list.map(tile => {
    const distance = getBotDistanceToPlayer(tile.x, tile.y);

    return {
      ...tile,
      score: distance + Math.random() * 5
    };
  });

  scored.sort((a, b) => a.score - b.score);

  const target = scored[0];

  map[target.y][target.x].owner = bot.color;
  bot.army -= 2;

  smoothMapCacheKey = "";
}

function botBuild(bot, type) {
  if (!updateBotStatus(bot)) return;

  const cost = type === "city" ? 200 : 300;
  if (bot.gold < cost) return;

  const spots = [];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (
        map[y][x].owner === bot.color &&
        !map[y][x].city &&
        !map[y][x].factory &&
        !map[y][x].port &&
        !map[y][x].defensePost
      ) {
        const distance = getBotDistanceToPlayer(x, y);
        spots.push({ x, y, distance });
      }
    }
  }

  if (!spots.length) return;

  spots.sort((a, b) => a.distance - b.distance);

  const bestSpots = spots.slice(0, Math.min(8, spots.length));
  const spot = bestSpots[Math.floor(Math.random() * bestSpots.length)];

  if (type === "city") {
    map[spot.y][spot.x].city = true;
  } else {
    map[spot.y][spot.x].factory = true;
  }

  bot.gold -= cost;
}

function botRecruit(bot) {
  if (!updateBotStatus(bot)) return;
  if (bot.gold < 100) return;

  const recruitAmount = aiDifficulty === "hard" ? 45 : 30;

  bot.gold -= 100;
  bot.army += recruitAmount;
}

function botAttack(bot) {
  if (!updateBotStatus(bot)) return;

  const attackSettings = {
    easy: {
      chance: 0.30,
      attacks: 1,
      armyNeeded: 35
    },
    medium: {
      chance: 0.65,
      attacks: 2,
      armyNeeded: 25
    },
    hard: {
      chance: 0.90,
      attacks: 3,
      armyNeeded: 20
    }
  };

  const settings = attackSettings[aiDifficulty] || attackSettings.medium;

  if (bot.army < settings.armyNeeded) return;
  if (Math.random() > settings.chance) return;

  const targets = [];
  const botTiles = getBotTiles(bot);

  botTiles.forEach(tile => {
    getNeighbors(tile.x, tile.y).forEach(([nx, ny]) => {
      if (
        map[ny][nx].owner === "player" &&
        !isProtectedByDefensePost(nx, ny)
      ) {
        const alreadyAdded = targets.some(
          target => target.x === nx && target.y === ny
        );

        if (!alreadyAdded) {
          let value = 0;

          if (map[ny][nx].city) value += 5;
          if (map[ny][nx].factory) value += 7;
          if (map[ny][nx].port) value += 3;

          value += Math.random() * 3;

          targets.push({ x: nx, y: ny, value });
        }
      }
    });
  });

  if (!targets.length) return;

  targets.sort((a, b) => b.value - a.value);

  let successfulAttacks = 0;

  while (
    successfulAttacks < settings.attacks &&
    bot.army >= 20 &&
    targets.length
  ) {
    const target = targets.shift();

    if (map[target.y][target.x].owner !== "player") continue;
    if (isProtectedByDefensePost(target.x, target.y)) continue;

    map[target.y][target.x].owner = bot.color;

    bot.army -= 20;
    successfulAttacks++;

    smoothMapCacheKey = "";
  }
}

function botIncome(bot) {
  if (!updateBotStatus(bot)) return;

  let cityCount = 0;
  let factoryCount = 0;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (map[y][x].owner !== bot.color) continue;

      if (map[y][x].city) cityCount++;
      if (map[y][x].factory) factoryCount++;
    }
  }

  let goldGain = 10 + cityCount * 20 + factoryCount * 35;
  let armyGain = 5 + cityCount * 2 + factoryCount * 3;

  if (aiDifficulty === "easy") {
    goldGain = 6 + cityCount * 12 + factoryCount * 20;
    armyGain = 3 + cityCount + factoryCount;
  }

  if (aiDifficulty === "hard") {
    goldGain = 20 + cityCount * 30 + factoryCount * 50;
    armyGain = 12 + cityCount * 4 + factoryCount * 5;
  }

  bot.gold += goldGain;
  bot.army += armyGain;
}

function aiTurn() {
  if (!gameStarted || !startedNation) return;

  bots.forEach(bot => {
    if (!updateBotStatus(bot)) return;

    let expansions = 1;
    let cityChance = 18;
    let factoryChance = 10;
    let recruitChance = 20;

    if (aiDifficulty === "easy") {
      expansions = Math.random() < 0.5 ? 1 : 0;
      cityChance = 8;
      factoryChance = 3;
      recruitChance = 10;
    }

    if (aiDifficulty === "medium") {
      expansions = 2;
      cityChance = 25;
      factoryChance = 15;
      recruitChance = 35;
    }

    if (aiDifficulty === "hard") {
      expansions = 3;
      cityChance = 40;
      factoryChance = 30;
      recruitChance = 65;
    }

    botIncome(bot);

    for (let i = 0; i < expansions; i++) {
      botExpand(bot);
    }

    if (Math.random() * 100 < cityChance) {
      botBuild(bot, "city");
    }

    if (Math.random() * 100 < factoryChance) {
      botBuild(bot, "factory");
    }

    if (Math.random() * 100 < recruitChance) {
      botRecruit(bot);
    }

    botAttack(bot);
  });

  redrawZoom();
}

// =====================================================
// INCOME
// =====================================================

setInterval(() => {
  if (!gameStarted || !startedNation) return;

  player.army += 20;
  updateStats();
}, 1000);

setInterval(() => {
  if (!gameStarted || !startedNation) return;

  player.gold += 10;
  player.gold += cities.filter(c => c.owner === "player").length * 25;
  player.gold += factories.filter(f => f.owner === "player").length * 50;

  updateStats();
}, 5000);

setInterval(aiTurn, 3000);

// =====================================================
// BUTTONS
// =====================================================

function connectButton(id, action) {
  const button = document.getElementById(id);
  if (button) button.onclick = action;
}

connectButton("expand", expandRandom);
connectButton("attackAll", attackAllBots);
connectButton("recruit", recruit);

connectButton("buildCity", () => {
  if (!startedNation) {
    setMessage("FIRST CHOOSE YOUR STARTING LAND!");
    return;
  }

  buildingMode = "city";
  setMessage("CITY MODE: CLICK YOUR LAND TO BUILD!");
});

connectButton("buildFactory", () => {
  if (!startedNation) {
    setMessage("FIRST CHOOSE YOUR STARTING LAND!");
    return;
  }

  buildingMode = "factory";
  setMessage("FACTORY MODE: CLICK YOUR LAND TO BUILD!");
});

connectButton("buildPort", () => {
  if (!startedNation) {
    setMessage("FIRST CHOOSE YOUR STARTING LAND!");
    return;
  }

  buildingMode = "port";
  selectedShipTarget = null;
  setMessage("PORT MODE: CLICK YOUR OWN COASTAL LAND TO BUILD!");
});

connectButton("buildDefense", () => {
  if (!startedNation) {
    setMessage("FIRST CHOOSE YOUR STARTING LAND!");
    return;
  }

  buildingMode = "defense";
  selectedShipTarget = null;

  setMessage(
    "DEFENSE MODE: CLICK YOUR LAND TO BUILD A DEFENSE POST!"
  );
});

// =====================================================
// KEYBOARD SHORTCUTS
// =====================================================

window.addEventListener("keydown", event => {
  if (!gameStarted) return;

  if (
    event.target.tagName === "INPUT" ||
    event.target.tagName === "TEXTAREA"
  ) return;

  if (event.key === "1") {
    if (!startedNation) {
      setMessage("FIRST CHOOSE YOUR STARTING LAND!");
      return;
    }

    buildingMode = "city";
    setMessage("CITY MODE: CLICK YOUR LAND TO BUILD!");
  }

  if (event.key === "2") {
    if (!startedNation) {
      setMessage("FIRST CHOOSE YOUR STARTING LAND!");
      return;
    }

    buildingMode = "factory";
    setMessage("FACTORY MODE: CLICK YOUR LAND TO BUILD!");
  }

  if (event.key === "3") {
    if (!startedNation) {
      setMessage("FIRST CHOOSE YOUR STARTING LAND!");
      return;
    }

    buildingMode = "port";
    selectedShipTarget = null;
    setMessage("PORT MODE: CLICK YOUR OWN COASTAL LAND TO BUILD!");
  }

  if (event.key === "4") {
    if (!startedNation) {
      setMessage("FIRST CHOOSE YOUR STARTING LAND!");
      return;
    }

    buildingMode = "defense";
    selectedShipTarget = null;

    setMessage(
      "DEFENSE MODE: CLICK YOUR LAND TO BUILD A DEFENSE POST!"
    );
  }
});

// =====================================================
// MAP CLICK
// =====================================================

gameCanvas.addEventListener("contextmenu", event => {
  event.preventDefault();

  if (!gameStarted || !startedNation) return;

  const { x, y } = mouseTile(event);
  if (!valid(x, y)) return;

  if (
    map[y][x].owner !== "sea" &&
    map[y][x].owner !== "player"
  ) {
    selectedShipTarget = { x, y };

    setMessage("SHIP TARGET SELECTED! NOW CLICK ONE OF YOUR PORTS.");
    redrawZoom();
  }
});

gameCanvas.addEventListener("click", event => {
  if (!gameStarted) return;

  const { x, y } = mouseTile(event);
  if (!valid(x, y)) return;

  if (!startedNation) {
    startNation(x, y);
    return;
  }

  if (buildingMode === "city") {
    buildCity(x, y);
    return;
  }

  if (buildingMode === "factory") {
    buildFactory(x, y);
    return;
  }

  if (buildingMode === "port") {
    buildPort(x, y);
    return;
  }

  if (buildingMode === "defense") {
    buildDefensePost(x, y);
    return;
  }

  if (selectedShipTarget && map[y][x].port) {
    sendShip(x, y);
    return;
  }

  if (map[y][x].owner === "player") {
    expandFrom(x, y);
    return;
  }

  attackTile(x, y);
});

// =====================================================
// MIDDLE MOUSE DRAG
// =====================================================

gameCanvas.addEventListener("mousedown", event => {
  if (event.button === 1) {
    dragging = true;

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    event.preventDefault();
  }
});

window.addEventListener("mouseup", () => {
  dragging = false;
});

gameCanvas.addEventListener("mousemove", event => {
  if (!dragging) return;

  offsetX += event.clientX - lastMouseX;
  offsetY += event.clientY - lastMouseY;

  lastMouseX = event.clientX;
  lastMouseY = event.clientY;

  redrawZoom();
});

// =====================================================
// RESIZE
// =====================================================

window.addEventListener("resize", () => {
  if (gameStarted) {
    centerMap();
  } else {
    resizeCanvas();
  }
});

// =====================================================
// TOP-RIGHT GAME CONTROL PANEL
// =====================================================

(function addTopRightControls() {
  const panel = document.createElement("div");
  panel.id = "topControls";

  panel.innerHTML = `
    <span id="gameTimer">00:00</span>
    <button id="settingsBtn" type="button" title="Settings">⚙</button>
    <button id="shareBtn" type="button" title="Share">↗</button>
    <button id="fullscreenBtn" type="button" title="Fullscreen">⛶</button>
    <button id="exitBtn" type="button" title="Exit">⇥</button>
  `;

  const style = document.createElement("style");
  style.textContent = `
    #topControls {
      position: fixed;
      top: 5px;
      right: 5px;
      z-index: 10000;
      display: none;
      align-items: center;
      gap: 12px;
      padding: 5px 12px;
      min-height: 40px;
      box-sizing: border-box;
      color: white;
      background: #202d3d;
      border-radius: 0 0 0 10px;
      box-shadow: 0 3px 10px rgba(0,0,0,.35);
      font-family: Arial, sans-serif;
    }

    #topControls #gameTimer {
      min-width: 42px;
      color: white;
      font-size: 14px;
      font-weight: bold;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    #topControls button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 28px;
      min-height: 28px;
      padding: 2px 4px;
      border: 0;
      border-radius: 5px;
      color: white;
      background: transparent;
      font-size: 21px;
      line-height: 1;
      cursor: pointer;
    }

    #topControls button:hover {
      color: #55baff;
      background: rgba(255,255,255,.08);
    }

    @media (max-width: 600px) {
      #topControls {
        gap: 6px;
        padding: 4px 7px;
      }

      #topControls button {
        min-width: 25px;
        font-size: 19px;
      }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(panel);

  let elapsedSeconds = 0;
  let timerInterval = null;

  function updateTimer() {
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    const timer = document.getElementById("gameTimer");

    if (timer) {
      timer.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
    }
  }

  function startGameTimer() {
    elapsedSeconds = 0;
    updateTimer();

    if (timerInterval !== null) clearInterval(timerInterval);

    timerInterval = setInterval(() => {
      if (gameStarted && startedNation) {
        elapsedSeconds++;
        updateTimer();
      }
    }, 1000);
  }

  const originalStartGame = startGame;

  startGame = function(difficulty) {
    originalStartGame(difficulty);
    panel.style.display = "flex";
    startGameTimer();
  };

  document.getElementById("settingsBtn").addEventListener("click", () => {
    alert("SETTINGS - COMING SOON!");
  });

  document.getElementById("shareBtn").addEventListener("click", async () => {
    const shareData = {
      title: "WORLD CONQUEST",
      text: "Play WORLD CONQUEST!",
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(window.location.href);
        alert("Game link copied!");
      } else {
        window.prompt("Copy your game link:", window.location.href);
      }
    } catch (error) {
      if (error && error.name !== "AbortError") {
        window.prompt("Copy your game link:", window.location.href);
      }
    }
  });

  document.getElementById("fullscreenBtn").addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      alert("Fullscreen is not available in this browser.");
    }
  });

  document.getElementById("exitBtn").addEventListener("click", () => {
    if (confirm("Return to the main menu? Your current game will restart if you leave.")) {
      window.location.reload();
    }
  });
})();

// =====================================================
// LEADERBOARD WITH CHANGEABLE NAME
// =====================================================

(function addLeaderboard() {
  const leaderboard = document.createElement("div");
  leaderboard.id = "leaderboard";

  leaderboard.innerHTML = `
    <div id="leaderboardHeader">
      <span>🏆 WORLD RANKING</span>
      <div style="display:flex;gap:6px;align-items:center">
        <button id="changePlayerName" type="button" title="Change name">✎</button>
        <button id="leaderboardToggle" type="button" title="Minimize">−</button>
      </div>
    </div>
    <div id="leaderboardContent">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>PLAYER</th>
            <th>LAND</th>
            <th>ARMY</th>
            <th>GOLD</th>
            <th>CITIES</th>
            <th>FACTORIES</th>
          </tr>
        </thead>
        <tbody id="leaderboardRows"></tbody>
      </table>
    </div>
  `;

  const leaderboardStyle = document.createElement("style");
  leaderboardStyle.textContent = `
    #leaderboard {
      position: fixed;
      top: 55px;
      right: 10px;
      width: min(650px, calc(100vw - 20px));
      max-height: 45vh;
      z-index: 9999;
      overflow: hidden;
      color: #f2f5fa;
      background: #202d3d;
      border: 1px solid #40536a;
      border-radius: 8px;
      box-shadow: 0 4px 16px rgba(0,0,0,.35);
      font-family: Arial, sans-serif;
      display: none;
    }

    #leaderboardHeader {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 9px 12px;
      background: #26394e;
      font-size: 13px;
      font-weight: bold;
      letter-spacing: .5px;
    }

    #leaderboard button {
      width: 27px;
      height: 27px;
      border: 0;
      border-radius: 5px;
      color: white;
      background: #40536a;
      font-size: 17px;
      cursor: pointer;
    }

    #leaderboard button:hover { background: #287dcc; }

    #leaderboardContent {
      max-height: calc(45vh - 43px);
      overflow: auto;
    }

    #leaderboard table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      text-align: center;
      white-space: nowrap;
    }

    #leaderboard th {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: 9px 7px;
      color: #c8d7e8;
      background: #1b2938;
      border-bottom: 1px solid #40536a;
    }

    #leaderboard td {
      padding: 9px 7px;
      border-bottom: 1px solid #34485e;
    }

    #leaderboard tbody tr:nth-child(even) {
      background: rgba(255,255,255,.035);
    }

    #leaderboard tbody tr:first-child {
      background: rgba(255,210,80,.12);
    }

    .leaderboardName {
      display: flex;
      align-items: center;
      gap: 7px;
      text-align: left;
      font-weight: bold;
    }

    .leaderboardColor {
      display: inline-block;
      width: 9px;
      height: 9px;
      flex-shrink: 0;
      border-radius: 50%;
    }

    @media (max-width: 600px) {
      #leaderboard {
        top: 52px;
        right: 5px;
        width: calc(100vw - 10px);
      }

      #leaderboard table { font-size: 10px; }

      #leaderboard th,
      #leaderboard td {
        padding: 7px 4px;
      }
    }
  `;

  document.head.appendChild(leaderboardStyle);
  document.body.appendChild(leaderboard);

  const botNames = [
    "AnonOmen5",
    "CoolName",
    "JacquesPasD",
    "goy",
    "Larry"
  ];

  let playerName = "";

  function getSavedName() {
    try {
      return localStorage.getItem("worldConquestPlayerName") || "";
    } catch (error) {
      return "";
    }
  }

  function saveName(name) {
    try {
      localStorage.setItem("worldConquestPlayerName", name);
    } catch (error) {}
  }

  function askForName(firstTime = false) {
    const currentName = playerName || getSavedName() || "Player";

    const answer = prompt(
      firstTime ? "Choose your player name:" : "Enter your new player name:",
      currentName
    );

    if (answer === null) return;

    const newName = answer.trim().slice(0, 18);

    if (!newName) {
      alert("Name cannot be empty!");
      return;
    }

    playerName = newName;
    saveName(playerName);
    updateLeaderboard();
  }

  playerName = getSavedName();

  document.getElementById("changePlayerName")
    .addEventListener("click", () => {
      askForName(false);
    });

  function countLand(owner) {
    let count = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (map[y][x].owner === owner) count++;
      }
    }

    return count;
  }

  function countBuildings(list, owner) {
    return list.filter(item => item.owner === owner).length;
  }

  function countBotBuildings(owner, type) {
    let count = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (map[y][x].owner === owner && map[y][x][type]) {
          count++;
        }
      }
    }

    return count;
  }

  function updateLeaderboard() {
    if (!gameStarted || !map.length) return;

    const rankings = [];

    rankings.push({
      name: playerName || "Player",
      color: colors.player,
      land: countLand("player"),
      army: player.army,
      gold: player.gold,
      cities: countBuildings(cities, "player"),
      factories: countBuildings(factories, "player")
    });

    bots.forEach((bot, index) => {
      rankings.push({
        name: botNames[index] || "BOT " + (index + 1),
        color: bot.color,
        land: countLand(bot.color),
        army: bot.army,
        gold: bot.gold,
        cities: countBotBuildings(bot.color, "city"),
        factories: countBotBuildings(bot.color, "factory")
      });
    });

    rankings.sort((a, b) => b.land - a.land);

    const rows = document.getElementById("leaderboardRows");
    if (!rows) return;

    rows.innerHTML = rankings.map((item, index) => {
      const safeName = String(item.name).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);

      return `
        <tr>
          <td>${index + 1}</td>
          <td>
            <div class="leaderboardName">
              <span class="leaderboardColor"
                style="background:${item.color}">
              </span>
              ${safeName}
            </div>
          </td>
          <td>${item.land}</td>
          <td>${Math.floor(item.army)}</td>
          <td>${Math.floor(item.gold)}</td>
          <td>${item.cities}</td>
          <td>${item.factories}</td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById("leaderboardToggle")
    .addEventListener("click", () => {
      const content = document.getElementById("leaderboardContent");
      const button = document.getElementById("leaderboardToggle");

      const isHidden = content.style.display === "none";

      content.style.display = isHidden ? "block" : "none";
      button.textContent = isHidden ? "−" : "+";
    });

  const previousStartGame = startGame;

  startGame = function(difficulty) {
    if (!playerName) {
      askForName(true);
      if (!playerName) playerName = "Player";
    }

    previousStartGame(difficulty);

    leaderboard.style.display = "block";
    updateLeaderboard();
  };

  setInterval(updateLeaderboard, 1000);
})();

// =====================================================
// PLAYER NAME SYSTEM
// =====================================================

const playerNameInput = document.getElementById("playerNameInput");
const savePlayerNameButton = document.getElementById("savePlayerName");

let playerName = localStorage.getItem("worldConquestPlayerName") || "";

if (playerNameInput) {
  playerNameInput.value = playerName;
}

if (savePlayerNameButton) {
  savePlayerNameButton.addEventListener("click", () => {
    const name = playerNameInput.value.trim();

    if (!name) {
      alert("Please enter your name!");
      return;
    }

    playerName = name.slice(0, 18);

    localStorage.setItem("worldConquestPlayerName", playerName);

    playerNameInput.value = playerName;

    alert("Name saved: " + playerName);
  });
}

// =====================================================
// FIREBASE
// =====================================================

const firebaseConfig = {
  apiKey: "AIzaSyCxP05nyB-MBIq1MWNVkdV96XE1aIVqnWk",
  authDomain: "worldqonquest-io.firebaseapp.com",
  databaseURL: "https://worldqonquest-io-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "worldqonquest-io",
  storageBucket: "worldqonquest-io.firebasestorage.app",
  messagingSenderId: "232407608551",
  appId: "1:232407608551:web:bb7679bfe07f38e96a4642",
  measurementId: "G-SW19XB3F6Y"
};

firebase.initializeApp(firebaseConfig);

const database = firebase.database();
const auth = firebase.auth();

auth.signInAnonymously()
  .then(() => {
    console.log("Firebase connected!");
    console.log("Player ID:", auth.currentUser.uid);
  })
  .catch(error => {
    console.error("Firebase error:", error);
    alert("FIREBASE ERROR: " + error.message);
  });

// =====================================================
// MULTIPLAYER MENU
// =====================================================

document.getElementById("multiplayer").onclick = function () {
  showMenu(multiplayerMenu);
  lobbyMessage.textContent = "";
};

document.getElementById("multiBack").onclick = function () {
  showMenu(mainMenuView);
  lobbyMessage.textContent = "";
};

document.querySelectorAll(".map-card").forEach(card => {
  card.onclick = function () {
    document.querySelectorAll(".map-card").forEach(item => {
      item.classList.remove("selected");
    });

    this.classList.add("selected");
    selectedMap = this.dataset.map;
  };
});

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function openRoom(code) {
  currentRoomCode = code;
  isReady = false;

  document.getElementById("roomCodeDisplay").textContent = code;

  document.getElementById("selectedMapText").textContent =
    "MAP: " + selectedMap.toUpperCase();

  const savedPlayerName =
    localStorage.getItem("worldConquestPlayerName") || "Player";

  document.getElementById("roomPlayers").textContent =
    savedPlayerName + " — NOT READY";

  document.getElementById("readyButton").textContent = "READY";

  showMenu(roomLobby);
}

document.getElementById("createRoom").onclick = function () {
  const code = generateRoomCode();

  openRoom(code);

  lobbyMessage.textContent = "ROOM CREATED (LOCAL PREVIEW)";
};

document.getElementById("joinRoom").onclick = function () {
  const code = document.getElementById("roomCodeInput")
    .value.trim().toUpperCase();

  if (code.length !== 6) {
    lobbyMessage.textContent = "ENTER A VALID 6-CHARACTER CODE";
    return;
  }

  lobbyMessage.textContent =
    "ONLINE JOIN IS NOT ENABLED YET";
};

document.getElementById("readyButton").onclick = function () {
  isReady = !isReady;

  const savedPlayerName =
    localStorage.getItem("worldConquestPlayerName") || "Player";

  document.getElementById("roomPlayers").textContent =
    savedPlayerName + (isReady ? " — READY" : " — NOT READY");

  this.textContent = isReady ? "NOT READY" : "READY";
};

document.getElementById("startRoom").onclick = function () {
  if (!currentRoomCode) {
    lobbyMessage.textContent = "CREATE A ROOM FIRST!";
    return;
  }

  if (!isReady) {
    lobbyMessage.textContent = "PRESS READY FIRST!";
    return;
  }

  lobbyMessage.textContent = "";
  startGame("medium");
};

document.getElementById("leaveRoom").onclick = function () {
  currentRoomCode = "";
  isReady = false;

  showMenu(multiplayerMenu);
  lobbyMessage.textContent = "";
};

// =====================================================
// WORLD / CONTINENTS / ISLANDS
// =====================================================

function isLandAt(nx, ny, mode) {
  const noise =
    Math.sin(nx * 35 + ny * 17) * 0.018 +
    Math.cos(nx * 24 - ny * 31) * 0.015 +
    Math.sin((nx + ny) * 48) * 0.012;

  const shapes = {
    world: [
      [0.22, 0.30, 0.16, 0.19],
      [0.37, 0.12, 0.055, 0.08],
      [0.32, 0.65, 0.085, 0.24],
      [0.53, 0.28, 0.09, 0.09],
      [0.55, 0.53, 0.12, 0.23],
      [0.75, 0.30, 0.23, 0.18],
      [0.68, 0.49, 0.05, 0.12],
      [0.83, 0.75, 0.09, 0.10],
      [0.92, 0.42, 0.025, 0.07]
    ],

    continents: [
      [0.17, 0.25, 0.13, 0.19],
      [0.35, 0.68, 0.10, 0.25],
      [0.52, 0.25, 0.12, 0.14],
      [0.54, 0.57, 0.14, 0.25],
      [0.78, 0.30, 0.17, 0.20],
      [0.83, 0.76, 0.11, 0.12]
    ]
  };

  if (mode === "islands") {
    for (let i = 0; i < 28; i++) {
      const cx = 0.08 + (Math.sin(i * 127.1) * 0.5 + 0.5) * 0.84;
      const cy = 0.08 + (Math.sin(i * 311.7) * 0.5 + 0.5) * 0.84;

      const rx = 0.018 + (Math.sin(i * 51.3) * 0.5 + 0.5) * 0.035;
      const ry = 0.025 + (Math.cos(i * 73.9) * 0.5 + 0.5) * 0.055;

      const dx = (nx - cx) / rx;
      const dy = (ny - cy) / ry;

      if (dx * dx + dy * dy < 1 + noise * 8) {
        return true;
      }
    }

    return false;
  }

  for (const [cx, cy, rx, ry] of shapes[mode] || shapes.world) {
    const dx = (nx - cx) / rx;
    const dy = (ny - cy) / ry;

    if (dx * dx + dy * dy < 1 + noise * 8) {
      return true;
    }
  }

  return false;
}

// =====================================================
// MAP PREVIEWS - SHARP, NO BLUR
// =====================================================

(function setupMapPreviews() {
  const cards = document.querySelectorAll(".map-card");

  const style = document.createElement("style");

  style.textContent = `
    .map-card {
      overflow: hidden;
      cursor: pointer;
      transition: .2s;
    }

    .map-card canvas {
      display: block;
      width: 100%;
      height: 105px;
      margin: 8px auto;
      border-radius: 7px;
      background: #183452;
      image-rendering: auto;
    }

    .map-card.selected {
      outline: 3px solid #36a6ff;
      transform: scale(1.03);
      box-shadow: 0 0 15px rgba(54,166,255,.45);
    }

    .map-selected-label {
      display: none;
      color: #55baff;
      font-size: 12px;
      font-weight: bold;
      margin-top: 5px;
    }

    .map-card.selected .map-selected-label {
      display: block;
    }
  `;

  document.head.appendChild(style);

  function drawPreview(canvas, mode) {
    const previewCtx = canvas.getContext("2d");

    const previewWidth = 360;
    const previewHeight = 210;

    canvas.width = previewWidth;
    canvas.height = previewHeight;

    previewCtx.fillStyle = "#183452";
    previewCtx.fillRect(0, 0, previewWidth, previewHeight);

    const cols = previewWidth;
    const rows = previewHeight;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const nx = (x + 0.5) / cols;
        const ny = (y + 0.5) / rows;

        if (isLandAt(nx, ny, mode)) {
          previewCtx.fillStyle = "#778568";
          previewCtx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  cards.forEach(card => {
    const mode = card.dataset.map;
    if (!mode) return;

    const canvas = document.createElement("canvas");
    canvas.className = "map-preview";

    const label = document.createElement("div");
    label.className = "map-selected-label";
    label.textContent = "✓ SELECTED";

    card.insertBefore(canvas, card.firstChild);
    card.appendChild(label);

    drawPreview(canvas, mode);

    card.onclick = function() {
      selectedMap = mode;

      cards.forEach(item => {
        item.classList.remove("selected");
      });

      card.classList.add("selected");

      if (lobbyMessage) {
        lobbyMessage.textContent =
          mode.toUpperCase() + " MAP SELECTED";
      }
    };
  });

  const defaultCard = document.querySelector(
    '.map-card[data-map="world"]'
  );

  if (defaultCard) {
    defaultCard.classList.add("selected");
  }
})();

// =====================================================
// ALLIANCE SYSTEM
// =====================================================

(function addAllianceSystem() {
  const botNames = [
    "AnonOmen5",
    "CoolName",
    "JacquesPasD",
    "goy",
    "Larry"
  ];

  const panel = document.createElement("div");
  panel.id = "alliancePanel";

  panel.innerHTML = `
    <div id="allianceHeader">
      <span>🤝 DIPLOMACY</span>
      <button id="allianceToggle" type="button">−</button>
    </div>

    <div id="allianceContent">
      <div class="allianceLabel">SELECT A NATION</div>
      <select id="allianceBotSelect"></select>

      <button id="requestAlliance" type="button">
        REQUEST ALLIANCE
      </button>

      <div id="allianceStatus">
        Choose a bot to request an alliance.
      </div>

      <div id="allianceList"></div>
    </div>
  `;

  const style = document.createElement("style");

  style.textContent = `
    #alliancePanel {
      position: fixed;
      left: 10px;
      top: 55px;
      width: 220px;
      z-index: 9998;
      display: none;
      overflow: hidden;
      color: #f2f5fa;
      background: #202d3d;
      border: 1px solid #40536a;
      border-radius: 8px;
      box-shadow: 0 4px 15px rgba(0,0,0,.35);
      font-family: Arial, sans-serif;
    }

    #allianceHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 11px;
      background: #26394e;
      font-size: 13px;
      font-weight: bold;
    }

    #allianceToggle {
      width: 25px;
      height: 24px;
      border: 0;
      border-radius: 5px;
      color: white;
      background: #40536a;
      cursor: pointer;
    }

    #allianceContent {
      padding: 10px;
    }

    .allianceLabel {
      margin-bottom: 6px;
      color: #b9cce0;
      font-size: 11px;
      font-weight: bold;
    }

    #allianceBotSelect {
      width: 100%;
      padding: 8px;
      border: 1px solid #50677e;
      border-radius: 5px;
      color: white;
      background: #172536;
      outline: none;
    }

    #requestAlliance {
      width: 100%;
      margin-top: 8px;
      padding: 9px 6px;
      border: 1px solid #55bd91;
      border-radius: 5px;
      color: white;
      background: linear-gradient(135deg, #267b5c, #194b3b);
      font-weight: bold;
      cursor: pointer;
    }

    #requestAlliance:hover {
      background: #27845f;
    }

    #allianceStatus {
      margin-top: 9px;
      padding: 8px;
      border-radius: 5px;
      color: #d8e6f3;
      background: #172536;
      font-size: 11px;
      line-height: 1.5;
    }

    #allianceList {
      display: grid;
      gap: 5px;
      margin-top: 9px;
    }

    .allianceItem {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 6px;
      border-radius: 4px;
      background: rgba(255,255,255,.05);
      font-size: 11px;
    }

    .allianceDot {
      width: 9px;
      height: 9px;
      flex-shrink: 0;
      border-radius: 50%;
    }

    .allianceState {
      margin-left: auto;
      font-weight: bold;
    }

    @media (max-width: 600px) {
      #alliancePanel {
        top: 52px;
        left: 5px;
        width: 190px;
      }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(panel);

  const select = document.getElementById("allianceBotSelect");
  const status = document.getElementById("allianceStatus");
  const list = document.getElementById("allianceList");
  const requestButton = document.getElementById("requestAlliance");

  function getPlayerLandCount() {
    let count = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (map[y][x].owner === "player") count++;
      }
    }

    return count;
  }

  function getBotBuildingCount(bot) {
    let count = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (map[y][x].owner !== bot.color) continue;

        if (map[y][x].city) count++;
        if (map[y][x].factory) count++;
        if (map[y][x].port) count++;
        if (map[y][x].defensePost) count++;
      }
    }

    return count;
  }

  function getPlayerBuildingCount() {
    let count = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (map[y][x].owner !== "player") continue;

        if (map[y][x].city) count++;
        if (map[y][x].factory) count++;
        if (map[y][x].port) count++;
        if (map[y][x].defensePost) count++;
      }
    }

    return count;
  }

  function getPlayerStrength() {
    return (
      player.army +
      player.gold * 0.25 +
      getPlayerLandCount() * 3 +
      getPlayerBuildingCount() * 20
    );
  }

  function getBotStrength(bot) {
    return (
      bot.army +
      bot.gold * 0.25 +
      getBotLandCount(bot) * 3 +
      getBotBuildingCount(bot) * 20
    );
  }

  function getAcceptanceChance(playerStrength, botStrength) {
    const ratio = playerStrength / Math.max(1, botStrength);

    if (ratio >= 1.5) return 0.90;
    if (ratio >= 1.2) return 0.75;
    if (ratio >= 1.0) return 0.60;
    if (ratio >= 0.8) return 0.35;

    return 0.10;
  }

  function refreshAllianceUI() {
    if (!select || !list) return;

    const previousValue = select.value;

    select.innerHTML = "";

    bots.forEach((bot, index) => {
      const option = document.createElement("option");
      option.value = String(index);

      const name = botNames[index] || "BOT " + (index + 1);

      let state = "NEUTRAL";

      if (!bot.alive) state = "DEFEATED";
      else if (bot.angry) state = "ANGRY";
      else if (bot.allied) state = "ALLY";

      option.textContent = name + " — " + state;
      select.appendChild(option);
    });

    if (
      previousValue !== "" &&
      Number(previousValue) < bots.length
    ) {
      select.value = previousValue;
    }

    list.innerHTML = "";

    bots.forEach((bot, index) => {
      const item = document.createElement("div");
      item.className = "allianceItem";

      const dot = document.createElement("span");
      dot.className = "allianceDot";
      dot.style.background = bot.color;

      const name = document.createElement("span");
      name.textContent = botNames[index] || "BOT " + (index + 1);

      const state = document.createElement("span");
      state.className = "allianceState";

      if (!bot.alive) {
        state.textContent = "DEFEATED";
        state.style.color = "#999";
      } else if (bot.angry) {
        state.textContent = "ANGRY";
        state.style.color = "#ff7777";
      } else if (bot.allied) {
        state.textContent = "ALLY";
        state.style.color = "#65e5a5";
      } else {
        state.textContent = "NEUTRAL";
        state.style.color = "#d5dce5";
      }

      item.appendChild(dot);
      item.appendChild(name);
      item.appendChild(state);

      list.appendChild(item);
    });
  }

  function requestAlliance() {
    if (!gameStarted || !startedNation) {
      status.textContent = "START YOUR NATION FIRST!";
      return;
    }

    const index = Number(select.value);
    const bot = bots[index];

    if (!bot) {
      status.textContent = "SELECT A NATION FIRST.";
      return;
    }

    const name = botNames[index] || "BOT " + (index + 1);

    if (!bot.alive) {
      status.textContent = name + " has been defeated.";
      return;
    }

    if (bot.angry) {
      status.textContent =
        name + " is angry with you and refuses an alliance!";
      return;
    }

    if (bot.allied) {
      status.textContent = name + " is already your ally!";
      return;
    }

    const playerStrength = getPlayerStrength();
    const botStrength = getBotStrength(bot);

    const chance = getAcceptanceChance(
      playerStrength,
      botStrength
    );

    const accepted = Math.random() < chance;

    if (accepted) {
      bot.allied = true;

      status.textContent =
        name + " ACCEPTED your alliance! They will not attack you.";
    } else {
      status.textContent =
        name + " REJECTED your alliance request. Try again later.";
    }

    refreshAllianceUI();
  }

  function makeBotAngry(owner) {
    const bot = bots.find(item => item.color === owner);

    if (!bot) return;

    bot.angry = true;
    bot.allied = false;

    status.textContent =
      "You attacked " +
      (botNames[bots.indexOf(bot)] || "a bot") +
      "! They are now angry and will reject alliances.";

    refreshAllianceUI();
  }

  window.makeBotAngry = makeBotAngry;
  window.refreshAllianceUI = refreshAllianceUI;

  requestButton.addEventListener("click", requestAlliance);

  document.getElementById("allianceToggle").addEventListener("click", () => {
    const content = document.getElementById("allianceContent");
    const button = document.getElementById("allianceToggle");

    const hidden = content.style.display === "none";

    content.style.display = hidden ? "block" : "none";
    button.textContent = hidden ? "−" : "+";
  });

  const previousStartGame = startGame;

  startGame = function(difficulty) {
    previousStartGame(difficulty);

    panel.style.display = "block";
    status.textContent = "Choose a bot to request an alliance.";

    refreshAllianceUI();
  };
})();

// =====================================================
// ALLIANCE ATTACK CONNECTIONS
// =====================================================

// If the player captures bot territory, that bot becomes angry.
const originalAttackTile = attackTile;

attackTile = function(x, y) {
  if (!valid(x, y)) {
    originalAttackTile(x, y);
    return;
  }

  const targetOwner = map[y][x].owner;

  originalAttackTile(x, y);

  if (
    targetOwner !== "player" &&
    targetOwner !== "neutral" &&
    targetOwner !== "sea" &&
    map[y][x].owner === "player"
  ) {
    if (window.makeBotAngry) {
      window.makeBotAngry(targetOwner);
    }
  }
};

// Attack-all also makes every attacked bot angry.
const originalAttackAllBots = attackAllBots;

attackAllBots = function() {
  const previousCounts = new Map();

  bots.forEach(bot => {
    previousCounts.set(bot.color, getBotLandCount(bot));
  });

  originalAttackAllBots();

  bots.forEach(bot => {
    const before = previousCounts.get(bot.color) || 0;
    const after = getBotLandCount(bot);

    if (after < before && window.makeBotAngry) {
      window.makeBotAngry(bot.color);
    }
  });

  if (window.refreshAllianceUI) {
    window.refreshAllianceUI();
  }
};

// Sending a ship against bot land counts as an attack.
const originalSendShip = sendShip;

sendShip = function(x, y) {
  const target = selectedShipTarget;

  if (!target || !valid(target.x, target.y)) {
    originalSendShip(x, y);
    return;
  }

  const targetOwner = map[target.y][target.x].owner;

  originalSendShip(x, y);

  if (
    targetOwner !== "neutral" &&
    targetOwner !== "sea" &&
    targetOwner !== "player" &&
    window.makeBotAngry
  ) {
    window.makeBotAngry(targetOwner);
  }
};

// Allied bots will not attack the player.
const originalBotAttack = botAttack;

botAttack = function(bot) {
  if (bot.allied) return;

  originalBotAttack(bot);
};

// =====================================================
// INITIALIZATION
// =====================================================

resizeCanvas();

lobby.style.display = "flex";
difficultyMenu.style.display = "none";

gameUI.style.display = "none";
bottomBar.style.display = "none";

updateStats();
