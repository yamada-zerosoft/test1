const TILE_TYPES = [
  ...Array.from({ length: 9 }, (_, i) => ({ suit: "m", value: i + 1 })),
  ...Array.from({ length: 9 }, (_, i) => ({ suit: "p", value: i + 1 })),
  ...Array.from({ length: 9 }, (_, i) => ({ suit: "s", value: i + 1 })),
  ...Array.from({ length: 7 }, (_, i) => ({ suit: "z", value: i + 1 })),
];

const KANJI_NUM = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
const HONORS = { 1: "東", 2: "南", 3: "西", 4: "北", 5: "白", 6: "發", 7: "中" };
const SUIT_TEXT = { m: "萬", p: "筒", s: "索" };

const state = {
  wall: [],
  hand: [],
  discards: [],
  turn: 0,
  phase: "idle", // idle, needDraw, needDiscard, ended
};

const wallCountEl = document.getElementById("wall-count");
const turnCountEl = document.getElementById("turn-count");
const messageEl = document.getElementById("message");
const handEl = document.getElementById("hand");
const discardsEl = document.getElementById("discards");

const startBtn = document.getElementById("start-btn");
const drawBtn = document.getElementById("draw-btn");
const autoDiscardBtn = document.getElementById("auto-discard-btn");

startBtn.addEventListener("click", startGame);
drawBtn.addEventListener("click", drawTile);
autoDiscardBtn.addEventListener("click", autoDiscard);

function startGame() {
  state.wall = buildWall();
  shuffle(state.wall);
  state.hand = [];
  state.discards = [];
  state.turn = 1;
  state.phase = "needDraw";

  for (let i = 0; i < 13; i += 1) {
    state.hand.push(state.wall.pop());
  }

  sortHand();
  setMessage("配牌完了。まずは「ツモる」を押してください。");
  render();
}

function buildWall() {
  const wall = [];
  for (const type of TILE_TYPES) {
    for (let i = 0; i < 4; i += 1) {
      wall.push({ ...type, id: `${type.suit}${type.value}-${i}-${Math.random()}` });
    }
  }
  return wall;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function sortHand() {
  const suitOrder = { m: 0, p: 1, s: 2, z: 3 };
  state.hand.sort((a, b) => suitOrder[a.suit] - suitOrder[b.suit] || a.value - b.value);
}

function drawTile() {
  if (state.phase !== "needDraw") return;
  if (state.wall.length === 0) {
    state.phase = "ended";
    setMessage("山が尽きました。流局です。もう一度開始してください。");
    render();
    return;
  }

  state.hand.push(state.wall.pop());
  sortHand();
  state.phase = "needDiscard";

  if (isWinningHand(state.hand)) {
    state.phase = "ended";
    setMessage("🎉 ツモ和了！おめでとう！");
  } else {
    setMessage("打牌してください（手牌をクリック）。");
  }

  render();
}

function discardAt(index) {
  if (state.phase !== "needDiscard") return;
  const [tile] = state.hand.splice(index, 1);
  state.discards.push(tile);

  state.turn += 1;
  state.phase = "needDraw";

  if (state.wall.length === 0) {
    state.phase = "ended";
    setMessage("山が尽きました。流局です。もう一度開始してください。");
  } else {
    setMessage("ツモってください。");
  }

  render();
}

function autoDiscard() {
  if (state.phase !== "needDiscard") return;
  const idx = Math.floor(Math.random() * state.hand.length);
  discardAt(idx);
}

function tileLabel(tile) {
  if (tile.suit === "z") return HONORS[tile.value];
  return `${KANJI_NUM[tile.value]}${SUIT_TEXT[tile.suit]}`;
}

function tileIndex(tile) {
  const suitBase = { m: 0, p: 9, s: 18, z: 27 };
  return suitBase[tile.suit] + tile.value - 1;
}

function isWinningHand(hand) {
  if (hand.length !== 14) return false;

  const counts = Array(34).fill(0);
  hand.forEach((tile) => {
    counts[tileIndex(tile)] += 1;
  });

  for (let i = 0; i < 34; i += 1) {
    if (counts[i] >= 2) {
      counts[i] -= 2;
      if (canFormMelds(counts)) {
        counts[i] += 2;
        return true;
      }
      counts[i] += 2;
    }
  }
  return false;
}

function canFormMelds(counts) {
  const first = counts.findIndex((v) => v > 0);
  if (first === -1) return true;

  if (counts[first] >= 3) {
    counts[first] -= 3;
    if (canFormMelds(counts)) {
      counts[first] += 3;
      return true;
    }
    counts[first] += 3;
  }

  const suit = Math.floor(first / 9);
  const number = first % 9;
  const isNumberTile = suit < 3;
  if (isNumberTile && number <= 6 && counts[first + 1] > 0 && counts[first + 2] > 0) {
    counts[first] -= 1;
    counts[first + 1] -= 1;
    counts[first + 2] -= 1;
    if (canFormMelds(counts)) {
      counts[first] += 1;
      counts[first + 1] += 1;
      counts[first + 2] += 1;
      return true;
    }
    counts[first] += 1;
    counts[first + 1] += 1;
    counts[first + 2] += 1;
  }

  return false;
}

function setMessage(text) {
  messageEl.textContent = text;
}

function render() {
  wallCountEl.textContent = String(state.wall.length);
  turnCountEl.textContent = String(state.turn);

  drawBtn.disabled = state.phase !== "needDraw";
  autoDiscardBtn.disabled = state.phase !== "needDiscard";

  handEl.innerHTML = "";
  state.hand.forEach((tile, index) => {
    const tileEl = document.createElement("button");
    tileEl.className = "tile";
    tileEl.textContent = tileLabel(tile);
    tileEl.disabled = state.phase !== "needDiscard";
    tileEl.addEventListener("click", () => discardAt(index));
    handEl.appendChild(tileEl);
  });

  discardsEl.innerHTML = "";
  state.discards.forEach((tile) => {
    const tileEl = document.createElement("div");
    tileEl.className = "tile";
    tileEl.textContent = tileLabel(tile);
    discardsEl.appendChild(tileEl);
  });
}

render();
