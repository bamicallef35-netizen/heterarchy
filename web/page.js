import * as L from "./loops.js";
import * as R from "./ring.js";
import { passedOn } from "./joint.js";

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const Name = { ground: "Ground", climate: "Climate", people: "People" };
const State = { A: "A, closed", B: "B, breeze", C: "C, supper" };

/* ---- the 3D stage ---- */
let stage = null;
const loading = $("#loading");

// Without WebGL the renders stand in for the model and follow the same levers.
function pictures() {
  const file = { circle: "circle-house-state-", "rectangle-triangle": "rectangle-triangle-house-state-", tent: "tent-house-from-above-" };
  const end = { A: "A-closed", B: "B-breeze", C: "C-supper" };
  const img = Object.assign(new Image(), { id: "view", alt: "" });
  $("#view").replaceWith(img);
  let house = "circle", state = "A";
  const set = () => { img.src = `renders/houses/${file[house]}${end[state]}.jpg`; img.alt = `The ${house} house, state ${State[state]}`; };
  return { show: async (h) => { house = h; set(); }, go: (s) => { if (s !== state) { state = s; set(); } }, hold() {} };
}
async function choose(which) {
  $$(".pick button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.house === which));
  loading.hidden = false; loading.textContent = "Loading the model";
  try {
    stage ??= (await import("./view.js")).stage($("#view"), { still });
    await stage.show(which); loading.hidden = true;
  } catch (e) {
    console.warn("No WebGL here, so the page shows renders.", e);
    stage = pictures(); await stage.show(which); loading.hidden = true;
  }
}
$$(".pick button").forEach((b) => b.addEventListener("click", () => choose(b.dataset.house)));

/* ---- the three loops ---- */
const ANGLE = { ground: -90, people: 30, climate: 150 };
const at = (deg, r) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const LEVER = 118, GATE = 78, LAMP = 34;
let ask = L.none(), out = L.none(), wiring = "output", since = 0;

function wires() {
  const p = (a) => a.map((n) => n.toFixed(1)).join(" ");
  let s = "";
  for (const l of L.LOOPS) {                       // the override that l puts on its neighbour
    const to = L.OVERRIDES[l], end = at(ANGLE[to] - 9, GATE + 1), a = ANGLE[l];
    s += wiring === "output"
      ? `<path class="wire" data-by="${l}" d="M${p(at(a, LAMP))} Q${p(at(a + 62, 60))} ${p(end)}"/>`
      : `<path class="wire" data-by="${l}" d="M${p(at(a + 5, LEVER - 20))} Q${p(at(a + 56, 104))} ${p(end)}"/>`;
    s += `<circle class="stop" data-by="${l}" cx="${end[0].toFixed(1)}" cy="${end[1].toFixed(1)}" r="6"/>`;
  }
  for (const l of L.LOOPS) {
    const a = ANGLE[l], g = at(a, GATE), m = at(a, LAMP);
    s = `<path class="wire" data-in="${l}" d="M${p(at(a, LEVER))} L${p(g)}"/><path class="wire" data-out="${l}" d="M${p(g)} L${p(m)}"/>` + s;
    s += `<circle class="gate" cx="${g[0].toFixed(1)}" cy="${g[1].toFixed(1)}" r="10"/>`;
    s += `<circle class="halo" data-lamp="${l}" cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="21"/><circle class="lamp" data-lamp="${l}" cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="12"/>`;
  }
  // stops sit over gates
  $("#wires").innerHTML = s; $$(".stop").forEach((c) => c.parentNode.append(c));
}

const next = () => (wiring === "output" ? L.onOutput(ask, out) : L.onRequest(ask));

function say() {
  const on = L.LOOPS.filter((l) => ask[l]);
  if (!on.length) return "Nobody is asking. The house stays as it is.";
  const hunting = wiring === "output" && L.hunts(L.onOutput, ask);
  if (hunting) return "Each loop is stopped by the next, and stopping one frees another. The relays chase each other round, so the house never arrives.";
  if (on.length === 3) return "All three ask and all three are stopped. No request gets out, so the house holds where it stands.";
  const win = L.LOOPS.find((l) => L.onRequest(ask)[l]);
  const lose = on.find((l) => l !== win);
  return `${lose ? `The ${Name[win]} loop overrides the ${Name[lose]} loop.` : `Only the ${Name[win]} loop asks.`} The house goes to ${State[L.STATE[win]]}.`;
}

function draw() {
  for (const l of L.LOOPS) {
    $(`.lever[data-loop=${l}]`).setAttribute("aria-pressed", ask[l]);
    $$(`[data-lamp=${l}]`).forEach((c) => c.classList.toggle("on", out[l]));
    $$(`[data-in=${l}]`).forEach((c) => c.classList.toggle("on", ask[l]));
    $$(`[data-out=${l}]`).forEach((c) => c.classList.toggle("on", out[l]));
    $$(`[data-by=${l}]`).forEach((c) => c.classList.toggle("on", wiring === "output" ? out[l] : ask[l]));
  }
  const text = say(); if ($("#says").textContent !== text) $("#says").textContent = text;
  const s = L.request(out);
  if (s) stage?.go(s); else if (L.LOOPS.every((l) => !out[l])) stage?.hold();
}

// One relay moves at a time, slowly enough to watch.
let turn = 0;
function relays() {
  const want = next();
  for (let i = 0; i < 3; i++) {
    const l = L.LOOPS[(turn + i) % 3];
    if (want[l] !== out[l]) { out = { ...out, [l]: want[l] }; turn = (L.LOOPS.indexOf(l) + 1) % 3; break; }
  }
  draw();
}
setInterval(relays, still ? 1400 : 550);
$$(".lever").forEach((b) => b.addEventListener("click", () => { ask = { ...ask, [b.dataset.loop]: !ask[b.dataset.loop] }; draw(); }));
$$("input[name=wiring]").forEach((r) => r.addEventListener("change", () => { wiring = r.value; wires(); draw(); }));

/* ---- what the page works out ---- */
$("#ranks").innerHTML = L.rankings().map((r) => `<ol>${r.order.map((l) => `<li>${Name[l]}</li>`).join("")}<strong>${r.right} of 3</strong></ol>`).join("");
$("#passed").textContent = passedOn().toFixed(2);
$("#truth tbody").innerHTML = L.all().map((a) => {
  const who = L.LOOPS.filter((l) => a[l]).map((l) => Name[l]).join(", ") || "Nobody";
  const w = (wire) => {
    if (L.hunts(wire, a)) return `<td class="bad">Hunts</td>`;
    const s = L.request(L.settled(wire, a)[0]);
    return `<td>${s ? `Goes to ${State[s]}` : who === "Nobody" ? "Stays" : "Holds"}</td>`;
  };
  return `<tr><td>${who}</td>${w(L.onOutput)}${w(L.onRequest)}</tr>`;
}).join("");

/* ---- three states under each other ---- */
$$(".states").forEach((d) => {
  const names = d.dataset.names.split(",");
  $$("img", d).forEach((img, i) => {
    const f = document.createElement("figure"), c = document.createElement("figcaption");
    c.textContent = `${d.dataset.piece ? d.dataset.piece + " " : ""}${"ABC"[i]}, ${names[i]}`; img.replaceWith(f); f.append(img, c);
  });
});

/* ---- the power ring ---- */
const wings = ["Ground", "Climate", "People"];
let charge = [.95, .2, .5]; const cut = [false, false, false];
$("#buses").innerHTML = wings.map((w, i) => `<div class="bus"><h3>${w} bus</h3><output id="v${i}"></output><input type="range" min="0" max="100" aria-label="Charge of the ${w} battery" id="c${i}"><small id="p${i}"></small></div>`).join("")
  + `<div class="ties">${R.TIES.map(([a, b], i) => `<button class="tie" data-tie="${i}" aria-pressed="false"><b>${wings[a]} and ${wings[b]}</b><span></span></button>`).join("")}</div>`;
wings.forEach((_, i) => $(`#c${i}`).addEventListener("input", (e) => { charge[i] = e.target.value / 100; power(0); }));
$$(".tie").forEach((b, i) => b.addEventListener("click", () => { cut[i] = !cut[i]; b.setAttribute("aria-pressed", cut[i]); power(0); }));
function power(hours) {
  const ties = R.TIES.filter((_, i) => !cut[i]);
  for (let h = 0; h < hours; h += 1 / 60) charge = R.step(charge, 1 / 60, ties);
  wings.forEach((_, i) => {
    $(`#v${i}`).textContent = `${R.volts(charge[i]).toFixed(1)} V`;
    $(`#p${i}`).textContent = `${Math.round(charge[i] * 100)}% full`;
    if (document.activeElement !== $(`#c${i}`) || hours) $(`#c${i}`).value = charge[i] * 100;
  });
  R.TIES.forEach(([a, b], i) => {
    const amps = R.tieAmps(R.volts(charge[a]), R.volts(charge[b]));
    $(`[data-tie="${i}"] span`).textContent = cut[i] ? "Cut. Join it again"
      : Math.abs(amps) < .05 ? "Level. Cut this tie" : `${Math.abs(amps).toFixed(1)} A to ${amps > 0 ? wings[b] : wings[a]}. Cut this tie`;
  });
}
let powered = false;
new IntersectionObserver(([e]) => (powered = e.isIntersecting), { threshold: .3 }).observe($("#buses"));
let held = false; $("#buses").addEventListener("pointerdown", (e) => (held = e.target.type === "range")); addEventListener("pointerup", () => (held = false));
setInterval(() => { if (powered && !held) power(.05); }, 100);
power(0);

wires(); draw(); choose("circle").then(draw);
