/**
 * HodgeRank (Jiang, Lim, Yao, Ye, 2011) : classement à partir de comparaisons deux à deux.
 * Les préférences Y (flot sur les arêtes) se décomposent en gradient (classement cohérent)
 * + rotationnel (cycles A > B > C > A, locaux) + harmonique (incohérence globale).
 * Le gradient s'obtient par moindres carrés pondérés : L s = div Y, résolu par gradient conjugué.
 */

/** Comparaisons depuis des classements individuels (listes ordonnées, du préféré au moins aimé). */
export function depuisClassements(classements) {
  const comparaisons = [];
  for (const liste of classements || []) {
    const l = [...new Set((liste || []).map(String))];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) comparaisons.push({ a: l[i], b: l[j], y: 1 });
  }
  return comparaisons;
}

/**
 * comparaisons : [{ a, b, y, w? }] avec y > 0 si a est préféré à b (intensité), w le poids (défaut 1).
 * Renvoie { scores: [{ id, score }] décroissants, incoherence ∈ [0,1], cycles: [{ a, b, c, rotationnel }] }.
 */
export function hodgeRank(comparaisons, { iterations = 500, tolerance = 1e-10, maxCycles = 20 } = {}) {
  // Agrégation par paire (moyenne pondérée des intensités).
  const index = new Map();
  const id = (x) => { if (!index.has(x)) index.set(x, index.size); return index.get(x); };
  const paires = new Map();
  for (const c of comparaisons || []) {
    const w = Number(c.w ?? 1), y = Number(c.y ?? 1);
    if (!(w > 0) || !Number.isFinite(y) || String(c.a) === String(c.b)) continue;
    let i = id(String(c.a)), j = id(String(c.b)), val = y;
    if (i > j) [i, j, val] = [j, i, -y];
    const k = `${i}|${j}`;
    const p = paires.get(k) || { i, j, w: 0, s: 0 };
    p.w += w; p.s += w * val;
    paires.set(k, p);
  }
  const n = index.size;
  const aretes = [...paires.values()].map((p) => ({ i: p.i, j: p.j, w: p.w, y: p.s / p.w }));
  const noms = [...index.keys()];
  if (!n) return { scores: [], incoherence: 0, cycles: [] };

  // div(i) = Σ w·y (sortant) ; L = D − W. Système L s = div, s de moyenne nulle.
  const div = new Float64Array(n);
  for (const e of aretes) { div[e.i] += e.w * e.y; div[e.j] -= e.w * e.y; }
  const appliquerL = (x) => {
    const r = new Float64Array(n);
    for (const e of aretes) { const d = e.w * (x[e.i] - x[e.j]); r[e.i] += d; r[e.j] -= d; }
    return r;
  };
  const moyenneNulle = (x) => { const m = x.reduce((a, b) => a + b, 0) / n; for (let k = 0; k < n; k++) x[k] -= m; return x; };
  const s = new Float64Array(n);
  let r = moyenneNulle(Float64Array.from(div)), p = Float64Array.from(r);
  let rr = r.reduce((a, v) => a + v * v, 0);
  for (let it = 0; it < iterations && rr > tolerance; it++) {
    const Ap = appliquerL(p);
    const pAp = p.reduce((a, v, k) => a + v * Ap[k], 0);
    if (pAp <= 0) break;
    const alpha = rr / pAp;
    for (let k = 0; k < n; k++) { s[k] += alpha * p[k]; r[k] -= alpha * Ap[k]; }
    moyenneNulle(r);
    const rr2 = r.reduce((a, v) => a + v * v, 0);
    for (let k = 0; k < n; k++) p[k] = r[k] + (rr2 / rr) * p[k];
    rr = rr2;
  }
  moyenneNulle(s);

  // Résidu (rotationnel + harmonique) : part des préférences qu'aucun classement n'explique.
  let total = 0, residu = 0;
  const y = new Map();
  for (const e of aretes) {
    total += e.w * e.y * e.y;
    const d = e.y - (s[e.i] - s[e.j]);
    residu += e.w * d * d;
    y.set(`${e.i}|${e.j}`, e.y);
  }
  const flot = (a, b) => (a < b ? y.get(`${a}|${b}`) : -(y.get(`${b}|${a}`) ?? NaN));
  // Triangles et rotationnel local : y_ab + y_bc + y_ca (≠ 0 = cycle de préférences).
  const voisins = Array.from({ length: n }, () => new Set());
  for (const e of aretes) { voisins[e.i].add(e.j); voisins[e.j].add(e.i); }
  const cycles = [];
  for (const e of aretes) {
    for (const c of voisins[e.i]) {
      if (c <= e.j || !voisins[e.j].has(c)) continue;
      const rot = flot(e.i, e.j) + flot(e.j, c) + flot(c, e.i);
      if (Math.abs(rot) > 1e-9) cycles.push({ a: noms[e.i], b: noms[e.j], c: noms[c], rotationnel: rot });
    }
  }
  cycles.sort((x, z) => Math.abs(z.rotationnel) - Math.abs(x.rotationnel));
  return {
    scores: noms.map((nom, k) => ({ id: nom, score: s[k] })).sort((x, z) => z.score - x.score),
    incoherence: total > 0 ? residu / total : 0,
    cycles: cycles.slice(0, maxCycles),
  };
}
