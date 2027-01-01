// Viga continua de n tramos, EI constante, con una carga puntual P en x.
// Devuelve momento (positivo = tracción abajo) y flecha relativa (positiva = hacia abajo).
export function resolver(luces, P, x, puntosPorTramo = 60) {
  const n = luces.length;
  const inicio = [0];
  luces.forEach((l) => inicio.push(inicio[inicio.length - 1] + l));
  const total = inicio[n];
  const pos = Math.min(Math.max(x, 0), total);
  let tramo = luces.findIndex((l, i) => pos <= inicio[i + 1]);
  if (tramo < 0) tramo = n - 1;
  const a = pos - inicio[tramo];
  const b = luces[tramo] - a;

  // Ecuación de los tres momentos en cada apoyo interior (tridiagonal).
  const M = new Array(n + 1).fill(0);
  const diag = [], sup = [], rhs = [];
  for (let k = 1; k < n; k++) {
    const izq = luces[k - 1], der = luces[k];
    let t = 0;
    if (tramo === k - 1) t -= (P * a * (izq * izq - a * a)) / izq;
    if (tramo === k) t -= (P * b * (der * der - b * b)) / der;
    diag.push(2 * (izq + der)); sup.push(der); rhs.push(t);
  }
  for (let i = 1; i < diag.length; i++) {
    const f = sup[i - 1] / diag[i - 1];
    diag[i] -= f * sup[i - 1];
    rhs[i] -= f * rhs[i - 1];
  }
  for (let i = diag.length - 1; i >= 0; i--) {
    M[i + 1] = (rhs[i] - (i + 1 < diag.length ? sup[i] * M[i + 2] : 0)) / diag[i];
  }

  const xs = [], momentos = [], flechas = [];
  for (let i = 0; i < n; i++) {
    const L = luces[i];
    const s = [];
    for (let j = 0; j <= puntosPorTramo; j++) s.push((L * j) / puntosPorTramo);
    if (i === tramo && !s.some((v) => Math.abs(v - a) < 1e-9)) { s.push(a); s.sort((p, q) => p - q); }
    const m = s.map((v) => {
      const extremos = M[i] + ((M[i + 1] - M[i]) * v) / L;
      if (i !== tramo) return extremos;
      return extremos + (v <= a ? (P * b * v) / L : (P * a * (L - v)) / L);
    });
    // Doble integración de la curvatura; la recta final anula la flecha en los dos apoyos.
    let giro = 0, y = 0;
    const d = [0];
    for (let j = 1; j < s.length; j++) {
      const h = s[j] - s[j - 1];
      y += giro * h - ((2 * m[j - 1] + m[j]) * h * h) / 6;
      giro -= ((m[j - 1] + m[j]) * h) / 2;
      d.push(y);
    }
    s.forEach((v, j) => {
      xs.push(inicio[i] + v);
      momentos.push(m[j]);
      flechas.push(d[j] - (y * v) / L);
    });
  }
  return { xs, momentos, flechas, apoyos: inicio, total, pos };
}
