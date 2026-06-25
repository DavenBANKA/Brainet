import { isPostgresConfigured, pgPool } from './postgres.js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_KEY;
const hasSupabaseConfig = Boolean(supabaseUrl && supabaseKey);

function normalizeSelectClause(selectClause) {
  if (!selectClause || selectClause === '*') return '*';

  const tokens = [];
  let depth = 0;
  let current = '';

  for (const character of String(selectClause)) {
    if (character === '(') depth += 1;
    if (character === ')') depth = Math.max(0, depth - 1);

    if (character === ',' && depth === 0) {
      const trimmed = current.trim();
      if (trimmed && !trimmed.includes('(')) tokens.push(trimmed);
      current = '';
      continue;
    }

    current += character;
  }

  const lastToken = current.trim();
  if (lastToken && !lastToken.includes('(')) tokens.push(lastToken);

  return tokens.length > 0 ? tokens.join(', ') : '*';
}

function projectRow(row, selectClause) {
  if (!row || !selectClause || selectClause === '*') return row;

  const fields = normalizeSelectClause(selectClause)
    .split(',')
    .map((field) => field.trim())
    .filter(Boolean);

  if (fields.includes('*')) return row;

  const projected = {};
  for (const field of fields) {
    const aliasMatch = field.match(/^(.+?)\s+as\s+(.+)$/i);
    const source = aliasMatch ? aliasMatch[1].trim() : field;
    const target = aliasMatch ? aliasMatch[2].trim() : field;
    if (row[source] !== undefined) projected[target] = row[source];
  }

  return Object.keys(projected).length > 0 ? projected : row;
}

function buildWhereClause(filters, values) {
  const parts = [];

  for (const filter of filters) {
    if (filter.type === 'eq') {
      values.push(filter.value);
      parts.push(`${filter.column} = $${values.length}`);
    } else if (filter.type === 'neq') {
      values.push(filter.value);
      parts.push(`${filter.column} <> $${values.length}`);
    } else if (filter.type === 'is') {
      parts.push(filter.value === null ? `${filter.column} IS NULL` : `${filter.column} IS NOT NULL`);
    } else if (filter.type === 'in') {
      values.push(filter.values);
      parts.push(`${filter.column} = ANY($${values.length})`);
    } else if (filter.type === 'ilike') {
      values.push(filter.value);
      parts.push(`${filter.column} ILIKE $${values.length}`);
    } else if (filter.type === 'not') {
      if (filter.operator === 'is') {
        parts.push(filter.value === null ? `${filter.column} IS NOT NULL` : `${filter.column} IS NOT ${filter.value}`);
      } else if (filter.operator === 'ilike') {
        values.push(filter.value);
        parts.push(`${filter.column} NOT ILIKE $${values.length}`);
      } else if (filter.operator === 'eq') {
        values.push(filter.value);
        parts.push(`${filter.column} <> $${values.length}`);
      } else if (filter.operator === 'neq') {
        values.push(filter.value);
        parts.push(`${filter.column} = $${values.length}`);
      } else if (filter.operator === 'in') {
        values.push(filter.value);
        parts.push(`NOT (${filter.column} = ANY($${values.length}))`);
      }
    } else if (filter.type === 'or') {
      const chunks = String(filter.expression || '')
        .split(',')
        .map((chunk) => chunk.trim())
        .filter(Boolean);

      const orParts = [];

      for (const chunk of chunks) {
        // Supported syntax: column.eq.value, column.neq.value, column.ilike.value
        const firstDot = chunk.indexOf('.');
        const secondDot = chunk.indexOf('.', firstDot + 1);
        if (firstDot <= 0 || secondDot <= firstDot + 1) continue;

        const column = chunk.slice(0, firstDot);
        const operator = chunk.slice(firstDot + 1, secondDot);
        const rawValue = chunk.slice(secondDot + 1);

        if (operator === 'eq') {
          values.push(rawValue);
          orParts.push(`${column} = $${values.length}`);
        } else if (operator === 'neq') {
          values.push(rawValue);
          orParts.push(`${column} <> $${values.length}`);
        } else if (operator === 'ilike') {
          values.push(rawValue);
          orParts.push(`${column} ILIKE $${values.length}`);
        }
      }

      if (orParts.length > 0) {
        parts.push(`(${orParts.join(' OR ')})`);
      }
    }
  }

  return parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : '';
}

class LocalQueryBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.operation = 'select';
    this.selectClause = '*';
    this.payload = null;
    this.filters = [];
    this.sortClause = '';
    this.limitClause = '';
    this.offsetClause = '';
    this.headOnly = false;
    this.countRequested = false;
  }

  select(selectClause = '*', options = {}) {
    this.selectClause = selectClause;
    this.headOnly = Boolean(options.head);
    this.countRequested = options.count === 'exact';

    // Supabase allows .insert(...).select() and .update(...).select() to
    // control RETURNING columns without changing the mutation operation.
    if (this.operation !== 'insert' && this.operation !== 'update' && this.operation !== 'delete') {
      this.operation = 'select';
    }

    return this;
  }

  insert(payload) { this.operation = 'insert'; this.payload = payload; return this; }
  update(payload) { this.operation = 'update'; this.payload = payload; return this; }
  delete() { this.operation = 'delete'; return this; }
  eq(column, value) { this.filters.push({ type: 'eq', column, value }); return this; }
  neq(column, value) { this.filters.push({ type: 'neq', column, value }); return this; }
  is(column, value) { this.filters.push({ type: 'is', column, value }); return this; }
  in(column, values) { this.filters.push({ type: 'in', column, values }); return this; }
  match(criteria) { Object.entries(criteria || {}).forEach(([column, value]) => this.eq(column, value)); return this; }
  ilike(column, value) { this.filters.push({ type: 'ilike', column, value }); return this; }
  not(column, operator, value) { this.filters.push({ type: 'not', column, operator, value }); return this; }
  or(expression) { this.filters.push({ type: 'or', expression }); return this; }
  order(column, options = {}) { this.sortClause = `ORDER BY ${column} ${options.ascending === false ? 'DESC' : 'ASC'}`; return this; }
  range(start, end) { const offset = Math.max(0, Number(start) || 0); const limit = Math.max(0, Number(end) - offset + 1); this.offsetClause = `OFFSET ${offset}`; this.limitClause = `LIMIT ${limit}`; return this; }
  limit(limitCount) { this.limitClause = `LIMIT ${Math.max(0, Number(limitCount) || 0)}`; return this; }

  then(resolve, reject) {
    return this._execute().then(resolve, reject);
  }

  catch(reject) {
    return this._execute().catch(reject);
  }

  finally(handler) {
    return this._execute().finally(handler);
  }

  async single() {
    const result = await this._execute();
    if (result.error) return result;
    if (!result.data || result.data.length === 0) return { data: null, error: { message: 'No rows returned' } };
    if (result.data.length > 1) return { data: result.data[0], error: { message: 'Multiple rows returned' } };
    return { data: result.data[0], error: null };
  }

  async maybeSingle() {
    const result = await this._execute();
    if (result.error) return result;
    return { data: result.data?.[0] || null, error: null };
  }

  async _execute() {
    if (!isPostgresConfigured() || !pgPool) {
      return { data: null, error: { message: 'PostgreSQL non configuré' } };
    }

    try {
      if (this.countRequested && this.headOnly) {
        const values = [];
        const whereClause = buildWhereClause(this.filters, values);
        const query = `SELECT COUNT(*)::int AS count FROM ${this.tableName} ${whereClause}`;
        const result = await pgPool.query(query, values);
        return { data: null, count: result.rows[0]?.count || 0, error: null };
      }

      if (this.operation === 'insert') {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = [];

        for (const row of rows) {
          const columns = Object.keys(row || {});
          const values = columns.map((column) => row[column]);
          const placeholders = columns.map((_, index) => `$${index + 1}`);
          const query = `INSERT INTO ${this.tableName} (${columns.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
          const result = await pgPool.query(query, values);
          inserted.push(...result.rows.map((record) => projectRow(record, this.selectClause)));
        }

        return { data: inserted, error: null };
      }

      if (this.operation === 'update') {
        const columns = Object.keys(this.payload || {});
        const updateValues = columns.map((column) => this.payload[column]);
        const assignments = columns.map((column, index) => `${column} = $${index + 1}`);
        const combinedValues = [...updateValues];
        const whereClause = buildWhereClause(this.filters, combinedValues);
        const query = `UPDATE ${this.tableName} SET ${assignments.join(', ')} ${whereClause} RETURNING *`;
        const result = await pgPool.query(query, combinedValues);
        return { data: result.rows.map((record) => projectRow(record, this.selectClause)), error: null };
      }

      if (this.operation === 'delete') {
        const values = [];
        const whereClause = buildWhereClause(this.filters, values);
        const query = `DELETE FROM ${this.tableName} ${whereClause} RETURNING *`;
        const result = await pgPool.query(query, values);
        return { data: result.rows.map((record) => projectRow(record, this.selectClause)), error: null };
      }

      const values = [];
      const whereClause = buildWhereClause(this.filters, values);
      const query = `SELECT ${normalizeSelectClause(this.selectClause)} FROM ${this.tableName} ${whereClause} ${this.sortClause} ${this.limitClause} ${this.offsetClause}`;
      const result = await pgPool.query(query, values);
      return { data: result.rows.map((record) => projectRow(record, this.selectClause)), error: null };
    } catch (error) {
      return { data: null, error };
    }
  }
}

function createLocalSupabase() {
  return {
    from(tableName) {
      return new LocalQueryBuilder(tableName);
    },
    async rpc(functionName, parameters = {}) {
      if (!isPostgresConfigured() || !pgPool) {
        return { data: null, error: { message: 'PostgreSQL non configuré' } };
      }

      try {
        const values = Object.values(parameters);
        const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');
        const query = `SELECT * FROM ${functionName}(${placeholders})`;
        const result = await pgPool.query(query, values);
        return {
          data: result.rows.length === 1 && Object.keys(result.rows[0] || {}).length === 1
            ? Object.values(result.rows[0])[0]
            : result.rows,
          error: null
        };
      } catch (error) {
        return { data: null, error };
      }
    }
  };
}

let supabase = createLocalSupabase();

if (hasSupabaseConfig) {
  const { createClient } = await import('@supabase/supabase-js');
  supabase = createClient(supabaseUrl, supabaseKey);
}

export { supabase };