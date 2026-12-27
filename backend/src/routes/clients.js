const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

router.use(auth);

router.get('/', (req, res) => {
  const q = req.query.q;
  let rows;
  if (q) {
    rows = db.prepare(`SELECT * FROM clients WHERE name LIKE ? OR city LIKE ? ORDER BY name`).all(`%${q}%`, `%${q}%`);
  } else {
    rows = db.prepare('SELECT * FROM clients ORDER BY name').all();
  }
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Nicht gefunden' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { name, address, postal_code, city, country, email, phone, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'Name erforderlich' });
  const result = db.prepare(
    `INSERT INTO clients (name, address, postal_code, city, country, email, phone, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(name, address || '', postal_code || '', city || '', country || 'Schweiz', email || '', phone || '', notes || '');
  res.status(201).json({ id: result.lastInsertRowid });
});

router.put('/:id', (req, res) => {
  const { name, address, postal_code, city, country, email, phone, notes } = req.body;
  db.prepare(
    `UPDATE clients SET name=?, address=?, postal_code=?, city=?, country=?, email=?, phone=?, notes=? WHERE id=?`
  ).run(name, address, postal_code, city, country || 'Schweiz', email, phone, notes, req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
