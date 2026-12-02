(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const lightCanvas = document.createElement("canvas");
  const lightCtx = lightCanvas.getContext("2d");
  const hud = document.getElementById("hud");
  const hudStats = document.getElementById("hudStats");
  const menu = document.getElementById("menu");
  const btnBotMode = document.getElementById("btnBotMode");
  const btnMultiplayer = document.getElementById("btnMultiplayer");
  const botModeMenu = document.getElementById("botModeMenu");
  const btnBackFromModes = document.getElementById("btnBackFromModes");
  const modeButtons = document.querySelectorAll(".mode-btn");
  const multiplayerMenu = document.getElementById("multiplayerMenu");
  const btnJoinRoom = document.getElementById("btnJoinRoom");
  const btnCreateRoom = document.getElementById("btnCreateRoom");
  const btnMatchmaking = document.getElementById("btnMatchmaking");
  const btnBackFromMultiplayer = document.getElementById("btnBackFromMultiplayer");
  const createRoomMenu = document.getElementById("createRoomMenu");
  const createRoomForm = document.getElementById("createRoomForm");
  const inputRoomName = document.getElementById("inputRoomName");
  const inputRoomPassword = document.getElementById("inputRoomPassword");
  const inputMaxPlayers = document.getElementById("inputMaxPlayers");
  const inputMatchTime = document.getElementById("inputMatchTime");
  const btnBackFromCreateRoom = document.getElementById("btnBackFromCreateRoom");
  const joinRoomMenu = document.getElementById("joinRoomMenu");
  const roomListEl = document.getElementById("roomList");
  const roomRefreshIcon = document.getElementById("roomRefreshIcon");
  const btnBackFromJoinRoom = document.getElementById("btnBackFromJoinRoom");
  const lobbyMenu = document.getElementById("lobbyMenu");
  const lobbyTitle = document.getElementById("lobbyTitle");
  const lobbyMeta = document.getElementById("lobbyMeta");
  const lobbyPlayerList = document.getElementById("lobbyPlayerList");
  const btnStartLobby = document.getElementById("btnStartLobby");
  const btnLeaveLobby = document.getElementById("btnLeaveLobby");
  const btnSettings = document.getElementById("btnSettings");
  const settingsMenu = document.getElementById("settingsMenu");
  const settingsForm = document.getElementById("settingsForm");
  const inputUsername = document.getElementById("inputUsername");
  const inputDebugMode = document.getElementById("inputDebugMode");
  const colorSwatches = document.querySelectorAll(".color-swatch:not(:disabled)");
  const btnCloseSettings = document.getElementById("btnCloseSettings");
  const killerWheelOverlay = document.getElementById("killerWheelOverlay");
  const killerWheelCanvas = document.getElementById("killerWheelCanvas");
  const killerWheelCtx = killerWheelCanvas.getContext("2d");
  const killerWheelResult = document.getElementById("killerWheelResult");
  const minimapContainer = document.getElementById("minimapContainer");
  const minimapCanvas = document.getElementById("minimapCanvas");
  const minimapCtx = minimapCanvas.getContext("2d");
  const gameStatus = document.getElementById("gameStatus");
  const matchTimerEl = document.getElementById("matchTimer");
  const hidersLeftEl = document.getElementById("hidersLeft");
  const staminaItem = document.getElementById("staminaItem");
  const staminaFill = document.getElementById("staminaFill");
  const healthItem = document.getElementById("healthItem");
  const healthFill = document.getElementById("healthFill");
  const gameOver = document.getElementById("gameOver");
  const gameOverTitle = document.getElementById("gameOverTitle");
  const gameOverSubtitle = document.getElementById("gameOverSubtitle");
  const btnPlayAgain = document.getElementById("btnPlayAgain");
  const btnBackToMenu = document.getElementById("btnBackToMenu");

  const CONFIG = {
    moveAccel: 1300,
    sprintMultiplier: 1.65,
    damping: 4.5,
    maxLookDistance: 210,
    lookSmoothing: 10,
    cameraFollowSpeed: 12,
    gridCellSize: 120,
    gridMajorInterval: 5,
    playerRadius: 16,
    mapWidth: 2400,
    mapHeight: 2400,
    visionRange: 560,
    visionHalfAngle: 0.48,
    darknessAlpha: 0.975,
    botCount: 5,
    botRadius: 15,
    botSpeed: 225,
    hiderVisionRange: 380,
    mazeCols: 10,
    mazeRows: 10,
    wallThickness: 18,
    minimapSize: 170,
    radarInterval: 18,
    radarFadeDuration: 2.2,
    matchDuration: 180,
    modes: {
      one: { botCount: 1, matchDuration: 90 },
      easy: { botCount: 3, matchDuration: 140 },
      medium: { botCount: 5, matchDuration: 180 },
      difficult: { botCount: 7, matchDuration: 220 },
    },
  };

  const state = {
    started: false,
    ended: false,
    selectedModeKey: "medium",
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    keys: new Set(),
    mouse: {
      screenX: window.innerWidth / 2,
      screenY: window.innerHeight / 2,
      normX: 0,
      normY: 0,
      active: false,
    },
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      stamina: 100,
      maxStamina: 100,
      sprintExhausted: false,
      health: 100,
      maxHealth: 100,
    },
    bots: [],
    walls: [],
    particles: [],
    playerTrail: [],
    lobbies: [],
    currentLobbyId: null,
    lobbyCountdown: null,
    roomRefreshTimer: null,
    playerSettings: {
      username: "Player",
      color: "#3b82f6",
      debugMode: false,
    },
    pendingColor: "#3b82f6",
    wheelCutscene: null,
    ws: null,
    wsConnected: false,
    clientId: null,
    isMultiplayer: false,
    isKiller: true,
    remotePlayers: [],
    lastNetSend: 0,
    radarTimer: 20,
    radarPings: [],
    radarFlash: 0,
    matchTimer: 120,
    audioCtx: null,
    camera: {
      x: 0,
      y: 0,
      lookX: 0,
      lookY: 0,
    },
    lastTime: performance.now(),
  };

  function resizeCanvas() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    lightCanvas.width = canvas.width;
    lightCanvas.height = canvas.height;

    minimapCanvas.width = Math.floor(CONFIG.minimapSize * state.dpr);
    minimapCanvas.height = Math.floor(CONFIG.minimapSize * state.dpr);
    killerWheelCanvas.width = Math.floor(300 * state.dpr);
    killerWheelCanvas.height = Math.floor(300 * state.dpr);
  }

  /**
   * Deterministic 2D integer hash returning [0, 1) for infinite procedural layers.
   */
  function hash2D(ix, iy, seed) {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    h = (h ^ (h >>> 13)) | 0;
    h = Math.imul(h, 1274126177);
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
  }

  function dampFactor(speed, dt) {
    return 1 - Math.exp(-speed * dt);
  }

  function handleKeyDown(e) {
    if (!state.started || state.ended) return;

    if (e.code === "KeyR") {
      state.player.x = 0;
      state.player.y = 0;
      state.player.vx = 0;
      state.player.vy = 0;
      state.player.stamina = state.player.maxStamina;
      state.player.sprintExhausted = false;
      state.player.health = state.player.maxHealth;
      return;
    }
    state.keys.add(e.code);
  }

  function circleOverlapsWall(x, y, radius, wall) {
    const closestX = Math.max(wall.x, Math.min(x, wall.x + wall.w));
    const closestY = Math.max(wall.y, Math.min(y, wall.y + wall.h));
    const dx = x - closestX;
    const dy = y - closestY;
    return dx * dx + dy * dy < radius * radius;
  }

  function resolveWallCollisions(entity, radius, onHit) {
    for (const wall of state.walls) {
      const closestX = Math.max(wall.x, Math.min(entity.x, wall.x + wall.w));
      const closestY = Math.max(wall.y, Math.min(entity.y, wall.y + wall.h));
      const dx = entity.x - closestX;
      const dy = entity.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= radius * radius) continue;

      let nx = 0;
      let ny = 0;
      let overlap = 0;

      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        ny = dy / dist;
        overlap = radius - dist;
      } else {
        // Center is inside wall: push out along shallowest axis
        const leftPen = entity.x - wall.x;
        const rightPen = wall.x + wall.w - entity.x;
        const topPen = entity.y - wall.y;
        const bottomPen = wall.y + wall.h - entity.y;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

        if (minPen === leftPen) {
          nx = -1;
          overlap = leftPen + radius;
        } else if (minPen === rightPen) {
          nx = 1;
          overlap = rightPen + radius;
        } else if (minPen === topPen) {
          ny = -1;
          overlap = topPen + radius;
        } else {
          ny = 1;
          overlap = bottomPen + radius;
        }
      }

      entity.x += nx * overlap;
      entity.y += ny * overlap;

      const vn = entity.vx * nx + entity.vy * ny;
      if (vn < 0) {
        entity.vx -= vn * nx;
        entity.vy -= vn * ny;
      }

      if (onHit) onHit(nx, ny);
    }
  }

  /**
   * Seedable PRNG (mulberry32). Same seed => same sequence on every client.
   */
  function createSeededRandom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateMazeWalls(seed) {
    const rand =
      typeof seed === "number" && Number.isFinite(seed)
        ? createSeededRandom(seed)
        : Math.random;
    const cols = CONFIG.mazeCols;
    const rows = CONFIG.mazeRows;
    const cellW = CONFIG.mapWidth / cols;
    const cellH = CONFIG.mapHeight / rows;
    const halfMapW = CONFIG.mapWidth * 0.5;
    const halfMapH = CONFIG.mapHeight * 0.5;
    const t = CONFIG.wallThickness;

    const grid = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({
        visited: false,
        rightWall: true,
        bottomWall: true,
      }))
    );

    // Randomized DFS to guarantee all cells are connected
    const stack = [[Math.floor(rows / 2), Math.floor(cols / 2)]];
    grid[stack[0][0]][stack[0][1]].visited = true;

    while (stack.length > 0) {
      const [r, c] = stack[stack.length - 1];
      const neighbors = [];

      if (r > 0 && !grid[r - 1][c].visited) neighbors.push([r - 1, c, "up"]);
      if (r < rows - 1 && !grid[r + 1][c].visited) neighbors.push([r + 1, c, "down"]);
      if (c > 0 && !grid[r][c - 1].visited) neighbors.push([r, c - 1, "left"]);
      if (c < cols - 1 && !grid[r][c + 1].visited) neighbors.push([r, c + 1, "right"]);

      if (neighbors.length === 0) {
        stack.pop();
        continue;
      }

      const [nr, nc, dir] = neighbors[Math.floor(rand() * neighbors.length)];
      if (dir === "up") grid[nr][nc].bottomWall = false;
      else if (dir === "down") grid[r][c].bottomWall = false;
      else if (dir === "left") grid[nr][nc].rightWall = false;
      else if (dir === "right") grid[r][c].rightWall = false;

      grid[nr][nc].visited = true;
      stack.push([nr, nc]);
    }

    // Braid ~22% of interior walls so the maze has loops and alternate paths
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (c < cols - 1 && grid[r][c].rightWall && rand() < 0.22) {
          grid[r][c].rightWall = false;
        }
        if (r < rows - 1 && grid[r][c].bottomWall && rand() < 0.22) {
          grid[r][c].bottomWall = false;
        }
      }
    }

    const walls = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellX = -halfMapW + c * cellW;
        const cellY = -halfMapH + r * cellH;

        if (c < cols - 1 && grid[r][c].rightWall) {
          const wall = {
            x: cellX + cellW - t * 0.5,
            y: cellY - t * 0.5,
            w: t,
            h: cellH + t,
          };
          if (!circleOverlapsWall(0, 0, 90, wall)) {
            walls.push(wall);
          }
        }

        if (r < rows - 1 && grid[r][c].bottomWall) {
          const wall = {
            x: cellX - t * 0.5,
            y: cellY + cellH - t * 0.5,
            w: cellW + t,
            h: t,
          };
          if (!circleOverlapsWall(0, 0, 90, wall)) {
            walls.push(wall);
          }
        }
      }
    }

    state.walls = walls;
  }

  function spawnBots(count = CONFIG.botCount) {
    state.bots = [];
    const margin = 80;
    const halfW = CONFIG.mapWidth * 0.5 - margin;
    const halfH = CONFIG.mapHeight * 0.5 - margin;

    for (let i = 0; i < count; i++) {
      let bx = 0;
      let by = 0;
      let attempts = 0;
      // Pick a random spot inside the box map, away from player spawn and walls
      do {
        bx = (Math.random() * 2 - 1) * halfW;
        by = (Math.random() * 2 - 1) * halfH;
        attempts++;
      } while (
        attempts < 60 &&
        (Math.hypot(bx, by) < 180 ||
          state.walls.some((w) => circleOverlapsWall(bx, by, CONFIG.botRadius + 10, w)))
      );

      const angle = Math.random() * Math.PI * 2;
      state.bots.push({
        x: bx,
        y: by,
        vx: 0,
        vy: 0,
        angle,
        targetAngle: angle,
        wanderTimer: 0.8 + Math.random() * 2.5,
        health: 100,
        maxHealth: 100,
        hitCooldown: 0,
        hitPulse: 0,
        boostTimer: 0,
      });
    }
  }

  function ensureAudio() {
    if (!state.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        state.audioCtx = new AudioCtx();
      }
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }
  }

  function playSonarBeep() {
    if (!state.audioCtx) return;

    const ctxAudio = state.audioCtx;
    const now = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.28);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(gain);
    gain.connect(ctxAudio.destination);

    osc.start(now);
    osc.stop(now + 0.34);
  }

  function spawnHitParticles(x, y, color = "#ef4444", count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 190;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        radius: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-5 * dt);
      p.vy *= Math.exp(-5 * dt);
    }
  }

  function drawParticles() {
    if (state.particles.length === 0) return;
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;

    ctx.save();
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      const sx = p.x - state.camera.x + halfW;
      const sy = p.y - state.camera.y + halfH;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function playHitSound() {
    if (!state.audioCtx) return;

    const ctxAudio = state.audioCtx;
    const now = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctxAudio.destination);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateStatusGui() {
    const aliveHiders = state.isMultiplayer
      ? state.remotePlayers.filter((p) => !p.isKiller && p.health > 0).length + (!state.isKiller && state.player.health > 0 ? 1 : 0)
      : state.bots.filter((b) => b.health > 0).length;
    hidersLeftEl.textContent = String(aliveHiders);
    matchTimerEl.textContent = formatTime(state.matchTimer);
    matchTimerEl.classList.toggle("status-value--urgent", state.matchTimer <= 15);

    const showStamina = !state.isMultiplayer || state.isKiller;
    staminaItem.classList.toggle("hidden", !showStamina);
    staminaFill.style.width = `${Math.max(0, (state.player.stamina / state.player.maxStamina) * 100)}%`;

    const showHealth = state.isMultiplayer && !state.isKiller;
    healthItem.classList.toggle("hidden", !showHealth);
    const hpPct = Math.max(0, (state.player.health / state.player.maxHealth) * 100);
    healthFill.style.width = `${hpPct}%`;
    healthFill.style.background = hpPct > 50 ? "#22c55e" : hpPct > 25 ? "#f59e0b" : "#ef4444";
  }

  function endMatch(winner) {
    state.ended = true;
    state.keys.clear();

    if (winner === "seeker") {
      gameOverTitle.textContent = "Seeker Wins!";
      gameOverTitle.className = "menu-title result--seeker";
      gameOverSubtitle.textContent = `All hiders caught with ${formatTime(state.matchTimer)} remaining.`;
    } else {
      const aliveHiders = state.bots.filter((b) => b.health > 0).length;
      gameOverTitle.textContent = "Hiders Win!";
      gameOverTitle.className = "menu-title result--hiders";
      gameOverSubtitle.textContent =
        aliveHiders === 1
          ? "Time ran out — 1 hider survived."
          : `Time ran out — ${aliveHiders} hiders survived.`;
    }

    gameOver.classList.remove("hidden");
  }

  function returnToMenu() {
    state.started = false;
    state.ended = false;
    state.keys.clear();

    gameOver.classList.add("hidden");
    hud.classList.add("hidden");
    minimapContainer.classList.add("hidden");
    gameStatus.classList.add("hidden");
    menu.classList.remove("hidden");
  }

  function openBotModeMenu() {
    menu.classList.add("hidden");
    botModeMenu.classList.remove("hidden");
  }

  function closeBotModeMenu() {
    botModeMenu.classList.add("hidden");
    menu.classList.remove("hidden");
  }

  function openMultiplayerMenu() {
    menu.classList.add("hidden");
    multiplayerMenu.classList.remove("hidden");
  }

  function closeMultiplayerMenu() {
    multiplayerMenu.classList.add("hidden");
    menu.classList.remove("hidden");
  }

  function openCreateRoomMenu() {
    multiplayerMenu.classList.add("hidden");
    createRoomMenu.classList.remove("hidden");
    inputRoomName.focus();
  }

  function closeCreateRoomMenu() {
    createRoomMenu.classList.add("hidden");
    multiplayerMenu.classList.remove("hidden");
  }

  const LOBBIES_STORAGE_KEY = "locationary_lobbies";
  const SETTINGS_STORAGE_KEY = "locationary_settings";

  function generateRandomUsername() {
    const prefixes = ["Shadow", "Phantom", "Ghost", "Viper", "Wraith", "Specter", "Shade", "Raven"];
    const word = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(10 + Math.random() * 90);
    return `${word}${num}`;
  }

  function loadSettings() {
    let hasSavedName = false;
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.username) {
          state.playerSettings.username = String(parsed.username).slice(0, 20);
          hasSavedName = true;
        }
        if (parsed.color && parsed.color.toLowerCase() !== "#ef4444") {
          state.playerSettings.color = parsed.color;
        }
        if (typeof parsed.debugMode === "boolean") {
          state.playerSettings.debugMode = parsed.debugMode;
        }
      }
    } catch {
      // Ignore storage errors
    }
    if (!hasSavedName) {
      state.playerSettings.username = generateRandomUsername();
      saveSettings();
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.playerSettings));
    } catch {
      // Ignore storage errors
    }
  }

  function openSettingsMenu() {
    inputUsername.value = state.playerSettings.username;
    inputDebugMode.checked = state.playerSettings.debugMode;
    state.pendingColor = state.playerSettings.color;
    updateSwatchSelection();
    settingsMenu.classList.remove("hidden");
    inputUsername.focus();
  }

  function closeSettingsMenu() {
    settingsMenu.classList.add("hidden");
  }

  function updateSwatchSelection() {
    for (const swatch of colorSwatches) {
      swatch.classList.toggle("is-selected", swatch.dataset.color === state.pendingColor);
    }
  }

  function handleSettingsSubmit(e) {
    e.preventDefault();
    const name = inputUsername.value.trim() || "Player";
    state.playerSettings.username = name.slice(0, 20);
    if (state.pendingColor && state.pendingColor.toLowerCase() !== "#ef4444") {
      state.playerSettings.color = state.pendingColor;
    }
    state.playerSettings.debugMode = inputDebugMode.checked;
    if (state.started && !state.ended) {
      hud.classList.toggle("hidden", !state.playerSettings.debugMode);
    }
    saveSettings();
    if (state.wsConnected) {
      wsSend("set_profile", state.playerSettings);
    }
    closeSettingsMenu();
  }

  function loadLobbies() {
    try {
      const raw = localStorage.getItem(LOBBIES_STORAGE_KEY);
      state.lobbies = raw ? JSON.parse(raw) : [];
    } catch {
      state.lobbies = [];
    }
  }

  function saveLobbies() {
    try {
      localStorage.setItem(LOBBIES_STORAGE_KEY, JSON.stringify(state.lobbies));
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }

  function wsSend(type, payload = {}) {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify({ type, ...payload }));
    }
  }

  function connectMultiplayer() {
    if (window.location.protocol === "file:") return;
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${window.location.host}`);
    state.ws = ws;

    ws.addEventListener("open", () => {
      state.wsConnected = true;
      wsSend("set_profile", state.playerSettings);
    });

    ws.addEventListener("close", () => {
      state.wsConnected = false;
    });

    ws.addEventListener("message", (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === "welcome") {
        state.clientId = msg.id;
      } else if (msg.type === "room_list") {
        state.lobbies = msg.rooms || [];
        renderRoomListFromState();
      } else if (msg.type === "joined_lobby" || msg.type === "lobby_update") {
        if (msg.room) {
          const idx = state.lobbies.findIndex((l) => l.id === msg.room.id);
          if (idx >= 0) state.lobbies[idx] = msg.room;
          else state.lobbies.push(msg.room);
          state.currentLobbyId = msg.room.id;
          createRoomMenu.classList.add("hidden");
          joinRoomMenu.classList.add("hidden");
          multiplayerMenu.classList.add("hidden");
          enterLobby(msg.room.id);
        }
      } else if (msg.type === "lobby_countdown") {
        state.lobbyCountdown = msg.seconds;
        renderLobby();
      } else if (msg.type === "join_error") {
        window.alert(msg.message || "Could not join room.");
      } else if (msg.type === "match_begin") {
        state.currentLobbyId = null;
        state.lobbyCountdown = null;
        lobbyMenu.classList.add("hidden");
        state.isMultiplayer = true;
        state.isKiller = msg.killerId === state.clientId;
        const me = (msg.players || []).find((p) => p.id === state.clientId);
        state.remotePlayers = (msg.players || [])
          .filter((p) => p.id !== state.clientId)
          .map((p) => ({
            id: p.id,
            name: p.name,
            color: p.color || "#f59e0b",
            isKiller: p.isKiller,
            x: p.x || 0,
            y: p.y || 0,
            angle: -Math.PI / 2,
            health: 100,
            maxHealth: 100,
            hitPulse: 0,
          }));

        const participants = (msg.players || []).map((p) => p.name);
        startKillerCutscene(participants, () => {
          state.started = true;
          state.ended = false;
          state.keys.clear();
          state.player.x = me ? me.x || 0 : 0;
          state.player.y = me ? me.y || 0 : 0;
          state.player.vx = 0;
          state.player.vy = 0;
          state.camera.x = state.player.x;
          state.camera.y = state.player.y;
          state.bots = [];
          state.radarPings = [];
          state.radarFlash = 0;
          state.matchTimer = msg.duration || 180;
          state.lastTime = performance.now();
          generateMazeWalls(msg.seed);
          resolveWallCollisions(state.player, CONFIG.playerRadius);
          updateStatusGui();
          hud.classList.toggle("hidden", !state.playerSettings.debugMode);
          minimapContainer.classList.remove("hidden");
          gameStatus.classList.remove("hidden");
        });
      } else if (msg.type === "remote_state") {
        const rp = state.remotePlayers.find((p) => p.id === msg.id);
        if (rp) {
          rp.x = msg.x;
          rp.y = msg.y;
          rp.angle = msg.angle;
        }
      } else if (msg.type === "player_hit") {
        if (msg.targetId === state.clientId) {
          state.player.health = msg.health;
          state.radarFlash = 0.7;
          playHitSound();
          updateStatusGui();
        } else {
          const rp = state.remotePlayers.find((p) => p.id === msg.targetId);
          if (rp) {
            rp.health = msg.health;
            rp.hitPulse = 1;
            playHitSound();
          }
        }
      } else if (msg.type === "radar_ping") {
        state.radarFlash = 1;
        playSonarBeep();
        for (const h of msg.hiders || []) {
          state.radarPings.push({
            x: h.x,
            y: h.y,
            life: CONFIG.radarFadeDuration,
            maxLife: CONFIG.radarFadeDuration,
          });
        }
      } else if (msg.type === "match_end") {
        endMatch(msg.winner);
      }
    });
  }

  function handleCreateRoomSubmit(e) {
    e.preventDefault();
    const name = inputRoomName.value.trim() || "Shadow Maze";
    const password = inputRoomPassword.value;
    const maxPlayers = Number(inputMaxPlayers.value);
    const matchTime = inputMatchTime.value;

    if (state.wsConnected) {
      createRoomForm.reset();
      wsSend("create_room", { name, password, maxPlayers, matchTime });
      return;
    }

    loadLobbies();

    const lobby = {
      id: `room_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      hasPassword: password.length > 0,
      password,
      maxPlayers,
      matchTime,
      players: [{ name: state.playerSettings.username, role: "Host" }],
    };

    state.lobbies.push(lobby);
    saveLobbies();

    createRoomForm.reset();
    createRoomMenu.classList.add("hidden");
    enterLobby(lobby.id);
  }

  function triggerRoomRefresh() {
    if (roomRefreshIcon) {
      roomRefreshIcon.classList.remove("is-refreshing");
      void roomRefreshIcon.offsetWidth;
      roomRefreshIcon.classList.add("is-refreshing");
    }
    renderRoomList();
  }

  function stopRoomRefresh() {
    if (state.roomRefreshTimer) {
      clearInterval(state.roomRefreshTimer);
      state.roomRefreshTimer = null;
    }
  }

  function openJoinRoomMenu() {
    multiplayerMenu.classList.add("hidden");
    joinRoomMenu.classList.remove("hidden");
    triggerRoomRefresh();
    stopRoomRefresh();
    state.roomRefreshTimer = setInterval(triggerRoomRefresh, 5000);
  }

  function closeJoinRoomMenu() {
    stopRoomRefresh();
    joinRoomMenu.classList.add("hidden");
    multiplayerMenu.classList.remove("hidden");
  }

  function renderRoomList() {
    if (state.wsConnected) {
      wsSend("list_rooms");
      return;
    }
    loadLobbies();
    renderRoomListFromState();
  }

  function renderRoomListFromState() {
    roomListEl.innerHTML = "";

    if (state.lobbies.length === 0) {
      const empty = document.createElement("div");
      empty.className = "room-empty";
      empty.textContent = "No rooms available. Create one first!";
      roomListEl.appendChild(empty);
      return;
    }

    for (const lobby of state.lobbies) {
      const item = document.createElement("div");
      item.className = "room-item";

      const info = document.createElement("div");
      info.className = "room-item-info";

      const title = document.createElement("div");
      title.className = "room-item-name";
      title.textContent = lobby.hasPassword ? `🔒 ${lobby.name}` : lobby.name;

      const meta = document.createElement("div");
      meta.className = "room-item-meta";
      const timeLabel = lobby.matchTime === "auto" ? "Auto" : formatTime(Number(lobby.matchTime));
      meta.textContent = `${lobby.players.length}/${lobby.maxPlayers} Players · ${timeLabel}`;

      info.appendChild(title);
      info.appendChild(meta);

      const joinBtn = document.createElement("button");
      joinBtn.className = "room-join-btn";
      joinBtn.type = "button";
      joinBtn.textContent = "Join";
      joinBtn.disabled = lobby.players.length >= lobby.maxPlayers;
      joinBtn.addEventListener("click", () => attemptJoinLobby(lobby.id));

      item.appendChild(info);
      item.appendChild(joinBtn);
      roomListEl.appendChild(item);
    }
  }

  function attemptJoinLobby(lobbyId) {
    if (state.wsConnected) {
      const lobby = state.lobbies.find((l) => l.id === lobbyId);
      let password = "";
      if (lobby && lobby.hasPassword) {
        const entered = window.prompt(`Enter password for "${lobby.name}":`);
        if (entered === null) return;
        password = entered;
      }
      wsSend("join_room", { roomId: lobbyId, password });
      return;
    }

    loadLobbies();
    const lobby = state.lobbies.find((l) => l.id === lobbyId);
    if (!lobby) {
      renderRoomList();
      return;
    }

    if (lobby.hasPassword) {
      const entered = window.prompt(`Enter password for "${lobby.name}":`);
      if (entered === null || entered !== lobby.password) {
        return;
      }
    }

    if (lobby.players.length < lobby.maxPlayers) {
      lobby.players.push({ name: state.playerSettings.username, role: "Player" });
      saveLobbies();
    }

    stopRoomRefresh();
    joinRoomMenu.classList.add("hidden");
    enterLobby(lobby.id);
  }

  function enterLobby(lobbyId) {
    state.currentLobbyId = lobbyId;
    renderLobby();
    lobbyMenu.classList.remove("hidden");
  }

  function renderLobby() {
    if (!state.wsConnected) {
      loadLobbies();
    }
    const lobby = state.lobbies.find((l) => l.id === state.currentLobbyId);
    if (!lobby) {
      leaveLobby();
      return;
    }

    const isHost = state.wsConnected
      ? lobby.players.some((p) => p.id === state.clientId && p.role === "Host")
      : lobby.players.length > 0 && lobby.players[0].role === "Host";
    btnStartLobby.classList.toggle("hidden", !isHost);

    lobbyTitle.textContent = lobby.name;
    const timeLabel = lobby.matchTime === "auto" ? "Auto Time" : formatTime(Number(lobby.matchTime));
    const privacyLabel = lobby.hasPassword ? "Private" : "Public";
    const countdownLabel =
      state.lobbyCountdown !== null ? ` · Starting in ${Math.max(1, Math.ceil(state.lobbyCountdown))}s...` : "";
    lobbyMeta.textContent = `${lobby.players.length}/${lobby.maxPlayers} Players · ${timeLabel} · ${privacyLabel}${countdownLabel}`;

    if (lobby.players.length >= 5 && state.lobbyCountdown === null) {
      state.lobbyCountdown = 5;
    }

    lobbyPlayerList.innerHTML = "";
    for (const p of lobby.players) {
      const row = document.createElement("div");
      row.className = "lobby-player-item";

      const nameEl = document.createElement("span");
      nameEl.className = "lobby-player-name";
      nameEl.textContent = p.name;

      const badgeEl = document.createElement("span");
      badgeEl.className = "lobby-player-badge";
      badgeEl.textContent = p.role;

      row.appendChild(nameEl);
      row.appendChild(badgeEl);
      lobbyPlayerList.appendChild(row);
    }
  }

  function handleStartLobbyClick() {
    if (state.wsConnected) {
      wsSend("start_match");
      return;
    }
    if (state.lobbyCountdown === null) {
      state.lobbyCountdown = 0.05;
    }
  }

  function leaveLobby() {
    if (state.wsConnected) {
      wsSend("leave_room");
    }
    state.currentLobbyId = null;
    state.lobbyCountdown = null;
    lobbyMenu.classList.add("hidden");
    multiplayerMenu.classList.remove("hidden");
  }

  function updateLobbyCountdown(dt) {
    if (!state.currentLobbyId || state.lobbyCountdown === null) return;

    state.lobbyCountdown -= dt;
    if (state.lobbyCountdown <= 0) {
      const lobby = state.lobbies.find((l) => l.id === state.currentLobbyId);
      state.currentLobbyId = null;
      state.lobbyCountdown = null;
      lobbyMenu.classList.add("hidden");

      const hiderCount = lobby ? Math.max(1, lobby.players.length - 1) : 4;
      const duration =
        lobby && lobby.matchTime !== "auto"
          ? Number(lobby.matchTime)
          : 60 + hiderCount * 20;

      const participants = lobby
        ? [
            state.playerSettings.username,
            ...lobby.players
              .filter((p) => p.name !== state.playerSettings.username)
              .map((p) => p.name),
          ]
        : [state.playerSettings.username, "Player 2", "Player 3", "Player 4", "Player 5"];

      startKillerCutscene(participants, () => {
        state.started = true;
        state.ended = false;
        state.keys.clear();
        state.player.x = 0;
        state.player.y = 0;
        state.player.vx = 0;
        state.player.vy = 0;
        state.camera.x = 0;
        state.camera.y = 0;
        state.radarTimer = CONFIG.radarInterval;
        state.radarPings = [];
        state.radarFlash = 0;
        state.matchTimer = duration;
        state.lastTime = performance.now();
        generateMazeWalls();
        spawnBots(hiderCount);
        updateStatusGui();

        hud.classList.toggle("hidden", !state.playerSettings.debugMode);
        minimapContainer.classList.remove("hidden");
        gameStatus.classList.remove("hidden");
      });
      return;
    }

    renderLobby();
  }

  function enterMatchmaking() {
    if (state.wsConnected) {
      wsSend("matchmaking");
      return;
    }

    loadLobbies();
    let lobby = state.lobbies.find(
      (l) => !l.hasPassword && l.maxPlayers === 8 && l.players.length < 8 && l.isMatchmaking
    );

    if (!lobby) {
      lobby = {
        id: `mm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: "Public Matchmaking",
        hasPassword: false,
        password: "",
        maxPlayers: 8,
        matchTime: "auto",
        isMatchmaking: true,
        players: [{ name: state.playerSettings.username, role: "Host" }],
      };
      state.lobbies.push(lobby);
    } else {
      lobby.players.push({ name: state.playerSettings.username, role: "Player" });
    }

    saveLobbies();
    multiplayerMenu.classList.add("hidden");
    enterLobby(lobby.id);
  }

  function startKillerCutscene(participants, onComplete) {
    ensureAudio();
    const names = participants.length > 0 ? participants : [state.playerSettings.username];
    const sliceAngle = (Math.PI * 2) / names.length;
    const offset = (Math.random() - 0.5) * 0.4 * sliceAngle;
    const targetAngle = -Math.PI / 2 - sliceAngle * 0.5 + offset + Math.PI * 2 * 5;

    state.wheelCutscene = {
      names,
      startAngle: 0,
      targetAngle,
      elapsed: 0,
      spinDuration: 3.3,
      holdDuration: 1.1,
      lastSliceIndex: -1,
      doneAnnounced: false,
      onComplete,
    };

    killerWheelResult.textContent = "Spinning...";
    killerWheelResult.classList.remove("killer-wheel-result--chosen");
    killerWheelOverlay.classList.remove("hidden");
  }

  function updateKillerCutscene(dt) {
    const wc = state.wheelCutscene;
    if (!wc) return;

    wc.elapsed += dt;
    const t = Math.min(1, wc.elapsed / wc.spinDuration);
    const eased = 1 - Math.pow(1 - t, 4);
    const angle = wc.startAngle + (wc.targetAngle - wc.startAngle) * eased;

    drawKillerWheel(wc.names, angle);

    if (t >= 1 && !wc.doneAnnounced) {
      wc.doneAnnounced = true;
      killerWheelResult.textContent = `${wc.names[0]} is the Killer!`;
      killerWheelResult.classList.add("killer-wheel-result--chosen");
    }

    if (wc.elapsed >= wc.spinDuration + wc.holdDuration) {
      const cb = wc.onComplete;
      state.wheelCutscene = null;
      killerWheelOverlay.classList.add("hidden");
      cb();
    }
  }

  function drawKillerWheel(names, angle) {
    const size = 300;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const radius = 138;
    const sliceAngle = (Math.PI * 2) / names.length;
    const palette = ["#1e3a8a", "#0f766e", "#7c2d12", "#4c1d95", "#854d0e", "#831843", "#1e293b", "#312e81"];

    killerWheelCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    killerWheelCtx.clearRect(0, 0, size, size);

    for (let i = 0; i < names.length; i++) {
      const start = angle + i * sliceAngle;
      const end = start + sliceAngle;

      killerWheelCtx.fillStyle = i === 0 ? state.playerSettings.color : palette[i % palette.length];
      killerWheelCtx.strokeStyle = "rgba(248, 250, 252, 0.25)";
      killerWheelCtx.lineWidth = 1.5;

      killerWheelCtx.beginPath();
      killerWheelCtx.moveTo(cx, cy);
      killerWheelCtx.arc(cx, cy, radius, start, end);
      killerWheelCtx.closePath();
      killerWheelCtx.fill();
      killerWheelCtx.stroke();

      // Slice label
      killerWheelCtx.save();
      killerWheelCtx.translate(cx, cy);
      killerWheelCtx.rotate(start + sliceAngle * 0.5);
      killerWheelCtx.fillStyle = "#f8fafc";
      killerWheelCtx.font = "600 12px system-ui, -apple-system, sans-serif";
      killerWheelCtx.textAlign = "right";
      killerWheelCtx.textBaseline = "middle";
      const label = names[i].length > 12 ? `${names[i].slice(0, 11)}…` : names[i];
      killerWheelCtx.fillText(label, radius - 14, 0);
      killerWheelCtx.restore();
    }

    // Center hub
    killerWheelCtx.fillStyle = "#090d16";
    killerWheelCtx.strokeStyle = "#e2e8f0";
    killerWheelCtx.lineWidth = 2;
    killerWheelCtx.beginPath();
    killerWheelCtx.arc(cx, cy, 16, 0, Math.PI * 2);
    killerWheelCtx.fill();
    killerWheelCtx.stroke();
  }

  function startBotMode(modeKey = state.selectedModeKey) {
    ensureAudio();
    const preset = CONFIG.modes[modeKey] || CONFIG.modes.medium;
    state.selectedModeKey = modeKey in CONFIG.modes ? modeKey : "medium";

    menu.classList.add("hidden");
    botModeMenu.classList.add("hidden");
    gameOver.classList.add("hidden");

    const participants = [state.playerSettings.username];
    for (let i = 1; i <= preset.botCount; i++) {
      participants.push(`Bot ${i}`);
    }

    startKillerCutscene(participants, () => {
      state.started = true;
      state.ended = false;
      state.keys.clear();
      state.player.x = 0;
      state.player.y = 0;
      state.player.vx = 0;
      state.player.vy = 0;
      state.player.stamina = state.player.maxStamina;
      state.player.sprintExhausted = false;
      state.player.health = state.player.maxHealth;
      state.camera.x = 0;
      state.camera.y = 0;
      state.radarTimer = CONFIG.radarInterval;
      state.radarPings = [];
      state.radarFlash = 0;
      state.matchTimer = preset.matchDuration;
      state.lastTime = performance.now();
      generateMazeWalls();
      spawnBots(preset.botCount);
      updateStatusGui();

      hud.classList.toggle("hidden", !state.playerSettings.debugMode);
      minimapContainer.classList.remove("hidden");
      gameStatus.classList.remove("hidden");
    });
  }

  function handleKeyUp(e) {
    state.keys.delete(e.code);
  }

  function handleMouseMove(e) {
    state.mouse.screenX = e.clientX;
    state.mouse.screenY = e.clientY;
    state.mouse.active = true;

    const halfW = Math.max(state.width * 0.5, 1);
    const halfH = Math.max(state.height * 0.5, 1);
    state.mouse.normX = Math.max(-1, Math.min(1, (e.clientX - halfW) / halfW));
    state.mouse.normY = Math.max(-1, Math.min(1, (e.clientY - halfH) / halfH));
  }

  function handleMouseLeave() {
    state.mouse.normX = 0;
    state.mouse.normY = 0;
  }

  function clearInputs() {
    state.keys.clear();
  }

  function update(dt) {
    if (!state.started || state.ended) return;

    const { keys, player, camera, mouse } = state;

    // Movement input (WASD + Arrow fallback)
    let moveX = 0;
    let moveY = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) moveY -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) moveY += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;

    if (moveX !== 0 && moveY !== 0) {
      const invLen = 1 / Math.SQRT2;
      moveX *= invLen;
      moveY *= invLen;
    }

    const wantsSprint = (keys.has("ShiftLeft") || keys.has("ShiftRight")) && (moveX !== 0 || moveY !== 0);
    const canSprint = (!state.isMultiplayer || state.isKiller) && !player.sprintExhausted && player.stamina > 0;
    const sprinting = wantsSprint && canSprint;

    if (!state.isMultiplayer || state.isKiller) {
      if (sprinting) {
        player.stamina = Math.max(0, player.stamina - 34 * dt);
        if (player.stamina <= 0) player.sprintExhausted = true;
      } else {
        player.stamina = Math.min(player.maxStamina, player.stamina + 20 * dt);
        if (player.sprintExhausted && player.stamina >= 18) {
          player.sprintExhausted = false;
        }
      }
    }

    const accel = CONFIG.moveAccel * (sprinting ? CONFIG.sprintMultiplier : 1);

    player.vx += moveX * accel * dt;
    player.vy += moveY * accel * dt;

    const decay = Math.exp(-CONFIG.damping * dt);
    player.vx *= decay;
    player.vy *= decay;

    if (Math.hypot(player.vx, player.vy) < 0.5 && moveX === 0 && moveY === 0) {
      player.vx = 0;
      player.vy = 0;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Record player motion trail
    if (Math.hypot(player.vx, player.vy) > 40) {
      state.playerTrail.push({ x: player.x, y: player.y, life: 0.28 });
      if (state.playerTrail.length > 14) state.playerTrail.shift();
    }
    for (let i = state.playerTrail.length - 1; i >= 0; i--) {
      state.playerTrail[i].life -= dt;
      if (state.playerTrail[i].life <= 0) state.playerTrail.splice(i, 1);
    }
    updateParticles(dt);

    // Constrain player inside the box map
    const halfMapW = CONFIG.mapWidth * 0.5 - CONFIG.playerRadius;
    const halfMapH = CONFIG.mapHeight * 0.5 - CONFIG.playerRadius;

    if (player.x < -halfMapW) {
      player.x = -halfMapW;
      if (player.vx < 0) player.vx = 0;
    } else if (player.x > halfMapW) {
      player.x = halfMapW;
      if (player.vx > 0) player.vx = 0;
    }

    if (player.y < -halfMapH) {
      player.y = -halfMapH;
      if (player.vy < 0) player.vy = 0;
    } else if (player.y > halfMapH) {
      player.y = halfMapH;
      if (player.vy > 0) player.vy = 0;
    }

    resolveWallCollisions(player, CONFIG.playerRadius);

    // Smooth mouse look offset (drives parallax camera look-around)
    const targetLookX = mouse.normX * CONFIG.maxLookDistance;
    const targetLookY = mouse.normY * CONFIG.maxLookDistance;
    const lookLerp = dampFactor(CONFIG.lookSmoothing, dt);

    camera.lookX += (targetLookX - camera.lookX) * lookLerp;
    camera.lookY += (targetLookY - camera.lookY) * lookLerp;

    const targetCamX = player.x + camera.lookX;
    const targetCamY = player.y + camera.lookY;
    const camLerp = dampFactor(CONFIG.cameraFollowSpeed, dt);

    camera.x += (targetCamX - camera.x) * camLerp;
    camera.y += (targetCamY - camera.y) * camLerp;

    // Aim player toward world-space mouse cursor
    if (mouse.active) {
      const worldMouseX = camera.x + (mouse.screenX - state.width * 0.5);
      const worldMouseY = camera.y + (mouse.screenY - state.height * 0.5);
      const dx = worldMouseX - player.x;
      const dy = worldMouseY - player.y;
      if (dx * dx + dy * dy > 4) {
        player.angle = Math.atan2(dy, dx);
      }
    }

    if (state.isMultiplayer) {
      if (performance.now() - state.lastNetSend > 40) {
        state.lastNetSend = performance.now();
        wsSend("player_state", { x: player.x, y: player.y, angle: player.angle });
      }
      for (const rp of state.remotePlayers) {
        if (rp.hitPulse > 0) rp.hitPulse = Math.max(0, rp.hitPulse - dt * 3.2);
        if (state.isKiller && rp.health > 0) {
          const d = Math.hypot(rp.x - player.x, rp.y - player.y);
          if (d < CONFIG.playerRadius + CONFIG.botRadius) {
            wsSend("hit_player", { targetId: rp.id });
          }
        }
      }
      updateRadar(dt);
      state.matchTimer = Math.max(0, state.matchTimer - dt);
      updateStatusGui();
      return;
    }

    updateBots(dt);
    updateRadar(dt);

    state.matchTimer = Math.max(0, state.matchTimer - dt);
    updateStatusGui();

    const aliveHiders = state.bots.filter((b) => b.health > 0).length;
    if (aliveHiders === 0) {
      endMatch("seeker");
    } else if (state.matchTimer <= 0) {
      endMatch("hiders");
    }
  }

  function updateRadar(dt) {
    state.radarTimer -= dt;
    if (state.radarTimer <= 0) {
      state.radarTimer += CONFIG.radarInterval;
      state.radarFlash = 1;
      playSonarBeep();

      for (const bot of state.bots) {
        state.radarPings.push({
          x: bot.x,
          y: bot.y,
          life: CONFIG.radarFadeDuration,
          maxLife: CONFIG.radarFadeDuration,
        });
      }
    }

    if (state.radarFlash > 0) {
      state.radarFlash = Math.max(0, state.radarFlash - dt * 2.8);
    }

    for (let i = state.radarPings.length - 1; i >= 0; i--) {
      state.radarPings[i].life -= dt;
      if (state.radarPings[i].life <= 0) {
        state.radarPings.splice(i, 1);
      }
    }
  }

  function isPointBlocked(x, y, radius) {
    const halfMapW = CONFIG.mapWidth * 0.5 - radius;
    const halfMapH = CONFIG.mapHeight * 0.5 - radius;
    if (x < -halfMapW || x > halfMapW || y < -halfMapH || y > halfMapH) {
      return true;
    }
    for (const wall of state.walls) {
      if (circleOverlapsWall(x, y, radius, wall)) {
        return true;
      }
    }
    return false;
  }

  function raycastWalls(ox, oy, dx, dy, maxDist) {
    let closest = maxDist;

    for (const wall of state.walls) {
      const minX = wall.x;
      const maxX = wall.x + wall.w;
      const minY = wall.y;
      const maxY = wall.y + wall.h;

      let tMin = 0;
      let tMax = closest;

      if (Math.abs(dx) < 1e-8) {
        if (ox < minX || ox > maxX) continue;
      } else {
        const invDx = 1 / dx;
        let t1 = (minX - ox) * invDx;
        let t2 = (maxX - ox) * invDx;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) continue;
      }

      if (Math.abs(dy) < 1e-8) {
        if (oy < minY || oy > maxY) continue;
      } else {
        const invDy = 1 / dy;
        let t1 = (minY - oy) * invDy;
        let t2 = (maxY - oy) * invDy;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) continue;
      }

      if (tMin >= 0 && tMin < closest) {
        closest = tMin;
      }
    }

    return closest;
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const hit = raycastWalls(x1, y1, dx / dist, dy / dist, dist);
    return hit >= dist - 1;
  }

  function isBotInLight(bot) {
    const dx = bot.x - state.player.x;
    const dy = bot.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > CONFIG.visionRange) return false;

    const angleToBot = Math.atan2(dy, dx);
    let diff = angleToBot - state.player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    if (Math.abs(diff) > CONFIG.visionHalfAngle * 1.1) return false;
    return hasLineOfSight(state.player.x, state.player.y, bot.x, bot.y);
  }

  /**
   * Hider's virtual flashlight: invisible to the seeker and sees through walls.
   */
  function isPlayerInHiderLight(bot) {
    const dx = state.player.x - bot.x;
    const dy = state.player.y - bot.y;
    const dist = Math.hypot(dx, dy);
    if (dist > CONFIG.hiderVisionRange) return false;

    const angleToPlayer = Math.atan2(dy, dx);
    let diff = angleToPlayer - bot.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    return Math.abs(diff) <= CONFIG.visionHalfAngle * 1.1;
  }

  function updateBots(dt) {
    const halfMapW = CONFIG.mapWidth * 0.5 - CONFIG.botRadius;
    const halfMapH = CONFIG.mapHeight * 0.5 - CONFIG.botRadius;
    const feelerDist = 62;
    const sideDist = 52;
    const probeRadius = CONFIG.botRadius + 6;
    const touchDist = CONFIG.playerRadius + CONFIG.botRadius;

    for (let i = state.bots.length - 1; i >= 0; i--) {
      const bot = state.bots[i];
      if (bot.hitCooldown > 0) bot.hitCooldown = Math.max(0, bot.hitCooldown - dt);
      if (bot.hitPulse > 0) bot.hitPulse = Math.max(0, bot.hitPulse - dt * 3.2);
      if (bot.boostTimer > 0) bot.boostTimer = Math.max(0, bot.boostTimer - dt);

      if (bot.health <= 0) {
        if (bot.hitPulse <= 0) {
          state.bots.splice(i, 1);
        }
        continue;
      }

      bot.wanderTimer -= dt;
      const inLight = isBotInLight(bot);
      const seesPlayer = isPlayerInHiderLight(bot);
      const evading = inLight || seesPlayer;

      if (evading) {
        // Scramble out of the player's light cone or away from spotted seeker
        const awayAngle = Math.atan2(bot.y - state.player.y, bot.x - state.player.x);
        const candidates = [
          awayAngle + 0.85,
          awayAngle - 0.85,
          awayAngle,
          awayAngle + 1.4,
          awayAngle - 1.4,
        ];
        for (const cand of candidates) {
          const cx = bot.x + Math.cos(cand) * feelerDist;
          const cy = bot.y + Math.sin(cand) * feelerDist;
          if (!isPointBlocked(cx, cy, probeRadius)) {
            bot.targetAngle = cand;
            break;
          }
        }
        bot.wanderTimer = 0.45;
      } else {
        // Proactive look-ahead feeler to steer around walls before hitting them
        const aheadX = bot.x + Math.cos(bot.angle) * feelerDist;
        const aheadY = bot.y + Math.sin(bot.angle) * feelerDist;

        if (isPointBlocked(aheadX, aheadY, probeRadius)) {
          const leftBlocked = isPointBlocked(
            bot.x + Math.cos(bot.angle - 0.7) * sideDist,
            bot.y + Math.sin(bot.angle - 0.7) * sideDist,
            probeRadius
          );
          const rightBlocked = isPointBlocked(
            bot.x + Math.cos(bot.angle + 0.7) * sideDist,
            bot.y + Math.sin(bot.angle + 0.7) * sideDist,
            probeRadius
          );

          if (!leftBlocked && rightBlocked) {
            bot.targetAngle = bot.angle - 0.95;
          } else if (!rightBlocked && leftBlocked) {
            bot.targetAngle = bot.angle + 0.95;
          } else if (!leftBlocked && !rightBlocked) {
            bot.targetAngle = bot.angle + (Math.random() < 0.5 ? -0.95 : 0.95);
          } else {
            bot.targetAngle = bot.angle + Math.PI * 0.85;
          }
          bot.wanderTimer = 0.7 + Math.random() * 1.1;
        } else if (bot.wanderTimer <= 0) {
          const candidate = bot.angle + (Math.random() * 2 - 1) * Math.PI * 0.65;
          const candX = bot.x + Math.cos(candidate) * feelerDist;
          const candY = bot.y + Math.sin(candidate) * feelerDist;
          if (!isPointBlocked(candX, candY, probeRadius)) {
            bot.targetAngle = candidate;
          }
          bot.wanderTimer = 1.6 + Math.random() * 2.4;
        }
      }

      const turnLerp = dampFactor(evading ? 14 : 8.5, dt);

      // Shortest-angle interpolation toward targetAngle
      let diff = bot.targetAngle - bot.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      bot.angle += diff * turnLerp;

      const speedMult = Math.max(bot.boostTimer > 0 ? 1.32 : 1, evading ? 1.15 : 1);
      const currentSpeed = CONFIG.botSpeed * speedMult;
      bot.vx = Math.cos(bot.angle) * currentSpeed;
      bot.vy = Math.sin(bot.angle) * currentSpeed;
      bot.x += bot.vx * dt;
      bot.y += bot.vy * dt;

      if (bot.x < -halfMapW) {
        bot.x = -halfMapW;
        bot.targetAngle = 0 + (Math.random() - 0.5) * 0.7;
      } else if (bot.x > halfMapW) {
        bot.x = halfMapW;
        bot.targetAngle = Math.PI + (Math.random() - 0.5) * 0.7;
      }

      if (bot.y < -halfMapH) {
        bot.y = -halfMapH;
        bot.targetAngle = Math.PI * 0.5 + (Math.random() - 0.5) * 0.7;
      } else if (bot.y > halfMapH) {
        bot.y = halfMapH;
        bot.targetAngle = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.7;
      }

      resolveWallCollisions(bot, CONFIG.botRadius, (nx, ny) => {
        const awayDot = Math.cos(bot.targetAngle) * nx + Math.sin(bot.targetAngle) * ny;
        if (awayDot < 0.25) {
          bot.targetAngle = Math.atan2(ny, nx) + (Math.random() - 0.5) * 0.8;
          bot.wanderTimer = 0.8 + Math.random() * 1.2;
        }
      });

      // Player touch damage (25% health per hit)
      const dx = bot.x - state.player.x;
      const dy = bot.y - state.player.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < touchDist * touchDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const ny = dy / dist;
        const push = touchDist - dist;
        bot.x += nx * push;
        bot.y += ny * push;
        resolveWallCollisions(bot, CONFIG.botRadius);

        if (bot.hitCooldown <= 0) {
          bot.health = Math.max(0, bot.health - 25);
          bot.hitCooldown = 0.55;
          bot.hitPulse = 1;
          bot.boostTimer = 1.35;
          spawnHitParticles(bot.x, bot.y, "#ef4444", 14);
          playHitSound();
        }
      }
    }
  }

  /**
   * Renders an infinite procedural dot/mote parallax layer.
   */
  function drawParallaxPoints({ factor, cellSize, seed, density, minR, maxR, color, alpha }) {
    const camX = state.camera.x * factor;
    const camY = state.camera.y * factor;
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;

    const minCol = Math.floor((camX - halfW) / cellSize) - 1;
    const maxCol = Math.floor((camX + halfW) / cellSize) + 1;
    const minRow = Math.floor((camY - halfH) / cellSize) - 1;
    const maxRow = Math.floor((camY + halfH) / cellSize) + 1;

    ctx.fillStyle = color;

    for (let cy = minRow; cy <= maxRow; cy++) {
      for (let cx = minCol; cx <= maxCol; cx++) {
        if (hash2D(cx, cy, seed) > density) continue;

        const ox = hash2D(cx, cy, seed + 17) * cellSize;
        const oy = hash2D(cx, cy, seed + 53) * cellSize;
        const r = minR + hash2D(cx, cy, seed + 97) * (maxR - minR);
        const a = alpha * (0.45 + 0.55 * hash2D(cx, cy, seed + 131));

        const sx = cx * cellSize + ox - camX + halfW;
        const sy = cy * cellSize + oy - camY + halfH;

        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }

  /**
   * Renders a subtle parallax coordinate grid at the specified depth factor.
   */
  function drawParallaxGrid({ factor, cellSize, majorInterval, minorColor, majorColor, lineWidth }) {
    const camX = state.camera.x * factor;
    const camY = state.camera.y * factor;
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;

    const left = camX - halfW;
    const right = camX + halfW;
    const top = camY - halfH;
    const bottom = camY + halfH;

    const startCol = Math.floor(left / cellSize);
    const endCol = Math.ceil(right / cellSize);
    const startRow = Math.floor(top / cellSize);
    const endRow = Math.ceil(bottom / cellSize);

    ctx.lineWidth = lineWidth;

    for (let col = startCol; col <= endCol; col++) {
      const sx = col * cellSize - camX + halfW;
      const isMajor = majorInterval > 0 && col % majorInterval === 0;
      ctx.strokeStyle = isMajor ? majorColor : minorColor;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, state.height);
      ctx.stroke();
    }

    for (let row = startRow; row <= endRow; row++) {
      const sy = row * cellSize - camY + halfH;
      const isMajor = majorInterval > 0 && row % majorInterval === 0;
      ctx.strokeStyle = isMajor ? majorColor : minorColor;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(state.width, sy);
      ctx.stroke();
    }
  }

  function drawBoxMap() {
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;
    const halfMapW = CONFIG.mapWidth * 0.5;
    const halfMapH = CONFIG.mapHeight * 0.5;

    const left = -halfMapW - state.camera.x + halfW;
    const top = -halfMapH - state.camera.y + halfH;
    const w = CONFIG.mapWidth;
    const h = CONFIG.mapHeight;

    // Box floor surface (distinct from the outer void)
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 38, 0.72)";
    ctx.fillRect(left, top, w, h);

    // Clip world grid to the inside of the box map
    ctx.beginPath();
    ctx.rect(left, top, w, h);
    ctx.clip();

    drawParallaxGrid({
      factor: 1.0,
      cellSize: CONFIG.gridCellSize,
      majorInterval: CONFIG.gridMajorInterval,
      minorColor: "rgba(148, 163, 184, 0.08)",
      majorColor: "rgba(148, 163, 184, 0.16)",
      lineWidth: 1,
    });

    drawWorldOrigin();
    drawMazeWalls();
    ctx.restore();

    // Box outer walls
    ctx.save();
    ctx.strokeStyle = "rgba(96, 165, 250, 0.18)";
    ctx.lineWidth = 10;
    ctx.strokeRect(left, top, w, h);

    ctx.strokeStyle = "rgba(147, 197, 253, 0.75)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(left, top, w, h);

    // Subtle corner accents
    const cornerLen = 28;
    ctx.strokeStyle = "#bfdbfe";
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(left, top + cornerLen);
    ctx.lineTo(left, top);
    ctx.lineTo(left + cornerLen, top);
    // Top-right
    ctx.moveTo(left + w - cornerLen, top);
    ctx.lineTo(left + w, top);
    ctx.lineTo(left + w, top + cornerLen);
    // Bottom-right
    ctx.moveTo(left + w, top + h - cornerLen);
    ctx.lineTo(left + w, top + h);
    ctx.lineTo(left + w - cornerLen, top + h);
    // Bottom-left
    ctx.moveTo(left + cornerLen, top + h);
    ctx.lineTo(left, top + h);
    ctx.lineTo(left, top + h - cornerLen);
    ctx.stroke();
    ctx.restore();
  }

  function drawMazeWalls() {
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;

    ctx.save();
    ctx.fillStyle = "#162033";
    ctx.strokeStyle = "rgba(147, 197, 253, 0.55)";
    ctx.lineWidth = 1.5;

    for (const wall of state.walls) {
      const sx = wall.x - state.camera.x + halfW;
      const sy = wall.y - state.camera.y + halfH;

      if (
        sx + wall.w < -20 ||
        sx > state.width + 20 ||
        sy + wall.h < -20 ||
        sy > state.height + 20
      ) {
        continue;
      }

      ctx.fillRect(sx, sy, wall.w, wall.h);
      ctx.strokeRect(sx, sy, wall.w, wall.h);
    }

    ctx.restore();
  }

  function drawWorldOrigin() {
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;
    const ox = -state.camera.x + halfW;
    const oy = -state.camera.y + halfH;

    if (ox < -60 || ox > state.width + 60 || oy < -60 || oy > state.height + 60) {
      return;
    }

    ctx.save();
    ctx.strokeStyle = "rgba(147, 197, 253, 0.25)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(ox, oy, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(ox - 10, oy);
    ctx.lineTo(ox + 10, oy);
    ctx.moveTo(ox, oy - 10);
    ctx.lineTo(ox, oy + 10);
    ctx.stroke();

    ctx.fillStyle = "rgba(147, 197, 253, 0.45)";
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillText("(0, 0)", ox + 28, oy + 4);
    ctx.restore();
  }

  function drawRemotePlayers() {
    if (!state.isMultiplayer) return;
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;
    const r = CONFIG.botRadius;

    for (const rp of state.remotePlayers) {
      if (rp.health <= 0 && rp.hitPulse <= 0) continue;
      const rx = rp.x - state.camera.x + halfW;
      const ry = rp.y - state.camera.y + halfH;

      ctx.save();
      ctx.translate(rx, ry);
      if (rp.health <= 0) ctx.globalAlpha = Math.max(0, rp.hitPulse);

      if (rp.hitPulse > 0) {
        const pulseRadius = r + (1 - rp.hitPulse) * 24;
        ctx.strokeStyle = `rgba(239, 68, 68, ${rp.hitPulse * 0.9})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.rotate(rp.angle);
      ctx.fillStyle = rp.hitPulse > 0.35 ? "#ef4444" : rp.color;
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBots() {
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;
    const r = CONFIG.botRadius;

    for (const bot of state.bots) {
      const bx = bot.x - state.camera.x + halfW;
      const by = bot.y - state.camera.y + halfH;

      if (bx < -r * 3 || bx > state.width + r * 3 || by < -r * 3 || by > state.height + r * 3) {
        continue;
      }

      ctx.save();
      ctx.translate(bx, by);
      if (bot.health <= 0) {
        ctx.globalAlpha = Math.max(0, bot.hitPulse);
      }

      // Red pulse ring when hit
      if (bot.hitPulse > 0) {
        const pulseRadius = r + (1 - bot.hitPulse) * 24;
        ctx.strokeStyle = `rgba(239, 68, 68, ${bot.hitPulse * 0.9})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft ground shadow
      const shadowOffsetX = -state.camera.lookX * 0.035;
      const shadowOffsetY = 6 - state.camera.lookY * 0.035;
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.beginPath();
      ctx.arc(shadowOffsetX, shadowOffsetY, r * 1.05, 0, Math.PI * 2);
      ctx.fill();

      // Bot body (no flashlight cone, flashes red on hit)
      ctx.save();
      ctx.rotate(bot.angle);
      ctx.fillStyle = bot.hitPulse > 0.35 ? "#ef4444" : "#f59e0b";
      ctx.strokeStyle = bot.hitPulse > 0.35 ? "#fecaca" : "#fde68a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Forward directional chevron
      ctx.fillStyle = "#fffbeb";
      ctx.beginPath();
      ctx.moveTo(r + 3, 0);
      ctx.lineTo(r - 6, -5);
      ctx.lineTo(r - 3, 0);
      ctx.lineTo(r - 6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Compact health bar when damaged
      if (bot.health < bot.maxHealth && bot.health > 0) {
        const barW = 28;
        const barH = 4;
        const barX = -barW * 0.5;
        const barY = -r - 12;

        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

        ctx.fillStyle = "#ef4444";
        ctx.fillRect(barX, barY, barW * (bot.health / bot.maxHealth), barH);
      }

      ctx.restore();
    }
  }

  function drawPlayer() {
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;
    const px = state.player.x - state.camera.x + halfW;
    const py = state.player.y - state.camera.y + halfH;
    const { angle } = state.player;
    const r = CONFIG.playerRadius;

    // Subtle motion trail
    if (state.playerTrail.length > 0) {
      ctx.save();
      for (const pt of state.playerTrail) {
        const a = Math.max(0, pt.life / 0.28) * 0.22;
        const tx = pt.x - state.camera.x + halfW;
        const ty = pt.y - state.camera.y + halfH;
        ctx.globalAlpha = a;
        ctx.fillStyle = state.playerSettings.color;
        ctx.beginPath();
        ctx.arc(tx, ty, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);

    // Subtle directional vision cone toward mouse cursor
    const coneLen = 220;
    const coneHalfAngle = 0.36;
    const coneGrad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, coneLen);
    coneGrad.addColorStop(0, "rgba(96, 165, 250, 0.16)");
    coneGrad.addColorStop(1, "rgba(96, 165, 250, 0)");

    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, coneLen, angle - coneHalfAngle, angle + coneHalfAngle);
    ctx.closePath();
    ctx.fill();

    // Soft ground shadow shifted slightly by camera parallax offset
    const shadowOffsetX = -state.camera.lookX * 0.035;
    const shadowOffsetY = 6 - state.camera.lookY * 0.035;
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.arc(shadowOffsetX, shadowOffsetY, r * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Outer ambient halo
    ctx.strokeStyle = "rgba(147, 197, 253, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.stroke();

    // Player body rotated toward mouse
    ctx.rotate(angle);

    ctx.fillStyle = state.playerSettings.color;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Forward directional visor / chevron
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(r + 4, 0);
    ctx.lineTo(r - 7, -6);
    ctx.lineTo(r - 4, 0);
    ctx.lineTo(r - 7, 6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Faint aim tether from player toward cursor
    if (state.mouse.active) {
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(angle) * (r + 10), py + Math.sin(angle) * (r + 10));
      ctx.lineTo(state.mouse.screenX, state.mouse.screenY);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDarknessMask() {
    const halfW = state.width * 0.5;
    const halfH = state.height * 0.5;
    const px = state.player.x - state.camera.x + halfW;
    const py = state.player.y - state.camera.y + halfH;
    const { angle } = state.player;
    const r = CONFIG.playerRadius;

    lightCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    lightCtx.globalCompositeOperation = "source-over";
    lightCtx.clearRect(0, 0, state.width, state.height);

    // Cover the entire viewport in darkness
    lightCtx.fillStyle = `rgba(3, 5, 10, ${CONFIG.darknessAlpha})`;
    lightCtx.fillRect(0, 0, state.width, state.height);

    // Carve out the lit area where the player looks ahead
    lightCtx.globalCompositeOperation = "destination-out";

    const coneLayers = [
      { angleScale: 1.28, rangeScale: 1.05, strength: 0.32 },
      { angleScale: 1.08, rangeScale: 1.0, strength: 0.55 },
      { angleScale: 0.88, rangeScale: 0.96, strength: 1.0 },
    ];

    for (const layer of coneLayers) {
      const range = CONFIG.visionRange * layer.rangeScale;
      const halfCone = CONFIG.visionHalfAngle * layer.angleScale;
      const grad = lightCtx.createRadialGradient(px, py, r * 0.6, px, py, range);
      grad.addColorStop(0, `rgba(0, 0, 0, ${layer.strength})`);
      grad.addColorStop(0.55, `rgba(0, 0, 0, ${layer.strength * 0.85})`);
      grad.addColorStop(0.85, `rgba(0, 0, 0, ${layer.strength * 0.35})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      lightCtx.fillStyle = grad;
      lightCtx.beginPath();
      lightCtx.moveTo(px, py);

      const rayCount = 56;
      for (let i = 0; i <= rayCount; i++) {
        const rayAngle = angle - halfCone + (i / rayCount) * (halfCone * 2);
        const rdx = Math.cos(rayAngle);
        const rdy = Math.sin(rayAngle);
        const hitDist = raycastWalls(state.player.x, state.player.y, rdx, rdy, range);
        const hx = state.player.x + rdx * hitDist - state.camera.x + halfW;
        const hy = state.player.y + rdy * hitDist - state.camera.y + halfH;
        lightCtx.lineTo(hx, hy);
      }

      lightCtx.closePath();
      lightCtx.fill();
    }

    // Small ambient glow right around the player body
    const selfRadius = r * 3.2;
    const selfGrad = lightCtx.createRadialGradient(px, py, r * 0.4, px, py, selfRadius);
    selfGrad.addColorStop(0, "rgba(0, 0, 0, 0.95)");
    selfGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.45)");
    selfGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    lightCtx.fillStyle = selfGrad;
    lightCtx.beginPath();
    lightCtx.arc(px, py, selfRadius, 0, Math.PI * 2);
    lightCtx.fill();

    lightCtx.globalCompositeOperation = "source-over";

    // Composite darkness mask onto the main canvas
    ctx.drawImage(lightCanvas, 0, 0, state.width, state.height);
  }

  function drawMinimap() {
    if (!state.started) return;

    const size = CONFIG.minimapSize;
    const scaleX = size / CONFIG.mapWidth;
    const scaleY = size / CONFIG.mapHeight;
    const halfMapW = CONFIG.mapWidth * 0.5;
    const halfMapH = CONFIG.mapHeight * 0.5;

    minimapCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    minimapCtx.clearRect(0, 0, size, size);

    // Map background
    minimapCtx.fillStyle = "#090d16";
    minimapCtx.fillRect(0, 0, size, size);

    // Maze walls
    minimapCtx.fillStyle = "rgba(147, 197, 253, 0.45)";
    for (const wall of state.walls) {
      const mx = (wall.x + halfMapW) * scaleX;
      const my = (wall.y + halfMapH) * scaleY;
      const mw = Math.max(1.5, wall.w * scaleX);
      const mh = Math.max(1.5, wall.h * scaleY);
      minimapCtx.fillRect(mx, my, mw, mh);
    }

    // Box border
    minimapCtx.strokeStyle = "rgba(147, 197, 253, 0.65)";
    minimapCtx.lineWidth = 1.5;
    minimapCtx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);

    // Fading bot radar pings (every 20s)
    for (const ping of state.radarPings) {
      const t = Math.max(0, ping.life / ping.maxLife);
      const bx = (ping.x + halfMapW) * scaleX;
      const by = (ping.y + halfMapH) * scaleY;

      minimapCtx.fillStyle = `rgba(239, 68, 68, ${t})`;
      minimapCtx.beginPath();
      minimapCtx.arc(bx, by, 3, 0, Math.PI * 2);
      minimapCtx.fill();

      const ringRadius = 3 + (1 - t) * 7;
      minimapCtx.strokeStyle = `rgba(239, 68, 68, ${t * 0.6})`;
      minimapCtx.lineWidth = 1.2;
      minimapCtx.beginPath();
      minimapCtx.arc(bx, by, ringRadius, 0, Math.PI * 2);
      minimapCtx.stroke();
    }

    // Player position and look direction
    const px = (state.player.x + halfMapW) * scaleX;
    const py = (state.player.y + halfMapH) * scaleY;

    minimapCtx.save();
    minimapCtx.translate(px, py);

    // Mini vision cone indicator
    minimapCtx.fillStyle = "rgba(96, 165, 250, 0.28)";
    minimapCtx.beginPath();
    minimapCtx.moveTo(0, 0);
    minimapCtx.arc(
      0,
      0,
      16,
      state.player.angle - CONFIG.visionHalfAngle,
      state.player.angle + CONFIG.visionHalfAngle
    );
    minimapCtx.closePath();
    minimapCtx.fill();

    // Player dot
    minimapCtx.fillStyle = state.playerSettings.color;
    minimapCtx.strokeStyle = "#f8fafc";
    minimapCtx.lineWidth = 1.2;
    minimapCtx.beginPath();
    minimapCtx.arc(0, 0, 3.2, 0, Math.PI * 2);
    minimapCtx.fill();
    minimapCtx.stroke();

    minimapCtx.restore();
  }

  function drawRadarFlash() {
    if (state.radarFlash <= 0) return;

    const cx = state.width * 0.5;
    const cy = state.height * 0.5;
    const outerRadius = Math.hypot(cx, cy);
    const alpha = state.radarFlash;

    const grad = ctx.createRadialGradient(cx, cy, outerRadius * 0.2, cx, cy, outerRadius);
    grad.addColorStop(0, `rgba(239, 68, 68, ${alpha * 0.06})`);
    grad.addColorStop(1, `rgba(239, 68, 68, ${alpha * 0.24})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  function drawVignette() {
    const cx = state.width * 0.5;
    const cy = state.height * 0.5;
    const outerRadius = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerRadius * 0.45, cx, cy, outerRadius);
    grad.addColorStop(0, "rgba(9, 12, 18, 0)");
    grad.addColorStop(1, "rgba(4, 6, 10, 0.55)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, state.width, state.height);
  }

  function render() {
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    // Clear sky/void backdrop
    ctx.fillStyle = "#090c12";
    ctx.fillRect(0, 0, state.width, state.height);

    // Layer 1: Far deep background stars/specks (slow parallax)
    drawParallaxPoints({
      factor: 0.12,
      cellSize: 160,
      seed: 11,
      density: 0.45,
      minR: 0.8,
      maxR: 1.8,
      color: "#94a3b8",
      alpha: 0.35,
    });

    // Layer 2: Distant structural grid (subtle depth separation)
    drawParallaxGrid({
      factor: 0.35,
      cellSize: 220,
      majorInterval: 4,
      minorColor: "rgba(148, 163, 184, 0.03)",
      majorColor: "rgba(148, 163, 184, 0.06)",
      lineWidth: 1,
    });

    // Layer 3: Mid-depth ambient nodes
    drawParallaxPoints({
      factor: 0.58,
      cellSize: 190,
      seed: 42,
      density: 0.32,
      minR: 1.5,
      maxR: 3.0,
      color: "#60a5fa",
      alpha: 0.22,
    });

    // Layer 4: Box map floor, clipped world grid, origin, and walls (1.0x camera speed)
    drawBoxMap();
    drawBots();
    drawRemotePlayers();
    drawParticles();
    drawPlayer();

    // Layer 5: Foreground atmospheric motes (faster than world plane for foreground parallax)
    drawParallaxPoints({
      factor: 1.28,
      cellSize: 260,
      seed: 89,
      density: 0.25,
      minR: 1.6,
      maxR: 3.2,
      color: "#cbd5e1",
      alpha: 0.14,
    });

    drawDarknessMask();
    drawVignette();
    drawRadarFlash();
    drawMinimap();

    hudStats.textContent =
      `pos (${Math.round(state.player.x)}, ${Math.round(state.player.y)})` +
      ` · look (${Math.round(state.camera.lookX)}, ${Math.round(state.camera.lookY)})`;
  }

  function loop(now) {
    const dt = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;

    updateLobbyCountdown(dt);
    updateKillerCutscene(dt);
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  btnBotMode.addEventListener("click", openBotModeMenu);
  btnBackFromModes.addEventListener("click", closeBotModeMenu);
  btnMultiplayer.addEventListener("click", openMultiplayerMenu);
  btnBackFromMultiplayer.addEventListener("click", closeMultiplayerMenu);
  btnJoinRoom.addEventListener("click", openJoinRoomMenu);
  btnBackFromJoinRoom.addEventListener("click", closeJoinRoomMenu);
  btnCreateRoom.addEventListener("click", openCreateRoomMenu);
  btnMatchmaking.addEventListener("click", enterMatchmaking);
  btnBackFromCreateRoom.addEventListener("click", closeCreateRoomMenu);
  createRoomForm.addEventListener("submit", handleCreateRoomSubmit);
  btnStartLobby.addEventListener("click", handleStartLobbyClick);
  btnLeaveLobby.addEventListener("click", leaveLobby);
  btnSettings.addEventListener("click", openSettingsMenu);
  btnCloseSettings.addEventListener("click", closeSettingsMenu);
  settingsForm.addEventListener("submit", handleSettingsSubmit);
  for (const swatch of colorSwatches) {
    swatch.addEventListener("click", () => {
      state.pendingColor = swatch.dataset.color;
      updateSwatchSelection();
    });
  }
  loadSettings();
  connectMultiplayer();
  for (const btn of modeButtons) {
    btn.addEventListener("click", () => startBotMode(btn.dataset.mode));
  }
  btnPlayAgain.addEventListener("click", () => startBotMode(state.selectedModeKey));
  btnBackToMenu.addEventListener("click", returnToMenu);
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("mousemove", handleMouseMove);
  window.addEventListener("mouseleave", handleMouseLeave);
  window.addEventListener("blur", clearInputs);

  resizeCanvas();
  requestAnimationFrame(loop);
})();
