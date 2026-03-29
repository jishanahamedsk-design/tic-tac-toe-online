const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let waitingPlayer = null;

io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    if (waitingPlayer) {
        socket.emit("startGame", "O");
        waitingPlayer.emit("startGame", "X");

        socket.partner = waitingPlayer;
        waitingPlayer.partner = socket;

        waitingPlayer = null;
    } else {
        waitingPlayer = socket;
    }

    socket.on("move", (index) => {
        if (socket.partner) {
            socket.partner.emit("move", index);
        }
    });

    socket.on("disconnect", () => {
        if (socket.partner) {
            socket.partner.emit("playerLeft");
        }
        if (waitingPlayer === socket) {
            waitingPlayer = null;
        }
    });
});

server.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});