import { resolver } from "./viga.js";

const LUCES = [25, 30, 25];
const CARGA = 100;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const num = (v) => v.toLocaleString("es", { maximumFractionDigits: 0 });

const svg = document.getElementById("viga");
const control = document.getElementById("posicion");
const ids = ["tablero", "momento", "eje", "flecha", "apoyos", "cotas", "marca-max", "marca-min"];
const el = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));
const lectura = document.getElementById("lectura");

const linea = (xs, ys) => xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join("");

// Escalas fijas: el diagrama crece y baja de verdad al mover la carga.
let topeM = 0, topeD = 0;
for (let x = 0; x <= 80; x++) {
  const r = resolver(LUCES, CARGA, x);
  r.momentos.forEach((m) => (topeM = Math.max(topeM, Math.abs(m))));
  r.flechas.forEach((d) => (topeD = Math.max(topeD, Math.abs(d))));
}

function dibujar() {
  const ancho = svg.clientWidth;
  const chico = ancho < 640;
  const alto = chico ? 310 : 380;
  const margen = chico ? 20 : 32;
  const yViga = chico ? 92 : 100;
  const yEje = chico ? 195 : 232;
  const altoM = chico ? 62 : 88;
  const altoD = chico ? 20 : 30;
  svg.setAttribute("viewBox", `0 0 ${ancho} ${alto}`);
  svg.style.height = `${alto}px`;

  const r = resolver(LUCES, CARGA, Number(control.value));
  const ex = (x) => margen + (x / r.total) * (ancho - 2 * margen);
  const px = r.xs.map(ex);
  el.tablero.setAttribute("d", linea(px, r.flechas.map((d) => yViga + (d / topeD) * altoD)));
  // Momento positivo hacia abajo, del lado de la tracción.
  const pm = r.momentos.map((m) => yEje + (m / topeM) * altoM);
  el.momento.setAttribute("d", `M${px[0]} ${yEje}${linea(px, pm).replace("M", "L")}L${px[px.length - 1]} ${yEje}Z`);
  el.eje.setAttribute("d", `M${ex(0)} ${yEje}H${ex(r.total)}`);

  let cerca = 0;
  r.xs.forEach((x, i) => { if (Math.abs(x - r.pos) < Math.abs(r.xs[cerca] - r.pos)) cerca = i; });
  const yc = yViga + (r.flechas[cerca] / topeD) * altoD - 5;
  el.flecha.setAttribute("transform", `translate(${ex(r.pos).toFixed(1)} ${yc.toFixed(1)})`);

  el.apoyos.setAttribute("d", r.apoyos.map((a) => `M${ex(a)} ${yViga + 4}l-9 16h18z`).join(""));
  el.cotas.replaceChildren(...LUCES.map((l, i) => texto(ex(r.apoyos[i] + l / 2), alto - 8, `${l} m`)));

  const iMax = r.momentos.indexOf(Math.max(...r.momentos));
  const iMin = r.momentos.indexOf(Math.min(...r.momentos));
  marcar(el["marca-max"], px[iMax], pm[iMax] + 18, r.momentos[iMax], ancho);
  marcar(el["marca-min"], px[iMin], pm[iMin] - 8, r.momentos[iMin], ancho);
  lectura.textContent = `Carga en x = ${num(r.pos)} m. Momento máximo ${num(r.momentos[iMax])} kN·m, mínimo ${num(r.momentos[iMin])} kN·m.`;
  control.setAttribute("aria-valuetext", lectura.textContent);
}

function texto(x, y, contenido) {
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
  t.setAttribute("x", x); t.setAttribute("y", y); t.textContent = contenido;
  return t;
}

function marcar(nodo, x, y, valor, ancho) {
  nodo.textContent = Math.abs(valor) < 1 ? "" : num(valor);
  nodo.setAttribute("x", Math.min(Math.max(x, 28), ancho - 28));
  nodo.setAttribute("y", y);
}

let animacion = 0;
const detener = () => cancelAnimationFrame(animacion);

function mover(evento) {
  const caja = svg.getBoundingClientRect();
  const margen = caja.width < 640 ? 20 : 32;
  control.value = ((evento.clientX - caja.left - margen) / (caja.width - 2 * margen)) * 80;
  dibujar();
}
svg.addEventListener("pointerdown", (e) => { detener(); svg.setPointerCapture(e.pointerId); mover(e); });
svg.addEventListener("pointermove", (e) => { if (svg.hasPointerCapture(e.pointerId)) mover(e); });
control.addEventListener("input", () => { detener(); dibujar(); });

// Al abrir, la carga cruza una sola vez hasta el centro: enseña que se puede mover.
if (quieto) {
  control.value = 40;
} else {
  const inicio = performance.now(), dura = 2600;
  const paso = (t) => {
    const k = Math.min(Math.max((t - inicio) / dura, 0), 1);
    control.value = 40 * (1 - Math.pow(1 - k, 3));
    dibujar();
    if (k < 1) animacion = requestAnimationFrame(paso);
  };
  animacion = requestAnimationFrame(paso);
}

// Separadores: vigas simples que se flechan cuando el lector pasa por encima.
const separadores = [...document.querySelectorAll(".separador")];
function flechar() {
  for (const s of separadores) {
    const caja = s.getBoundingClientRect();
    const avance = quieto ? 0.5 : Math.min(Math.max(1 - caja.top / innerHeight, 0), 1);
    const r = resolver([1], 1, avance, 40);
    const w = caja.width;
    const xs = r.xs.map((x) => 10 + x * (w - 20));
    s.setAttribute("viewBox", `0 0 ${w} 48`);
    s.querySelector(".sep-viga").setAttribute("d", linea(xs, r.flechas.map((d) => 12 + d * 48 * 24)));
    s.querySelector(".sep-apoyos").setAttribute("d", `M10 15l-7 12h14zM${w - 10} 15l-7 12h14z`);
  }
}
let pedido = false;
addEventListener("scroll", () => {
  if (pedido) return;
  pedido = true;
  requestAnimationFrame(() => { pedido = false; flechar(); });
}, { passive: true });
new ResizeObserver(() => { dibujar(); flechar(); }).observe(document.body);
dibujar();
flechar();
