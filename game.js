const main = document.querySelector("main");
const folder = "./assets/animals/";
const animals = await (await fetch(folder + "manifest.json")).json();
const names = ["Корова", "Лошадь", "Овечка", "Собака", "Кошка", "Кролик"];
animals.forEach((item, i) => (item.name = names[i]));
const shapes = ["Круг", "Квадрат", "Треугольник", "Овал", "Прямоугольник"].map(
  (name, i) => ({ name, id: "shape" + i }),
);
const colors = ["Красный", "Синий", "Жёлтый", "Зелёный"].map((name, i) => ({
  name,
  id: "ball" + i,
}));
const titles = ["Животные", "Формы", "Цвета"];
const sets = [
  [animals.slice(0, 3), animals.slice(3)],
  [shapes.slice(0, 3), shapes.slice(3)],
  [colors],
];
const icon = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const arrow = icon("M4 12h16m-7-7 7 7-7 7");
const repeat = icon("M4 10a8 8 0 1 1 2 8M4 4v6h6");
const house = icon("M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9");
const sprig = icon("M3 12h13M8 4l8 3M8 20l8-3");
let game,
  level,
  simple,
  selected,
  drag,
  previous = "";

function art(item, hole = false) {
  if (item.piece)
    return hole
      ? `<i class="wood recess" style="--mask:url('${folder + item.mask}')"></i>`
      : `<img draggable="false" alt="" src="${folder + item.piece}">`;
  if (colors.includes(item))
    return `<i class="${item.id} ${hole ? "bowl" : "ball"}"></i>`;
  return `<i class="shape ${item.id} ${hole ? "wood recess" : ""}"></i>`;
}

function menu() {
  drag = selected = null;
  main.innerHTML = `<h1>${sprig}Маленький мир${sprig}</h1>
    <p>Выбери игру</p><nav>${[[animals[0]], shapes.slice(0, 3), colors]
      .map(
        (items, i) =>
          `<button class="card wood"><span class="picture">${items.map((x) => art(x)).join("")}</span>
      <strong>${titles[i]} ${arrow}</strong></button>`,
      )
      .join("")}</nav>`;
  main.querySelectorAll("button").forEach(
    (button, i) =>
      (button.onclick = () => {
        game = i;
        simple = false;
        start(0);
      }),
  );
}

function shuffle(items) {
  const order = [...items];
  do {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  } while (order.length > 1 && order.map((x) => x.id).join() === previous);
  previous = order.map((x) => x.id).join();
  return order;
}

function start(index) {
  level = index;
  drag = selected = null;
  const items = simple ? [animals[level]] : sets[game][level];
  const count = simple ? animals.length : sets[game].length;
  const tile = (
    item,
    hole,
  ) => `<button class="tile ${hole ? "slot" : "piece"}" data-id="${item.id}"
    aria-label="${hole ? "Место — " : ""}${item.name}" style="aspect-ratio:${item.width || 1}/${item.height || 1}">${art(item, hole)}</button>`;
  main.innerHTML = `<header><button aria-label="Домой">${house}</button><h2>${titles[game]}</h2>
    <button aria-label="Повторить">${repeat}</button></header>
    ${game === 0 ? `<div class="mode"><button aria-pressed="${!simple}">Три фигурки</button><button aria-pressed="${simple}">Одна фигурка</button></div>` : ""}
    <section style="--n:${items.length}">
      <div class="board wood">${items.map((x) => tile(x, true)).join("")}</div>
      <div class="tray">${shuffle(items)
        .map((x) => tile(x, false))
        .join("")}</div>
    </section>
    <footer hidden><button>${repeat} Повторить</button>
    ${count > 1 ? `<button class="next">${simple ? "Дальше" : "Следующий набор"} ${arrow}</button>` : ""}</footer>`;
  const [home, replay] = main.querySelectorAll("header button");
  home.onclick = menu;
  replay.onclick = main.querySelector("footer button").onclick = () =>
    start(level);
  if (count > 1)
    main.querySelector(".next").onclick = () => start((level + 1) % count);
  main.querySelectorAll(".mode button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        simple = Boolean(i);
        start(0);
      }),
  );
  for (const slot of main.querySelectorAll(".slot"))
    slot.onclick = () => {
      if (selected && !drag) attempt(selected, slot);
    };
  for (const piece of main.querySelectorAll(".piece")) {
    piece.onpointerdown = (e) => {
      if (drag || e.button !== 0 || !e.isPrimary) return;
      piece.setPointerCapture(e.pointerId);
      piece.getAnimations().forEach((a) => a.finish());
      drag = { piece, id: e.pointerId, x: e.clientX, y: e.clientY };
      piece.classList.add("moving");
    };
    piece.onpointermove = (e) => {
      if (e.pointerId !== drag?.id) return;
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y;
      if (Math.hypot(x, y) > 6) drag.moved = true;
      if (drag.moved) piece.style.translate = x + "px " + y + "px";
    };
    piece.onpointerup = (e) => {
      if (e.pointerId !== drag?.id) return;
      const moved = drag.moved;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag = null;
      if (!moved) {
        piece.classList.remove("moving");
        return select(piece);
      }
      piece.style.translate = dx + "px " + dy + "px";
      const slot = main.querySelector(
        '.slot[data-id="' + piece.dataset.id + '"]',
      );
      const a = piece.getBoundingClientRect(),
        b = slot.getBoundingClientRect();
      piece.classList.remove("moving");
      attempt(
        piece,
        Math.abs(a.x - b.x) <= b.width * 0.2 &&
          Math.abs(a.y - b.y) <= b.height * 0.2
          ? slot
          : null,
      );
    };
    piece.onpointercancel = piece.onlostpointercapture = (e) => {
      if (e.pointerId === drag?.id) cancel();
    };
    piece.onclick = (e) => {
      if (!e.detail && !e.pointerType) select(piece);
    };
  }
}

function select(piece) {
  selected?.classList.remove("selected");
  selected = piece === selected ? null : piece;
  selected?.classList.add("selected");
}

function cancel() {
  if (!drag) return;
  drag.piece.classList.remove("moving");
  drag.piece.style.translate = "";
  drag = null;
}

function attempt(piece, slot) {
  select(null);
  if (
    !slot ||
    slot.disabled ||
    piece.disabled ||
    piece.dataset.id !== slot.dataset.id
  ) {
    piece.style.translate = "";
    return;
  }
  piece.disabled = slot.disabled = true;
  const from = piece.getBoundingClientRect(),
    to = slot.getBoundingClientRect();
  piece.style.visibility = "hidden";
  const placed = piece.firstElementChild;
  slot.append(placed);
  placed.animate(
    [
      { translate: from.x - to.x + "px " + (from.y - to.y) + "px" },
      { translate: "0px 0px" },
    ],
    { duration: 180, easing: "ease-out" },
  );
  if (!main.querySelector(".piece:enabled"))
    main.querySelector("footer").hidden = false;
}
window.addEventListener("resize", cancel);
menu();

// A browser can suppress the compatibility click after switching from mouse to touch.
main.addEventListener(
  "touchend",
  (event) => {
    const button = event.target.closest("button");
    if (!button || !event.cancelable) return;
    event.preventDefault();
    const touch = event.changedTouches[0];
    if (
      !button.classList.contains("piece") &&
      button.contains(document.elementFromPoint(touch.clientX, touch.clientY))
    )
      button.click();
  },
  { passive: false },
);
