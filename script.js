const socket = io();

let mySymbol = "";
let isMyTurn = false;

socket.on("startGame", (symbol) => {
    mySymbol = symbol;
    isMyTurn = (symbol === "X");
    alert("You are " + symbol);
});

socket.on("move", (index) => {
    board[index] = (mySymbol === "X") ? "O" : "X";
    render();
    isMyTurn = true;
});

function makeMove(index) {
    if (!isMyTurn || board[index] !== "") return;

    board[index] = mySymbol;
    socket.emit("move", index);

    render();
    isMyTurn = false;
}
let board = [];
let size = 3;
let gameActive = true;
let currentPlayer = "X";
let mode = "ai";

let scoreX = 0;
let scoreO = 0;

const boardDiv = document.getElementById("board");
const statusText = document.getElementById("status");

// CREATE BOARD
function createBoard() {
    board = Array(size * size).fill("");
    boardDiv.innerHTML = "";
    boardDiv.style.gridTemplateColumns = `repeat(${size}, 80px)`;

    board.forEach((_, i) => {
        let cell = document.createElement("div");
        cell.classList.add("cell");
        cell.dataset.index = i;
        cell.addEventListener("click", handleClick);
        boardDiv.appendChild(cell);
    });
}

// HANDLE CLICK
function handleClick(e) {
    let index = e.target.dataset.index;

    if (board[index] !== "" || !gameActive) return;

    board[index] = currentPlayer;
    e.target.innerText = currentPlayer;

    if (checkWinner(currentPlayer)) return endGame(currentPlayer);
    if (isDraw()) return endGame("Draw");

    if (mode === "ai") {
        statusText.innerText = "AI Thinking...";
        setTimeout(aiMove, 300);
    } else {
        currentPlayer = currentPlayer === "X" ? "O" : "X";
        statusText.innerText = `Player ${currentPlayer}'s Turn`;
    }
}

// AI MOVE
function aiMove() {
    let move = (size === 3) ? unbeatableMove() : smartMove();

    board[move] = "O";
    document.querySelectorAll(".cell")[move].innerText = "O";

    if (checkWinner("O")) return endGame("O");
    if (isDraw()) return endGame("Draw");

    statusText.innerText = "Your Turn (X)";
}

// UNBEATABLE AI
function unbeatableMove() {
    let bestScore = -Infinity;
    let move;

    for (let i = 0; i < board.length; i++) {
        if (board[i] === "") {
            board[i] = "O";
            let score = minimax(board, 0, false);
            board[i] = "";
            if (score > bestScore) {
                bestScore = score;
                move = i;
            }
        }
    }
    return move;
}

// SMART AI
function smartMove() {
    for (let i = 0; i < board.length; i++) {
        if (board[i] === "") {
            board[i] = "O";
            if (checkWinner("O")) { board[i] = ""; return i; }
            board[i] = "";
        }
    }

    for (let i = 0; i < board.length; i++) {
        if (board[i] === "") {
            board[i] = "X";
            if (checkWinner("X")) { board[i] = ""; return i; }
            board[i] = "";
        }
    }

    let center = Math.floor(board.length / 2);
    if (board[center] === "") return center;

    let empty = board.map((v, i) => v === "" ? i : null).filter(v => v !== null);
    return empty[Math.floor(Math.random() * empty.length)];
}

// MINIMAX
function minimax(board, depth, isMax) {
    if (checkWinner("O")) return 10 - depth;
    if (checkWinner("X")) return depth - 10;
    if (isDraw()) return 0;

    if (isMax) {
        let best = -Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === "") {
                board[i] = "O";
                best = Math.max(best, minimax(board, depth + 1, false));
                board[i] = "";
            }
        }
        return best;
    } else {
        let best = Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === "") {
                board[i] = "X";
                best = Math.min(best, minimax(board, depth + 1, true));
                board[i] = "";
            }
        }
        return best;
    }
}

// WIN CHECK
function checkWinner(player) {
    let patterns = [];

    for (let r = 0; r < size; r++) {
        let row = [];
        for (let c = 0; c < size; c++) row.push(r * size + c);
        patterns.push(row);
    }

    for (let c = 0; c < size; c++) {
        let col = [];
        for (let r = 0; r < size; r++) col.push(r * size + c);
        patterns.push(col);
    }

    let d1 = [], d2 = [];
    for (let i = 0; i < size; i++) {
        d1.push(i * (size + 1));
        d2.push((i + 1) * (size - 1));
    }

    patterns.push(d1, d2);

    return patterns.some(p => p.every(i => board[i] === player));
}

// DRAW
function isDraw() {
    return board.every(c => c !== "");
}

// END GAME
function endGame(result) {
    gameActive = false;

    if (result === "X") scoreX++;
    else if (result === "O") scoreO++;

    document.getElementById("scoreX").innerText = scoreX;
    document.getElementById("scoreO").innerText = scoreO;

    if (result === "Draw") {
        statusText.innerText = "Draw!";
    } else {
        statusText.innerText = (mode === "ai")
            ? `${result} Wins!`
            : `Player ${result} Wins!`;
    }
}

// RESET
function resetGame() {
    mode = document.getElementById("mode").value;
    gameActive = true;
    currentPlayer = "X";

    statusText.innerText = (mode === "ai")
        ? "Your Turn (X)"
        : "Player X's Turn";

    createBoard();
}

// CHANGE SIZE
function changeBoardSize() {
    size = parseInt(document.getElementById("boardSize").value);
    resetGame();
}

// LEADERBOARD
function saveScore() {
    let name = document.getElementById("playerName").value;
    if (!name) return alert("Enter name!");

    let leaderboard = JSON.parse(localStorage.getItem("leaderboard")) || [];
    leaderboard.push({ name, score: scoreX });

    leaderboard.sort((a, b) => b.score - a.score);

    localStorage.setItem("leaderboard", JSON.stringify(leaderboard));
    loadLeaderboard();
}

function loadLeaderboard() {
    let leaderboard = JSON.parse(localStorage.getItem("leaderboard")) || [];
    let list = document.getElementById("leaderboard");
    list.innerHTML = "";

    leaderboard.slice(0, 5).forEach(p => {
        let li = document.createElement("li");
        li.innerText = `${p.name} - ${p.score}`;
        list.appendChild(li);
    });
}

// INIT
createBoard();
loadLeaderboard();
// START GAME
resetGame();