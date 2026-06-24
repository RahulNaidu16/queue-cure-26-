const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

// ── Queue state (single source of truth) ──
let state = {
  queue: [],
  currentToken: null,
  currentName: "",
  tokenCounter: 0,
  done: 0,
  avgMinutes: 10,
};

function broadcast() {
  io.emit("queue:state", state);
}

io.on("connection", (socket) => {
  // Send current state immediately to the new client
  socket.emit("queue:state", state);

  // Receptionist adds a patient
  socket.on("patient:added", ({ name, reason }) => {
    if (!name || typeof name !== "string") return;
    state.tokenCounter += 1;
    state.queue.push({
      token: state.tokenCounter,
      name: name.trim().slice(0, 80),
      reason: reason || "General",
    });
    broadcast();
  });

  // Receptionist calls next token
  socket.on("next:called", () => {
    if (state.queue.length === 0) {
      socket.emit("error:empty-queue");
      return;
    }
    if (state.currentToken !== null) state.done += 1;
    const next = state.queue.shift();
    state.currentToken = next.token;
    state.currentName = next.name;
    broadcast();
  });

  // Receptionist removes a specific patient
  socket.on("patient:removed", ({ token }) => {
    state.queue = state.queue.filter((p) => p.token !== token);
    broadcast();
  });

  // Receptionist updates avg consultation time
  socket.on("avgtime:updated", ({ minutes }) => {
    state.avgMinutes = Math.max(1, parseInt(minutes) || 10);
    broadcast();
  });

  // Receptionist resets the queue
  socket.on("queue:reset", () => {
    state = {
      queue: [],
      currentToken: null,
      currentName: "",
      tokenCounter: 0,
      done: 0,
      avgMinutes: state.avgMinutes,
    };
    broadcast();
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Queue Cure running on http://localhost:${PORT}`);
});