const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const config = require('../config');

let isPostgres = false;
let pgPool = null;
let sqliteDb = null;

if (config.databaseUrl && (config.databaseUrl.startsWith('postgres://') || config.databaseUrl.startsWith('postgresql://'))) {
  isPostgres = true;
  const { Pool } = require('pg');
  pgPool = new Pool({
    connectionString: config.databaseUrl,
    ssl: (config.databaseUrl.includes('sslmode=require') || process.env.PG_SSL === 'true') ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  pgPool.on('error', (err) => {
    console.error('[Database:Postgres] Unexpected client pool error:', err.message);
  });
} else {
  // SQLite Fallback (Local & CI)
  const { DatabaseSync } = require('node:sqlite');
  const dbDir = path.dirname(config.dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  sqliteDb = new DatabaseSync(config.dbPath);
}

// Unified async Query Interface
async function query(sql, params = []) {
  if (isPostgres) {
    const res = await pgPool.query(sql, params);
    return { rows: res.rows, rowCount: res.rowCount };
  } else {
    // Translate Postgres-style $1, $2 to SQLite ? placeholders if needed
    const sqliteSql = sql.replace(/\$(\d+)/g, '?');
    const stmt = sqliteDb.prepare(sqliteSql);
    if (/^\s*(SELECT|PRAGMA)/i.test(sqliteSql)) {
      const rows = stmt.all(...params);
      return { rows, rowCount: rows.length };
    } else {
      const info = stmt.run(...params);
      return { rows: [], rowCount: info.changes || 0 };
    }
  }
}

async function get(sql, params = []) {
  const result = await query(sql, params);
  return result.rows[0] || null;
}

async function all(sql, params = []) {
  const result = await query(sql, params);
  return result.rows;
}

async function run(sql, params = []) {
  return await query(sql, params);
}

async function initDb() {
  if (isPostgres) {
    console.log('[Database] Initializing PostgreSQL schema...');
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS inquiries (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        company VARCHAR(255),
        stage VARCHAR(100),
        problem VARCHAR(255),
        details TEXT,
        status VARCHAR(50) DEFAULT 'NEW',
        lead_score INTEGER DEFAULT 0,
        notes TEXT,
        ip_address VARCHAR(100),
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS consultation_requests (
        id VARCHAR(64) PRIMARY KEY,
        client_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        company_name VARCHAR(255),
        domain VARCHAR(100),
        pain_points TEXT,
        budget VARCHAR(100),
        plan_json TEXT,
        created_at TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id VARCHAR(64) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS workflow_audits (
        id VARCHAR(64) PRIMARY KEY,
        workflow_name VARCHAR(100) NOT NULL,
        status VARCHAR(50) NOT NULL,
        input_data TEXT,
        output_data TEXT,
        execution_time_ms INTEGER,
        created_at TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admin_users (
        id VARCHAR(64) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'admin',
        created_at TIMESTAMPTZ NOT NULL
      );
    `);

    // Seed admin if none exists
    const adminCheck = await pgPool.query('SELECT id FROM admin_users WHERE email = $1', [config.adminEmail]);
    if (adminCheck.rowCount === 0 && config.adminInitialPassword) {
      const salt = bcrypt.genSaltSync(12);
      const hash = bcrypt.hashSync(config.adminInitialPassword, salt);
      await pgPool.query(`
        INSERT INTO admin_users (id, email, password_hash, role, created_at)
        VALUES ($1, $2, $3, $4, NOW())
      `, ['admin-root-01', config.adminEmail, hash, 'superadmin']);
      console.log(`[Database] Initial admin user created: ${config.adminEmail}`);
    }
    console.log('[Database] PostgreSQL tables verified.');
  } else {
    // SQLite Engine
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS inquiries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        company TEXT,
        stage TEXT,
        problem TEXT,
        details TEXT,
        status TEXT DEFAULT 'NEW',
        lead_score INTEGER DEFAULT 0,
        notes TEXT,
        ip_address TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS consultation_requests (
        id TEXT PRIMARY KEY,
        client_name TEXT NOT NULL,
        email TEXT NOT NULL,
        company_name TEXT,
        domain TEXT,
        pain_points TEXT,
        budget TEXT,
        plan_json TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS workflow_audits (
        id TEXT PRIMARY KEY,
        workflow_name TEXT NOT NULL,
        status TEXT NOT NULL,
        input_data TEXT,
        output_data TEXT,
        execution_time_ms INTEGER,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        created_at TEXT NOT NULL
      );
    `);

    const adminCheck = sqliteDb.prepare('SELECT id FROM admin_users WHERE email = ?').get(config.adminEmail);
    if (!adminCheck && config.adminInitialPassword) {
      const salt = bcrypt.genSaltSync(12);
      const hash = bcrypt.hashSync(config.adminInitialPassword, salt);
      sqliteDb.prepare(`
        INSERT INTO admin_users (id, email, password_hash, role, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run('admin-root-01', config.adminEmail, hash, 'superadmin', new Date().toISOString());
      console.log(`[Database] Initial admin user seeded: ${config.adminEmail}`);
    }
    console.log(`[Database] SQLite Database verified at ${config.dbPath}`);
  }
}

async function healthCheck() {
  const start = Date.now();
  try {
    await query('SELECT 1 as alive');
    return {
      status: 'healthy',
      type: isPostgres ? 'PostgreSQL' : 'SQLite',
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      status: 'unhealthy',
      type: isPostgres ? 'PostgreSQL' : 'SQLite',
      error: err.message,
      latencyMs: Date.now() - start,
    };
  }
}

async function closeDb() {
  if (isPostgres && pgPool) {
    await pgPool.end();
  }
}

module.exports = {
  isPostgres,
  query,
  get,
  all,
  run,
  initDb,
  healthCheck,
  closeDb,
};
