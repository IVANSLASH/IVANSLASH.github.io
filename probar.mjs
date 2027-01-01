// node probar.mjs: contrasta viga.js con soluciones cerradas.
import assert from "node:assert/strict";
import { resolver } from "./viga.js";
const cerca = (a, b, t = 1e-3) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const en = (r, x, k) => r[k][r.xs.findIndex((v) => Math.abs(v - x) < 1e-6)];

let r = resolver([10], 100, 5);                       // biapoyada: PL/4 y PL^3/48
cerca(en(r, 5, "momentos"), 250); cerca(en(r, 5, "flechas"), (100 * 1000) / 48);
r = resolver([10, 10], 100, 5);                       // dos tramos: apoyo -3PL/32, centro 13PL/64
cerca(en(r, 10, "momentos"), -93.75); cerca(en(r, 5, "momentos"), 203.125);
cerca(en(r, 5, "flechas"), (23 * 100 * 1000) / 1536);
r = resolver([25, 30, 25], 100, 40);                  // simétrico: M = -(3PL^2/8)/(2L1+3L2)
cerca(en(r, 25, "momentos"), -(3 * 100 * 900) / 8 / (50 + 90)); cerca(en(r, 55, "momentos"), en(r, 25, "momentos"));
console.log("viga.js: correcto");
