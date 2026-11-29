/**
 * TESTS UNIQUEMENT — client « façon supabase-js » adossé à PGlite (Postgres en mémoire).
 *
 * Couvre le sous-ensemble utilisé par les modules membre :
 *   from(t).select(cols, { count, head }) / insert / update / delete / upsert
 *   filtres eq, neq, in, is, not(col, 'is', null), ilike, gt, gte, lt, lte, or('a.eq.x,b.eq.y')
 *   order, limit, range, single, maybeSingle
 * Les erreurs Postgres sont renvoyées comme { error: { message, code } }.
 */
const ident = (name) => {
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) throw new Error(`identifiant refusé : ${name}`);
  return `"${name}"`;
};

const OPS = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', ilike: 'ILIKE', like: 'LIKE' };

class Query {
  constructor(db, table) {
    this.db = db;
    this.table = table;
    this.kind = 'select';
    this.columns = '*';
    this.filters = [];
    this.orders = [];
    this.limitN = null;
    this.offsetN = null;
    this.mode = 'many';
    this.returning = false;
    this.countMode = null;
    this.head = false;
  }

  select(columns = '*', opts = {}) {
    if (this.kind === 'select') {
      this.columns = columns;
      this.countMode = opts.count || null;
      this.head = Boolean(opts.head);
    } else {
      this.returning = true;
      this.returnColumns = columns;
    }
    return this;
  }
  insert(values) { this.kind = 'insert'; this.values = Array.isArray(values) ? values : [values]; return this; }
  upsert(values, opts = {}) { this.kind = 'upsert'; this.values = Array.isArray(values) ? values : [values]; this.onConflict = opts.onConflict; this.ignoreDuplicates = opts.ignoreDuplicates; return this; }
  update(values) { this.kind = 'update'; this.patch = values; return this; }
  delete() { this.kind = 'delete'; return this; }

  _f(col, op, value) { this.filters.push({ col, op, value }); return this; }
  eq(c, v) { return this._f(c, 'eq', v); }
  neq(c, v) { return this._f(c, 'neq', v); }
  gt(c, v) { return this._f(c, 'gt', v); }
  gte(c, v) { return this._f(c, 'gte', v); }
  lt(c, v) { return this._f(c, 'lt', v); }
  lte(c, v) { return this._f(c, 'lte', v); }
  ilike(c, v) { return this._f(c, 'ilike', v); }
  in(c, v) { return this._f(c, 'in', v); }
  is(c, v) { return this._f(c, 'is', v); }
  not(c, op, v) { if (op !== 'is') throw new Error('not() : seul is est géré'); return this._f(c, 'notis', v); }
  or(expr) { this.filters.push({ or: expr }); return this; }

  order(col, opts = {}) { this.orders.push(`${ident(col)} ${opts.ascending === false ? 'DESC' : 'ASC'}`); return this; }
  limit(n) { this.limitN = n; return this; }
  range(from, to) { this.offsetN = from; this.limitN = to - from + 1; return this; }
  single() { this.mode = 'single'; return this; }
  maybeSingle() { this.mode = 'maybe'; return this; }

  _where(params) {
    const parts = [];
    for (const f of this.filters) {
      if (f.or) {
        const ors = f.or.split(',').map((clause) => {
          const [col, op, ...rest] = clause.split('.');
          const raw = rest.join('.');
          if (op === 'is') return `${ident(col)} IS ${raw === 'null' ? 'NULL' : raw.toUpperCase()}`;
          params.push(raw);
          return `${ident(col)}::text ${OPS[op]} $${params.length}`;
        });
        parts.push(`(${ors.join(' OR ')})`);
        continue;
      }
      const col = ident(f.col);
      if (f.op === 'is') parts.push(`${col} IS ${f.value === null ? 'NULL' : f.value ? 'TRUE' : 'FALSE'}`);
      else if (f.op === 'notis') parts.push(`${col} IS NOT ${f.value === null ? 'NULL' : f.value ? 'TRUE' : 'FALSE'}`);
      else if (f.op === 'in') {
        if (!f.value.length) { parts.push('FALSE'); continue; }
        const marks = f.value.map((v) => { params.push(v); return `$${params.length}`; });
        parts.push(`${col}::text IN (${marks.map((m) => `${m}::text`).join(',')})`);
      } else {
        params.push(f.value);
        const cast = ['eq', 'neq'].includes(f.op) && typeof f.value === 'string' ? '::text' : '';
        parts.push(`${col}${cast} ${OPS[f.op]} $${params.length}`);
      }
    }
    return parts.length ? ` WHERE ${parts.join(' AND ')}` : '';
  }

  _cols(list) {
    if (!list || list === '*') return '*';
    return list.split(',').map((c) => c.trim()).filter(Boolean).map(ident).join(', ');
  }

  _encode(v) {
    if (v !== null && typeof v === 'object' && !(v instanceof Date)) return JSON.stringify(v);
    return v;
  }

  async _run() {
    const params = [];
    let sql;
    let count = null;
    const table = ident(this.table);
    if (this.kind === 'select') {
      const where = this._where(params);
      if (this.countMode) {
        const r = await this.db.query(`SELECT count(*)::int AS n FROM ${table}${where}`, params);
        count = r.rows[0].n;
        if (this.head) return { data: null, error: null, count };
      }
      sql = `SELECT ${this._cols(this.columns)} FROM ${table}${where}`;
      if (this.orders.length) sql += ` ORDER BY ${this.orders.join(', ')}`;
      if (this.limitN != null) sql += ` LIMIT ${Number(this.limitN)}`;
      if (this.offsetN != null) sql += ` OFFSET ${Number(this.offsetN)}`;
    } else if (this.kind === 'insert' || this.kind === 'upsert') {
      const keys = [...new Set(this.values.flatMap((v) => Object.keys(v)))];
      const rows = this.values.map((v) => `(${keys.map((k) => { params.push(this._encode(v[k] === undefined ? null : v[k])); return `$${params.length}`; }).join(', ')})`);
      sql = `INSERT INTO ${table} (${keys.map(ident).join(', ')}) VALUES ${rows.join(', ')}`;
      if (this.kind === 'upsert') {
        const target = (this.onConflict || '').split(',').map((c) => ident(c.trim())).join(', ');
        const updates = keys.filter((k) => !(this.onConflict || '').split(',').map((c) => c.trim()).includes(k));
        sql += this.ignoreDuplicates || !updates.length
          ? ` ON CONFLICT (${target}) DO NOTHING`
          : ` ON CONFLICT (${target}) DO UPDATE SET ${updates.map((k) => `${ident(k)} = EXCLUDED.${ident(k)}`).join(', ')}`;
      }
      sql += ` RETURNING ${this._cols(this.returnColumns)}`;
    } else if (this.kind === 'update') {
      const sets = Object.entries(this.patch).map(([k, v]) => { params.push(this._encode(v)); return `${ident(k)} = $${params.length}`; });
      sql = `UPDATE ${table} SET ${sets.join(', ')}${this._where(params)} RETURNING ${this._cols(this.returnColumns)}`;
    } else {
      sql = `DELETE FROM ${table}${this._where(params)} RETURNING ${this._cols(this.returnColumns)}`;
    }
    const result = await this.db.query(sql, params);
    let data = this.kind === 'select' || this.returning ? result.rows : null;
    if (this.mode !== 'many') {
      const rows = result.rows;
      if (rows.length > 1) return { data: null, error: { message: 'plusieurs lignes', code: 'PGRST116' }, count };
      if (!rows.length && this.mode === 'single') return { data: null, error: { message: 'aucune ligne', code: 'PGRST116' }, count };
      data = rows[0] ?? null;
    }
    return { data, error: null, count };
  }

  then(resolve, reject) {
    return this._run()
      .catch((e) => ({ data: null, error: { message: e.message, code: e.code }, count: null }))
      .then(resolve, reject);
  }
}

export function pgliteSupabase(db) {
  return { from: (table) => new Query(db, table) };
}
