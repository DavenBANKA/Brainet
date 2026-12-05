/**
 * Géométrie du graphe NTN :
 *  - courbure de Forman augmentée des arêtes (cousine discrète du flot de Ricci de Perelman) :
 *    négative = pont entre communautés, très positive = grappe dense (communauté, ou faux comptes coordonnés) ;
 *  - écart spectral (1 − λ₂ de l'adjacence normalisée) : vitesse de diffusion d'une annonce ;
 *  - topologie pair-à-pair d-régulière aléatoire (union de permutations) : presque Ramanujan
 *    avec forte probabilité (théorème de Friedman), comparée à la borne 2√(d−1)/d.
 */

function voisinages(aretes) {
  const v = new Map();
  const ajouter = (a, b) => { if (!v.has(a)) v.set(a, new Set()); v.get(a).add(b); };
  for (const [a, b] of aretes) { if (String(a) === String(b)) continue; ajouter(String(a), String(b)); ajouter(String(b), String(a)); }
  return v;
}

/** Courbure de Forman augmentée : F(u,v) = 4 − deg(u) − deg(v) + 3·triangles(u,v). */
export function courburesForman(aretes) {
  const v = voisinages(aretes);
  const vues = new Set();
  const sortie = [];
  for (const [a0, b0] of aretes) {
    const a = String(a0), b = String(b0);
    if (a === b) continue;
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (vues.has(k)) continue;
    vues.add(k);
    let triangles = 0;
    for (const x of v.get(a)) if (v.get(b).has(x)) triangles++;
    sortie.push({ a, b, courbure: 4 - v.get(a).size - v.get(b).size + 3 * triangles, triangles });
  }
  return sortie;
}

/** Communautés : composantes connexes après retrait des arêtes de courbure < seuil (les ponts). */
export function communautes(aretes, seuil = 0) {
  const gardees = courburesForman(aretes).filter((e) => e.courbure >= seuil);
  const parent = new Map();
  const trouver = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  for (const [a, b] of aretes) { for (const x of [String(a), String(b)]) if (!parent.has(x)) parent.set(x, x); }
  for (const e of gardees) { const ra = trouver(e.a), rb = trouver(e.b); if (ra !== rb) parent.set(ra, rb); }
  const groupes = new Map();
  for (const x of parent.keys()) { const r = trouver(x); if (!groupes.has(r)) groupes.set(r, []); groupes.get(r).push(x); }
  return [...groupes.values()].sort((g, h) => h.length - g.length);
}

/**
 * Grappes suspectes : sous-graphes très denses (courbure moyenne élevée) dont les membres
 * ont peu de liens vers l'extérieur — le motif typique des comptes coordonnés.
 */
export function grappesSuspectes(aretes, { tailleMin = 4, densiteMin = 0.8, ouvertureMax = 0.2 } = {}) {
  const v = voisinages(aretes);
  const sortie = [];
  for (const groupe of communautes(aretes, 1)) {
    if (groupe.length < tailleMin) continue;
    const g = new Set(groupe);
    let internes = 0, externes = 0;
    for (const x of groupe) for (const y of v.get(x) || []) (g.has(y) ? internes++ : externes++);
    internes /= 2;
    const densite = internes / ((groupe.length * (groupe.length - 1)) / 2);
    const ouverture = externes / Math.max(1, externes + 2 * internes);
    if (densite >= densiteMin && ouverture <= ouvertureMax) sortie.push({ membres: groupe, densite, ouverture });
  }
  return sortie;
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function hasard(graine = 1) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** λ₂ de l'adjacence normalisée D^-½ A D^-½ (itération de la puissance, vecteur propre trivial retiré). */
export function ecartSpectral(aretes, { iterations = 300, graine = 7 } = {}) {
  const v = voisinages(aretes);
  const noeuds = [...v.keys()];
  const n = noeuds.length;
  if (n < 3) return { lambda2: 0, ecart: 1, n };
  const idx = new Map(noeuds.map((x, i) => [x, i]));
  const deg = noeuds.map((x) => v.get(x).size);
  const racine = deg.map((d) => Math.sqrt(d));
  const normeRacine = Math.sqrt(racine.reduce((a, x) => a + x * x, 0));
  const u = racine.map((x) => x / normeRacine);
  const alea = hasard(graine);
  let x = noeuds.map(() => alea() - 0.5);
  const projeter = (w) => { const p = w.reduce((a, val, i) => a + val * u[i], 0); return w.map((val, i) => val - p * u[i]); };
  const norme = (w) => Math.sqrt(w.reduce((a, val) => a + val * val, 0)) || 1;
  let lambda = 0;
  for (let it = 0; it < iterations; it++) {
    x = projeter(x);
    const nx = norme(x);
    x = x.map((val) => val / nx);
    // y = (A_n + I)/2 · x : spectre décalé dans [0,1], λ₂ dominant après projection.
    const y = x.map((val) => val / 2);
    noeuds.forEach((a, i) => {
      for (const b of v.get(a)) y[i] += x[idx.get(b)] / (2 * racine[i] * racine[idx.get(b)]);
    });
    lambda = 2 * y.reduce((acc, val, i) => acc + val * x[i], 0) - 1;
    x = y;
  }
  return { lambda2: lambda, ecart: 1 - lambda, n };
}

/**
 * Topologie pair-à-pair : chaque pair reçoit `d` voisins (d pair) par union de d/2 cycles
 * aléatoires. Renvoie les arêtes, λ₂ mesuré et la borne de Ramanujan 2√(d−1)/d.
 */
export function topologieRamanujan(pairs, d = 4, graine = 1) {
  const ids = [...new Set((pairs || []).map(String))];
  const n = ids.length;
  if (n < 3) return { aretes: n === 2 ? [[ids[0], ids[1]]] : [], lambda2: 0, borne: 1, ramanujan: true };
  const deg = Math.max(2, Math.min(d - (d % 2), n - 1 - ((n - 1) % 2)));
  const alea = hasard(graine);
  const aretes = new Set();
  for (let c = 0; c < deg / 2; c++) {
    const ordre = [...ids];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
    for (let i = 0; i < n; i++) {
      const a = ordre[i], b = ordre[(i + 1) % n];
      aretes.add(a < b ? `${a}|${b}` : `${b}|${a}`);
    }
  }
  const liste = [...aretes].map((k) => k.split('|'));
  const { lambda2 } = ecartSpectral(liste);
  const borne = (2 * Math.sqrt(deg - 1)) / deg;
  return { aretes: liste, degre: deg, lambda2, borne, ramanujan: lambda2 <= borne + 1e-6 };
}
