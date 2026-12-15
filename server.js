const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const questions = require("./questions.json");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname, "public")));

const rooms = new Map();
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode() {
  let code = "";
  for (let i = 0; i < 5; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}
function publicRoom(room) {
  return { code: room.code, host: room.hostName, players: [...room.players.values()].map(p => ({name:p.name, score:p.score})), started: room.started };
}
function sendRoom(room) { io.to(room.code).emit("room-update", publicRoom(room)); }
function cleanName(value) { return String(value || "Player").trim().slice(0, 18) || "Player"; }

io.on("connection", socket => {
  socket.on("create-room", ({name}, cb) => {
    let code = makeCode();
    while (rooms.has(code)) code = makeCode();
    const room = {code, host:socket.id, hostName:cleanName(name), players:new Map(), started:false, current:null, questionIndex:0, timer:null, answers:new Map()};
    room.players.set(socket.id, {name:cleanName(name), score:0});
    rooms.set(code, room);
    socket.join(code);
    cb({ok:true, code});
    sendRoom(room);
  });

  socket.on("join-room", ({code, name}, cb) => {
    code = String(code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return cb({ok:false, message:"Room not found. Check the code and try again."});
    if (room.started) return cb({ok:false, message:"This game has already started."});
    room.players.set(socket.id, {name:cleanName(name), score:0});
    socket.join(code);
    cb({ok:true, code});
    sendRoom(room);
  });

  socket.on("start-game", ({code, count}) => {
    const room = rooms.get(code);
    if (!room || room.host !== socket.id || room.started || room.players.size < 1) return;
    const pool = [...questions].sort(() => Math.random() - 0.5);
    room.deck = pool.slice(0, Math.min(Math.max(Number(count)||10, 5), 20));
    room.started = true;
    room.questionIndex = 0;
    sendQuestion(room);
  });

  socket.on("submit-answer", ({code, answer}) => {
    const room = rooms.get(code);
    if (!room || !room.current || room.answers.has(socket.id) || !room.players.has(socket.id)) return;
    const correct = answer === room.current.answer;
    room.answers.set(socket.id, correct);
    if (correct) room.players.get(socket.id).score += 100;
    io.to(socket.id).emit("answer-result", {correct, answer:room.current.answer});
    const total = room.players.size;
    io.to(code).emit("answer-progress", {answered:room.answers.size, total});
    if (room.answers.size >= total) finishQuestion(room);
  });

  socket.on("disconnect", () => {
    for (const [code, room] of rooms) {
      if (room.players.has(socket.id)) {
        room.players.delete(socket.id);
        if (room.host === socket.id) {
          const next = room.players.keys().next().value;
          room.host = next || null;
          room.hostName = next ? room.players.get(next).name : "";
          io.to(code).emit("host-changed", {host:room.hostName});
        }
        if (room.players.size === 0) {
          clearTimeout(room.timer);
          rooms.delete(code);
        } else {
          sendRoom(room);
          if (room.current && room.answers.size >= room.players.size) finishQuestion(room);
        }
      }
    }
  });
});

function sendQuestion(room) {
  if (!room || room.players.size === 0) return;
  if (room.questionIndex >= room.deck.length) {
    room.started = false;
    room.current = null;
    io.to(room.code).emit("game-over", {leaderboard:[...room.players.values()].sort((a,b)=>b.score-a.score)});
    sendRoom(room);
    return;
  }
  const q = room.deck[room.questionIndex];
  room.current = q;
  room.answers.clear();
  io.to(room.code).emit("new-question", {
    number:room.questionIndex+1, total:room.deck.length,
    category:q.category, difficulty:q.difficulty, question:q.question,
    options:[q.answer, ...q.options].sort(() => Math.random() - 0.5),
    seconds:20
  });
  clearTimeout(room.timer);
  room.timer = setTimeout(() => finishQuestion(room), 20000);
}
function finishQuestion(room) {
  if (!room || !room.current) return;
  clearTimeout(room.timer);
  const correctAnswer = room.current.answer;
  io.to(room.code).emit("question-ended", {answer:correctAnswer, leaderboard:[...room.players.values()].sort((a,b)=>b.score-a.score)});
  room.questionIndex++;
  room.current = null;
  setTimeout(() => sendQuestion(room), 3500);
}

server.listen(PORT, () => console.log(`Quiz server listening on ${PORT}`));
