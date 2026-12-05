/**
 * IBLT (Invertible Bloom Lookup Table) : réconciliation d'ensembles {(NUID, version)}.
 * Le coût ne dépend que du nombre de DIFFÉRENCES entre les deux ensembles, pas de leur taille.
 * Cellule = 32 octets : compte (int32) | XOR des NUID (16) | XOR des versions (uint32) | XOR des sommes de contrôle (8).
 * Implémentation jumelle en Dart (mobile/lib/core/ntn_algos.dart), vérifiée par vecteurs de test communs.
 */
import crypto from 'node:crypto';

const K = 3;
const TAILLE = 32;

function cle(id, v) {
  const hex = String(id).replace(/-/g, '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex)) throw new Error(`NUID non UUID : ${id}`);
  const version = Number(v);
  if (!Number.isInteger(version) || version < 0 || version > 0xffffffff) throw new Error(`version invalide : ${v}`);
  const b = Buffer.alloc(20);
  Buffer.from(hex, 'hex').copy(b, 0);
  b.writeUInt32BE(version, 16);
  return b;
}

function indices(h, m) {
  const part = Math.floor(m / K);
  return Array.from({ length: K }, (_, i) => i * part + (h.readUInt32BE(4 * i) % part));
}

export class Iblt {
  constructor(m) {
    const cellules = Math.max(K, Math.ceil(m / K) * K);
    this.m = cellules;
    this.octets = Buffer.alloc(cellules * TAILLE);
  }

  /** Taille conseillée pour décoder `differences` écarts avec une forte probabilité. */
  static pour(differences) {
    // Dimensionnement mesuré (300 essais par point) : ≥ 99 % de décodage de 1 à 50 différences.
    return new Iblt(Math.max(30, 3 * Math.ceil(differences) + 12));
  }

  _appliquer(k, signe) {
    const h = crypto.createHash('sha256').update(k).digest();
    for (const i of indices(h, this.m)) {
      const o = i * TAILLE;
      this.octets.writeInt32BE(this.octets.readInt32BE(o) + signe, o);
      for (let j = 0; j < 16; j++) this.octets[o + 4 + j] ^= k[j];
      this.octets.writeUInt32BE((this.octets.readUInt32BE(o + 20) ^ k.readUInt32BE(16)) >>> 0, o + 20);
      for (let j = 0; j < 8; j++) this.octets[o + 24 + j] ^= h[16 + j];
    }
  }

  ajouter(id, v) { this._appliquer(cle(id, v), 1); return this; }

  enBase64() { return this.octets.toString('base64'); }

  static depuisBase64(b64) {
    const octets = Buffer.from(String(b64 || ''), 'base64');
    if (!octets.length || octets.length % TAILLE || octets.length / TAILLE > 4096 || (octets.length / TAILLE) % K) {
      throw new Error('IBLT invalide');
    }
    const t = new Iblt(octets.length / TAILLE);
    octets.copy(t.octets);
    return t;
  }

  /** this − autre (même taille). */
  moins(autre) {
    if (autre.m !== this.m) throw new Error('IBLT de tailles différentes');
    const r = new Iblt(this.m);
    for (let i = 0; i < this.m; i++) {
      const o = i * TAILLE;
      r.octets.writeInt32BE(this.octets.readInt32BE(o) - autre.octets.readInt32BE(o), o);
      for (let j = 4; j < TAILLE; j++) r.octets[o + j] = this.octets[o + j] ^ autre.octets[o + j];
    }
    return r;
  }

  /** Épluchage : { plus: éléments propres à this, moins: propres à l'autre, complet }. */
  decoder() {
    const t = new Iblt(this.m);
    this.octets.copy(t.octets);
    const plus = [], moins = [];
    let progres = true;
    while (progres) {
      progres = false;
      for (let i = 0; i < t.m; i++) {
        const o = i * TAILLE;
        const n = t.octets.readInt32BE(o);
        if (n !== 1 && n !== -1) continue;
        const k = Buffer.alloc(20);
        t.octets.copy(k, 0, o + 4, o + 24);
        const h = crypto.createHash('sha256').update(k).digest();
        if (!h.subarray(16, 24).equals(t.octets.subarray(o + 24, o + 32))) continue;
        const id = k.subarray(0, 16).toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
        (n === 1 ? plus : moins).push([id, k.readUInt32BE(16)]);
        t._appliquer(k, -n);
        progres = true;
      }
    }
    const complet = t.octets.every((b) => b === 0);
    return { plus, moins, complet };
  }
}
