"use strict";

const study = window.STUDY;
const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat("ru-RU");
const decimal = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const signed = new Intl.NumberFormat("ru-RU", { signDisplay: "exceptZero" });
const text = (id, value) => { byId(id).textContent = value; };
const state = { stage: "2030", minutes: 15, zoom: 1, x: 0, y: 0 };
const colors = { road: "#c4c7cf", water: "#c4d0e0", base: "#448461", gain: "#b45512", beyond: "#a2a8b0" };
const mapStages = {
  base: ["Действующий центр", "Исходная зона охвата", "#5a6987"],
  2030: ["Молодёжный центр", "В ДК открываются студия, коворкинг и киноклуб", "#ae4c09"],
  2036: ["Арт-кластер в ДК", "Добавляются пять форматов, зона охвата прежняя", "#3e7457"],
  2041: ["Межрегиональный арт-кластер", "Программа расширяется, зона охвата прежняя", "#73421d"],
};
const canvas = byId("map");
const ctx = canvas.getContext("2d");
const baseline = study.cases.base;
const thresholdIndex = () => (state.minutes / 5) - 1;

function currentCase() {
  if (state.stage === "base") return "base";
  const cinema = byId("cinema").checked;
  const links = byId("links").checked;
  if (cinema && links) return "combined";
  if (cinema) return "cinema";
  return links ? "links" : "core";
}

function setupButtons(id, choices, onSelect) {
  for (const [value, label] of choices) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.value = value;
    button.textContent = label;
    button.addEventListener("click", () => onSelect(value));
    byId(id).append(button);
  }
}

function markSelection(id, value) {
  for (const button of byId(id).children) {
    button.setAttribute("aria-pressed", String(button.dataset.value === String(value)));
  }
}

function dataList(id, rows) {
  const pairs = rows.map(([key, value]) => {
    const row = document.createElement("div");
    const label = document.createElement("dt");
    const result = document.createElement("dd");
    label.textContent = key;
    result.textContent = value;
    row.append(label, result);
    return row;
  });
  byId(id).replaceChildren(...pairs);
}

function renderResults() {
  const key = currentCase();
  const [, stage, title, description] = study.stages.find(([id]) => id === state.stage);
  const active = study.cases[key];
  const row15 = active.coverage[2];
  const before15 = baseline.coverage[2];
  const delta = row15.residents - before15.residents;
  const [mapTitle, mapChange, tone] = mapStages[state.stage];
  markSelection("stages", state.stage);
  markSelection("minutes", state.minutes);
  text("map-stage", mapTitle);
  text("map-change", mapChange);
  byId("stage-strip").style.setProperty("--stage-tone", tone);
  byId("context-legend").hidden = key === "base";
  text("headline", key === "base" ? number.format(row15.residents) : signed.format(delta));
  text("headline-label", key === "base"
    ? "жителей в зоне 15 минут пешком в исходном состоянии"
    : "жителей прибавилось в зоне 15 минут пешком относительно базы");
  text("active-title", title);
  text("active-description", description);
  text("selected-column", key === "base" ? "Текущий" : stage);
  byId("options").disabled = key === "base";
  byId("coverage-table").querySelector("tbody").innerHTML = active.coverage.map((row, index) => {
    const before = baseline.coverage[index];
    const value = entry => `<strong>${number.format(entry.residents)}</strong><small>${number.format(entry.buildings)} зд.</small>`;
    return `<tr><th scope="row">${row.minutes} мин</th><td>${value(before)}</td><td>${value(row)}</td>
      <td class="delta"><strong>${signed.format(row.residents - before.residents)}</strong>
      <small>${signed.format(row.buildings - before.buildings)} зд.</small></td></tr>`;
  }).join("");
  const share = value => value * 100 / study.population;
  byId("comparison").innerHTML = [
    ["База, 15 мин", share(before15.residents), ""],
    [`${stage === "База" ? "Текущий охват" : stage}, 15 мин`, share(row15.residents), "project-bar"],
  ].map(([name, percent, style]) =>
    `<div class="bar-label"><span>${name}</span><strong>${decimal.format(percent)} %</strong></div>
    <span class="track" aria-hidden="true"><i class="${style}" style="width:${percent}%"></i></span>`
  ).join("");
  text("option-note", key === "base"
    ? "Варианты доступны на проектных этапах."
    : "Кинотеатр и общий маршрут проверены условно. Эти переключатели действуют на всех проектных этапах.");
  text("dk-reach", active.dk
    ? `${number.format(active.dk[2].residents)} жителей в 15 минутах от самого ДК`
    : "Площадка откроется в первой пятилетке.");
  dataList("routes", active.routes
    ? Object.entries(active.routes).map(([name, minutes]) =>
      [name, minutes === null ? "Нет пути" : `${decimal.format(minutes)} мин`])
    : [["Проектная площадка в исходном этапе", "Закрыта"]]);
  const uncovered = study.population - row15.residents;
  dataList("blocks", active.topBlocks
    ? active.topBlocks.slice(0, 4).map(([block, before, after]) =>
      [`Квартал № ${block}`, `${signed.format(after - before)} жит.`])
    : [["Прирост относительно базы", "0 жит."]]);
  const outsideBlocks = active.unassigned ? active.unassigned[1] - active.unassigned[0] : 0;
  text("block-note", `За пределами 15 минут — ${number.format(uncovered)} жит.` +
    (outsideBlocks > 0 ? ` Для ${number.format(outsideBlocks)} жителей из прироста квартал не определён.` : ""));
}

function drawMap() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height || !ctx) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  const scale = Math.min(width / 3300, height / 3020) * state.zoom;
  const xy = ([x, y]) => [width / 2 + (x + 85) * scale + state.x, height / 2 - (y + 40) * scale + state.y];

  function trace(line) {
    if (!line.length) return;
    ctx.moveTo(...xy(line[0]));
    for (let i = 1; i < line.length; i += 1) ctx.lineTo(...xy(line[i]));
  }

  ctx.fillStyle = colors.water;
  for (const polygon of study.map.water) {
    ctx.beginPath();
    polygon.forEach(trace);
    ctx.fill("evenodd");
  }
  ctx.beginPath();
  study.map.roads.forEach(trace);
  ctx.lineWidth = state.zoom > 2 ? 1.15 : .8;
  ctx.strokeStyle = colors.road;
  ctx.stroke();

  const key = currentCase();
  const active = study.cases[key];
  const band = thresholdIndex();
  if (key === "links" || key === "combined") {
    ctx.beginPath();
    study.map.links.forEach(trace);
    ctx.strokeStyle = "#486e2c";
    ctx.lineWidth = 2.7;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const layer of ["beyond", "base", "gain"]) {
    ctx.beginPath();
    ctx.fillStyle = colors[layer];
    study.map.buildings.forEach((point, index) => {
      const group = active.bands[index] > band ? "beyond" : baseline.bands[index] <= band ? "base" : "gain";
      if (group !== layer) return;
      const [x, y] = xy(point);
      const radius = layer === "beyond" ? 1.1 : 2.1;
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
    });
    ctx.fill();
  }
  const sites = key === "base" ? ["base"] : ["base", "dk", "cinema", "park"];
  for (const site of sites) {
    const [siteName, point] = study.map.sites[site];
    const [x, y] = xy(point);
    const context = site === "park" || (site === "cinema" && key !== "cinema" && key !== "combined");
    const stageMarker = site === "dk";
    const tone = context ? "#586681" : stageMarker ? mapStages[state.stage][2] : site === "base" ? colors.base : colors.gain;
    const label = stageMarker && state.stage !== "2030" ? "Арт-кластер в ДК" : siteName;
    if (x < 0 || y < 0 || x > width || y > height) continue;
    if (stageMarker) {
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, 2 * Math.PI);
      ctx.strokeStyle = tone;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, context ? 4.5 : 6, 0, 2 * Math.PI);
    ctx.fillStyle = context ? "#fffef8" : tone;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = context ? tone : "#fffef8";
    ctx.stroke();
    ctx.font = "600 12px Segoe UI, sans-serif";
    const labelWidth = ctx.measureText(label).width;
    const left = Math.max(4, Math.min(width - labelWidth - 7, x + 9));
    const top = site === "park" || y < 23 ? y + 18 : y - 11;
    ctx.strokeStyle = "#fffef8";
    ctx.lineWidth = 4;
    ctx.strokeText(label, left, top);
    ctx.fillStyle = "#172923";
    ctx.fillText(label, left, top);
  }
  const barMetres = scale > .36 ? 100 : scale > .14 ? 250 : 500;
  const scaleLabel = byId("map-scale");
  scaleLabel.textContent = `${barMetres} м`;
  scaleLabel.style.borderBottom = "2px solid #38604e";
  scaleLabel.style.minWidth = `${barMetres * scale}px`;
  canvas.setAttribute("aria-label", `Охват за ${state.minutes} мин, этап ${({base:"База",2030:"Первые 5 лет",2036:"6–10 лет",2041:"11–15 лет"})[state.stage]}. ${number.format(active.coverage[band].residents)} жителей. ${mapStages[state.stage][0]}.`);
}

let pendingFrame;
function scheduleMap() {
  if (pendingFrame) return;
  pendingFrame = requestAnimationFrame(() => {
    pendingFrame = undefined;
    drawMap();
  });
}

function update() {
  renderResults();
  scheduleMap();
}

setupButtons("stages", study.stages, stage => {
  state.stage = stage;
  update();
});
setupButtons("minutes", [5, 10, 15].map(value => [value, `${value} мин`]), minutes => {
  state.minutes = minutes;
  markSelection("minutes", minutes);
  scheduleMap();
});
for (const id of ["cinema", "links"]) byId(id).addEventListener("change", update);

function zoom(factor) {
  const next = Math.min(5, Math.max(.75, state.zoom * factor));
  state.x *= next / state.zoom;
  state.y *= next / state.zoom;
  state.zoom = next;
  scheduleMap();
}

byId("zoom-in").addEventListener("click", () => zoom(1.4));
byId("zoom-out").addEventListener("click", () => zoom(1 / 1.4));
byId("reset").addEventListener("click", () => {
  Object.assign(state, { zoom: 1, x: 0, y: 0 });
  scheduleMap();
});
let drag;
canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: state.x, dy: state.y };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
  state.x = drag.dx + event.clientX - drag.x;
  state.y = drag.dy + event.clientY - drag.y;
  scheduleMap();
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(type, () => { drag = undefined; });
}
new ResizeObserver(scheduleMap).observe(canvas);

const economy = study.economy;
dataList("economy", [
  ["Квартал ДК", `№ ${economy.block}`],
  ["Квартал ДК, за 100 м²", `${number.format(economy.local)} ₽`],
  [`Медиана по ${number.format(economy.count)} кварталам, за 100 м²`, `${number.format(economy.median)} ₽`],
  ["Медианное время до кварталов по исходной матрице", economy.transportMinutes === null
    ? "Нет значения" : `${decimal.format(economy.transportMinutes)} мин`],
]);
text("budget", `${number.format(economy.centreBudget / 1_000_000)} млн ₽`);
text("budget-share", `${decimal.format(economy.centreBudget * 100 / economy.planBudget)} % от ${number.format(economy.planBudget / 1_000_000)} млн ₽ общего бюджета программы.`);
text("population", number.format(study.population));
const transitRows = Object.entries(study.intermodal.routes).map(([name, times]) => {
  const row = document.createElement("tr");
  const location = document.createElement("th");
  location.scope = "row";
  location.textContent = name;
  const values = times.map(minutes => {
    const cell = document.createElement("td");
    cell.textContent = minutes === null ? "Нет пути" : `${decimal.format(minutes)} мин`;
    return cell;
  });
  row.append(location, ...values);
  return row;
});
byId("transit-routes").replaceChildren(...transitRows);
const halfHour = study.intermodal.coverage.find(row => row.minutes === 30);
text("transit-result", `За 30 минут до ДК добираются ${number.format(halfHour.mixed)} жителей по совмещённой сети. Это на ${number.format(halfHour.mixed - halfHour.walk)} больше, чем пешком.`);
update();
