const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/mira.db');

const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    unit TEXT DEFAULT 'm²',
    unit_price REAL DEFAULT 0,
    category TEXT DEFAULT 'In Regie',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT,
    postal_code TEXT,
    city TEXT,
    country TEXT DEFAULT 'Schweiz',
    email TEXT,
    phone TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL DEFAULT 'Rechnung',
    client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    client_name TEXT NOT NULL,
    client_address TEXT,
    client_postal_code TEXT,
    client_city TEXT,
    date TEXT NOT NULL,
    due_date TEXT,
    items TEXT NOT NULL DEFAULT '[]',
    notes TEXT,
    payment_terms TEXT DEFAULT '30 Tage netto',
    status TEXT NOT NULL DEFAULT 'Entwurf',
    subtotal REAL DEFAULT 0,
    vat_rate REAL DEFAULT 8.1,
    vat_amount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get();
if (userCount.c === 0) {
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run('admin', hash);
}

const defaults = {
  company_name: 'Tefloor GmbH',
  company_address: '',
  company_postal_city: '',
  company_phone: '',
  company_email: '',
  company_iban: '',
  company_uid: '',
  invoice_prefix: 'RG',
  next_invoice_number: '1',
};
const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(defaults)) {
  insertSetting.run(k, v);
}

try { db.exec("ALTER TABLE invoices ADD COLUMN object_description TEXT DEFAULT ''"); } catch {}
try { db.exec("ALTER TABLE invoices ADD COLUMN rabatt REAL DEFAULT 0"); } catch {}

module.exports = db;
