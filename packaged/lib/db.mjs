import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@libsql/client';
import pg from 'pg';
import { ORDER_TTL_MS } from './config.mjs';
import { randomSecret } from './tokens.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

function now() {
  return Date.now();
}

async function initSqliteLike(client) {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      stripe_session_id TEXT,
      payment_intent_id TEXT,
      customer_email TEXT,
      rows_json TEXT,
      csv_output TEXT,
      pdf_output TEXT,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      refunded INTEGER NOT NULL DEFAULT 0
    )
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS webhook_events (
      id TEXT PRIMARY KEY,
      processed_at INTEGER NOT NULL
    )
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS app_kv (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
}

async function initPostgres(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      stripe_session_id TEXT,
      payment_intent_id TEXT,
      customer_email TEXT,
      rows_json TEXT,
      csv_output TEXT,
      pdf_output TEXT,
      created_at BIGINT NOT NULL,
      expires_at BIGINT NOT NULL,
      refunded INTEGER NOT NULL DEFAULT 0
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS webhook_events (
      id TEXT PRIMARY KEY,
      processed_at BIGINT NOT NULL
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_kv (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
}

export async function createStore(options = {}) {
  const tursoUrl = (options.tursoUrl ?? process.env.TURSO_DATABASE_URL ?? '').trim();
  const databaseUrl = (options.databaseUrl ?? process.env.DATABASE_URL ?? '').trim();
  const sqlitePath = options.sqlitePath || path.join(DATA_DIR, 'ledgerflow.db');

  if (tursoUrl) {
    const client = createClient({
      url: tursoUrl,
      authToken: (options.tursoToken ?? process.env.TURSO_AUTH_TOKEN ?? '').trim() || undefined,
    });
    await initSqliteLike(client);
    return wrapLibsql(client, 'turso');
  }

  if (databaseUrl) {
    const pool = new pg.Pool({ connectionString: databaseUrl, max: 5 });
    await initPostgres(pool);
    return wrapPostgres(pool);
  }

  fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
  const client = createClient({ url: `file:${sqlitePath}` });
  await initSqliteLike(client);
  return wrapLibsql(client, 'sqlite');
}

function wrapLibsql(client, kind) {
  return {
    kind,
    async cleanupExpired() {
      const cutoff = now();
      await client.execute({ sql: 'DELETE FROM orders WHERE expires_at < ?', args: [cutoff] });
      await client.execute({
        sql: 'DELETE FROM webhook_events WHERE processed_at < ?',
        args: [cutoff - ORDER_TTL_MS],
      });
    },
    async getSecret(key) {
      const result = await client.execute({ sql: 'SELECT value FROM app_kv WHERE key = ?', args: [key] });
      return result.rows[0]?.value || null;
    },
    async setSecret(key, value) {
      await client.execute({
        sql: 'INSERT INTO app_kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        args: [key, value],
      });
    },
    async createOrder(order) {
      await client.execute({
        sql: `INSERT INTO orders (id, status, stripe_session_id, payment_intent_id, customer_email, rows_json, csv_output, pdf_output, created_at, expires_at, refunded)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          order.id,
          order.status,
          order.stripeSessionId || null,
          order.paymentIntentId || null,
          order.customerEmail || null,
          order.rowsJson || null,
          order.csvOutput || null,
          order.pdfOutput || null,
          order.createdAt,
          order.expiresAt,
          order.refunded ? 1 : 0,
        ],
      });
    },
    async updateOrder(id, patch) {
      const current = await this.getOrder(id);
      if (!current) return null;
      const next = { ...current, ...patch };
      await client.execute({
        sql: `UPDATE orders SET status = ?, stripe_session_id = ?, payment_intent_id = ?, customer_email = ?, rows_json = ?, csv_output = ?, pdf_output = ?, expires_at = ?, refunded = ? WHERE id = ?`,
        args: [
          next.status,
          next.stripeSessionId || null,
          next.paymentIntentId || null,
          next.customerEmail || null,
          next.rowsJson || null,
          next.csvOutput || null,
          next.pdfOutput || null,
          next.expiresAt,
          next.refunded ? 1 : 0,
          id,
        ],
      });
      return this.getOrder(id);
    },
    async getOrder(id) {
      const result = await client.execute({ sql: 'SELECT * FROM orders WHERE id = ?', args: [id] });
      return mapOrder(result.rows[0]);
    },
    async getOrderBySession(sessionId) {
      const result = await client.execute({
        sql: 'SELECT * FROM orders WHERE stripe_session_id = ?',
        args: [sessionId],
      });
      return mapOrder(result.rows[0]);
    },
    async getOrderByPaymentIntent(paymentIntentId) {
      const result = await client.execute({
        sql: 'SELECT * FROM orders WHERE payment_intent_id = ?',
        args: [paymentIntentId],
      });
      return mapOrder(result.rows[0]);
    },
    async rememberEvent(eventId) {
      try {
        await client.execute({
          sql: 'INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)',
          args: [eventId, now()],
        });
        return true;
      } catch (error) {
        if (String(error.message || '').toLowerCase().includes('unique') || String(error.code) === 'SQLITE_CONSTRAINT') {
          return false;
        }
        const existing = await client.execute({ sql: 'SELECT id FROM webhook_events WHERE id = ?', args: [eventId] });
        if (existing.rows[0]) return false;
        throw error;
      }
    },
    async close() {
      client.close();
    },
  };
}

function wrapPostgres(pool) {
  return {
    kind: 'postgres',
    async cleanupExpired() {
      const cutoff = now();
      await pool.query('DELETE FROM orders WHERE expires_at < $1', [cutoff]);
      await pool.query('DELETE FROM webhook_events WHERE processed_at < $1', [cutoff - ORDER_TTL_MS]);
    },
    async getSecret(key) {
      const result = await pool.query('SELECT value FROM app_kv WHERE key = $1', [key]);
      return result.rows[0]?.value || null;
    },
    async setSecret(key, value) {
      await pool.query(
        'INSERT INTO app_kv (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
        [key, value],
      );
    },
    async createOrder(order) {
      await pool.query(
        `INSERT INTO orders (id, status, stripe_session_id, payment_intent_id, customer_email, rows_json, csv_output, pdf_output, created_at, expires_at, refunded)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          order.id,
          order.status,
          order.stripeSessionId || null,
          order.paymentIntentId || null,
          order.customerEmail || null,
          order.rowsJson || null,
          order.csvOutput || null,
          order.pdfOutput || null,
          order.createdAt,
          order.expiresAt,
          order.refunded ? 1 : 0,
        ],
      );
    },
    async updateOrder(id, patch) {
      const current = await this.getOrder(id);
      if (!current) return null;
      const next = { ...current, ...patch };
      await pool.query(
        `UPDATE orders SET status = $1, stripe_session_id = $2, payment_intent_id = $3, customer_email = $4, rows_json = $5, csv_output = $6, pdf_output = $7, expires_at = $8, refunded = $9 WHERE id = $10`,
        [
          next.status,
          next.stripeSessionId || null,
          next.paymentIntentId || null,
          next.customerEmail || null,
          next.rowsJson || null,
          next.csvOutput || null,
          next.pdfOutput || null,
          next.expiresAt,
          next.refunded ? 1 : 0,
          id,
        ],
      );
      return this.getOrder(id);
    },
    async getOrder(id) {
      const result = await pool.query('SELECT * FROM orders WHERE id = $1', [id]);
      return mapOrder(result.rows[0]);
    },
    async getOrderBySession(sessionId) {
      const result = await pool.query('SELECT * FROM orders WHERE stripe_session_id = $1', [sessionId]);
      return mapOrder(result.rows[0]);
    },
    async getOrderByPaymentIntent(paymentIntentId) {
      const result = await pool.query('SELECT * FROM orders WHERE payment_intent_id = $1', [paymentIntentId]);
      return mapOrder(result.rows[0]);
    },
    async rememberEvent(eventId) {
      try {
        await pool.query('INSERT INTO webhook_events (id, processed_at) VALUES ($1, $2)', [eventId, now()]);
        return true;
      } catch (error) {
        if (error.code === '23505') return false;
        throw error;
      }
    },
    async close() {
      await pool.end();
    },
  };
}

function mapOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    stripeSessionId: row.stripe_session_id,
    paymentIntentId: row.payment_intent_id,
    customerEmail: row.customer_email,
    rowsJson: row.rows_json,
    csvOutput: row.csv_output,
    pdfOutput: row.pdf_output,
    createdAt: Number(row.created_at),
    expiresAt: Number(row.expires_at),
    refunded: Boolean(Number(row.refunded)),
  };
}

export async function getDownloadSecret(store) {
  const fromEnv = (process.env.DOWNLOAD_TOKEN_SECRET || '').trim();
  if (fromEnv) return fromEnv;
  const existing = await store.getSecret('DOWNLOAD_TOKEN_SECRET');
  if (existing) return existing;
  const generated = randomSecret();
  await store.setSecret('DOWNLOAD_TOKEN_SECRET', generated);
  return generated;
}
