const main = document.querySelector("main");
const folder = "./assets/animals/";
const animals = await (await fetch(folder + "manifest.json")).json();
const names = ["Корова", "Лошадь", "Овечка", "Собака", "Кошка", "Кролик"];
animals.forEach((item, i) => (item.name = names[i]));
const kit = "./assets/sorters/";
const { shapeLevels, colorLevels } = await (
  await fetch(kit + "manifest.json")
).json();
const labels = {
  circle: "Круг",
  square: "Квадрат",
  triangle: "Треугольник",
  oval: "Овал",
  rectangle: "Прямоугольник",
  star: "Звезда",
  red: "Красный",
  yellow: "Жёлтый",
  blue: "Синий",
  green: "Зелёный",
  orange: "Оранжевый",
  purple: "Фиолетовый",
};
function levels(groups, ball) {
  return groups.map((group) =>
    group.map((id) => ({ id, name: labels[id], ball })),
  );
}
const titles = ["Животные", "Формы", "Цвета"];
const sets = [
  [animals.slice(0, 3), animals.slice(3)],
  levels(shapeLevels, false),
  levels(colorLevels, true),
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
  const file = item.ball
    ? (hole ? "bowl-" : "ball-") + item.id
    : item.id + (hole ? "-slot" : "");
  return `<img draggable="false" alt="" src="${kit + file}.png">`;
}

function menu() {
  drag = selected = null;
  main.innerHTML = `<h1>${sprig}Маленький мир${sprig}</h1>
    <p>Выбери игру</p><nav>${[[animals[0]], sets[1][0], sets[2][1]]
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

function shuffle(items, last = previous) {
  const order = [...items];
  do {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  } while (order.length > 1 && order.map((x) => x.id).join() === last);

  return order;
}

function start(index) {
  level = index;
  drag = selected = null;
  const items = simple ? [animals[level]] : sets[game][level];
  const count = simple ? animals.length : sets[game].length;
  const slots = game ? shuffle(items, "") : items;
  const pieces = shuffle(game === 2 ? [...items, ...items] : items);
  previous = pieces.map((x) => x.id).join();
  const modes = game
    ? sets[game].map((_, i) => `Уровень ${i + 1}`)
    : ["Три фигурки", "Одна фигурка"];
  const active = game ? level : Number(simple);
  const tile = (
    item,
    hole,
  ) => `<button class="tile ${hole ? "slot" : "piece"}" data-id="${item.id}"
    aria-label="${hole ? "Место — " : ""}${item.name}" style="aspect-ratio:${item.width || 1}/${item.height || 1}">${art(item, hole)}</button>`;
  main.innerHTML = `<header><button aria-label="Домой">${house}</button><h2>${titles[game]}</h2>
    <button aria-label="Повторить">${repeat}</button></header>
    <div class="mode">${modes.map((name, i) => `<button aria-pressed="${active === i}">${name}</button>`).join("")}</div>
    <section class="${["animals", "shapes", "colors"][game]}" style="--n:${items.length}" data-count="${items.length}">
      <div class="board wood">${slots.map((x) => tile(x, true)).join("")}</div>
      <div class="tray">${pieces.map((x) => tile(x, false)).join("")}</div>
    </section>
    <footer hidden><button>${repeat} Повторить</button>
    ${count > 1 ? `<button class="next">${simple || game ? "Дальше" : "Следующий набор"} ${arrow}</button>` : ""}</footer>`;
  const [home, replay] = main.querySelectorAll("header button");
  home.onclick = menu;
  replay.onclick = main.querySelector("footer button").onclick = () =>
    start(level);
  if (count > 1)
    main.querySelector(".next").onclick = () => start((level + 1) % count);
  main.querySelectorAll(".mode button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (game) return start(i);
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
      const x = a.x + a.width / 2 - b.x - b.width / 2;
      const y = a.y + a.height / 2 - b.y - b.height / 2;
      const fits = game
        ? Math.hypot(x, y) <= b.width * 0.25
        : Math.abs(x) <= b.width * 0.2 && Math.abs(y) <= b.height * 0.2;
      attempt(piece, fits ? slot : null);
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
  piece.disabled = true;
  const placed = piece.firstElementChild;
  const from = placed.getBoundingClientRect();
  piece.style.visibility = "hidden";
  placed.classList.add("placed");
  slot.append(placed);
  slot.disabled =
    slot.querySelectorAll(".placed").length === (game === 2 ? 2 : 1);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const to = placed.getBoundingClientRect();
    placed.animate(
      [
        {
          transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.width / to.width})`,
        },
        { transform: "none" },
      ],
      { duration: 180, easing: "ease-out" },
    );
  }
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
