const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const STATIC_FILES = {
  "/": "index.html",
  "/index.html": "index.html",
  "/style.css": "style.css",
  "/game.js": "game.js",
};
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
};

const server = http.createServer((req, res) => {
  const file = STATIC_FILES[req.url.split("?")[0]];
  if (!file) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }
  const filePath = path.join(__dirname, file);
  const ext = path.extname(file);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500);
      res.end("Server Error");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map();
let nextClientId = 1;

function send(ws, type, payload = {}) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify({ type, ...payload }));
  }
}

function broadcastRoom(room, type, payload = {}, excludeId = null) {
  for (const p of room.players) {
    if (p.id !== excludeId) {
      send(p.ws, type, payload);
    }
  }
}

function serializeRoomSummary(room) {
  return {
    id: room.id,
    name: room.name,
    hasPassword: room.password.length > 0,
    maxPlayers: room.maxPlayers,
    matchTime: room.matchTime,
    isMatchmaking: room.isMatchmaking,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.username,
      color: p.color,
      role: p.id === room.hostId ? "Host" : "Player",
    })),
  };
}

function leaveCurrentRoom(client) {
  if (!client.roomId) return;
  const room = rooms.get(client.roomId);
  client.roomId = null;
  if (!room) return;

  room.players = room.players.filter((p) => p.id !== client.id);
  if (room.players.length === 0) {
    if (room.countdownTimer) clearInterval(room.countdownTimer);
    if (room.matchInterval) clearInterval(room.matchInterval);
    rooms.delete(room.id);
    return;
  }

  if (room.hostId === client.id) {
    room.hostId = room.players[0].id;
  }
  broadcastRoom(room, "lobby_update", { room: serializeRoomSummary(room) });
}

function startRoomCountdown(room) {
  if (room.countdownTimer || room.inMatch) return;
  room.countdown = 5;
  broadcastRoom(room, "lobby_countdown", { seconds: room.countdown });

  room.countdownTimer = setInterval(() => {
    room.countdown -= 1;
    if (room.countdown > 0) {
      broadcastRoom(room, "lobby_countdown", { seconds: room.countdown });
      return;
    }

    clearInterval(room.countdownTimer);
    room.countdownTimer = null;
    room.inMatch = true;

    const killer = room.players[0];
    const hiderCount = Math.max(1, room.players.length - 1);
    const duration = room.matchTime === "auto" ? 60 + hiderCount * 20 : Number(room.matchTime);
    const seed = Math.floor(Math.random() * 1e9);

    for (const p of room.players) {
      p.health = 100;
      p.angle = -Math.PI / 2;
      p.hitCooldownUntil = 0;
      if (p.id === killer.id) {
        p.x = 0;
        p.y = 0;
      } else {
        let hx = 0;
        let hy = 0;
        do {
          hx = (Math.random() * 2 - 1) * 1020;
          hy = (Math.random() * 2 - 1) * 1020;
        } while (Math.hypot(hx, hy) < 480);
        p.x = Math.round(hx);
        p.y = Math.round(hy);
      }
    }

    broadcastRoom(room, "match_begin", {
      killerId: killer.id,
      seed,
      duration,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.username,
        color: p.color,
        isKiller: p.id === killer.id,
        x: p.x,
        y: p.y,
      })),
    });

    room.timeLeft = duration;
    room.radarLeft = 18;
    room.matchInterval = setInterval(() => {
      if (!room.inMatch) return;
      room.timeLeft -= 1;
      room.radarLeft -= 1;

      if (room.radarLeft <= 0) {
        room.radarLeft = 18;
        const hiders = room.players
          .filter((p) => p.id !== killer.id && p.health > 0)
          .map((p) => ({ id: p.id, x: p.x, y: p.y }));
        broadcastRoom(room, "radar_ping", { hiders });
      }

      const aliveHiders = room.players.filter((p) => p.id !== killer.id && p.health > 0).length;
      if (aliveHiders === 0) {
        endRoomMatch(room, "seeker");
      } else if (room.timeLeft <= 0) {
        endRoomMatch(room, "hiders");
      }
    }, 1000);
  }, 1000);
}

function endRoomMatch(room, winner) {
  room.inMatch = false;
  if (room.matchInterval) {
    clearInterval(room.matchInterval);
    room.matchInterval = null;
  }
  broadcastRoom(room, "match_end", { winner, timeLeft: Math.max(0, room.timeLeft) });
}

wss.on("connection", (ws) => {
  const client = {
    id: `p_${nextClientId++}`,
    ws,
    username: `Guest${Math.floor(100 + Math.random() * 900)}`,
    color: "#3b82f6",
    roomId: null,
    x: 0,
    y: 0,
    angle: -Math.PI / 2,
    health: 100,
    hitCooldownUntil: 0,
  };

  send(ws, "welcome", { id: client.id });

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === "set_profile") {
      if (msg.username) client.username = String(msg.username).slice(0, 20);
      if (msg.color && String(msg.color).toLowerCase() !== "#ef4444") {
        client.color = String(msg.color);
      }
      return;
    }

    if (msg.type === "list_rooms") {
      const list = Array.from(rooms.values())
        .filter((r) => !r.inMatch)
        .map(serializeRoomSummary);
      send(ws, "room_list", { rooms: list });
      return;
    }

    if (msg.type === "create_room") {
      leaveCurrentRoom(client);
      const room = {
        id: `room_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: String(msg.name || "Shadow Maze").slice(0, 28),
        password: String(msg.password || ""),
        maxPlayers: Math.max(2, Math.min(8, Number(msg.maxPlayers) || 5)),
        matchTime: msg.matchTime || "auto",
        isMatchmaking: false,
        hostId: client.id,
        players: [client],
        inMatch: false,
        countdown: null,
        countdownTimer: null,
        matchInterval: null,
      };
      rooms.set(room.id, room);
      client.roomId = room.id;
      send(ws, "joined_lobby", { room: serializeRoomSummary(room) });
      return;
    }

    if (msg.type === "join_room") {
      const room = rooms.get(msg.roomId);
      if (!room || room.inMatch || room.players.length >= room.maxPlayers) {
        send(ws, "join_error", { message: "Room unavailable or full." });
        return;
      }
      if (room.password && room.password !== msg.password) {
        send(ws, "join_error", { message: "Incorrect password." });
        return;
      }
      leaveCurrentRoom(client);
      room.players.push(client);
      client.roomId = room.id;
      const summary = serializeRoomSummary(room);
      send(ws, "joined_lobby", { room: summary });
      broadcastRoom(room, "lobby_update", { room: summary }, client.id);

      if (room.players.length >= 5) {
        startRoomCountdown(room);
      }
      return;
    }

    if (msg.type === "matchmaking") {
      leaveCurrentRoom(client);
      let room = Array.from(rooms.values()).find(
        (r) => !r.inMatch && r.isMatchmaking && !r.password && r.players.length < 8
      );
      if (!room) {
        room = {
          id: `mm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: "Public Matchmaking",
          password: "",
          maxPlayers: 8,
          matchTime: "auto",
          isMatchmaking: true,
          hostId: client.id,
          players: [client],
          inMatch: false,
          countdown: null,
          countdownTimer: null,
          matchInterval: null,
        };
        rooms.set(room.id, room);
      } else {
        room.players.push(client);
      }
      client.roomId = room.id;
      const summary = serializeRoomSummary(room);
      send(ws, "joined_lobby", { room: summary });
      broadcastRoom(room, "lobby_update", { room: summary }, client.id);

      if (room.players.length >= 5) {
        startRoomCountdown(room);
      }
      return;
    }

    if (msg.type === "leave_room") {
      leaveCurrentRoom(client);
      return;
    }

    if (msg.type === "start_match" && client.roomId) {
      const room = rooms.get(client.roomId);
      if (room && room.hostId === client.id && !room.inMatch) {
        startRoomCountdown(room);
      }
      return;
    }

    if (msg.type === "player_state" && client.roomId) {
      const room = rooms.get(client.roomId);
      if (!room || !room.inMatch) return;
      client.x = Number(msg.x) || 0;
      client.y = Number(msg.y) || 0;
      client.angle = Number(msg.angle) || 0;
      broadcastRoom(
        room,
        "remote_state",
        { id: client.id, x: client.x, y: client.y, angle: client.angle },
        client.id
      );
      return;
    }

    if (msg.type === "hit_player" && client.roomId) {
      const room = rooms.get(client.roomId);
      if (!room || !room.inMatch) return;
      const target = room.players.find((p) => p.id === msg.targetId);
      const now = Date.now();
      if (!target || target.health <= 0 || now < target.hitCooldownUntil) return;
      target.hitCooldownUntil = now + 550;
      target.health = Math.max(0, target.health - 25);
      broadcastRoom(room, "player_hit", { targetId: target.id, health: target.health });
    }
  });

  ws.on("close", () => {
    leaveCurrentRoom(client);
  });
});

server.listen(PORT, () => {
  console.log(`Locationary server running on http://localhost:${PORT}`);
});
