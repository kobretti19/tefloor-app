const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

router.use(auth);

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY category, name').all());
});

router.post('/', (req, res) => {
  const { name, description = '', unit = 'm²', unit_price = 0, category = 'In Regie' } = req.body;
  if (!name) return res.status(400).json({ error: 'Name erforderlich' });
  const r = db.prepare('INSERT INTO products (name, description, unit, unit_price, category) VALUES (?,?,?,?,?)').run(name, description, unit, unit_price, category);
  res.status(201).json({ id: r.lastInsertRowid });
});

router.put('/:id', (req, res) => {
  const { name, description, unit, unit_price, category } = req.body;
  db.prepare('UPDATE products SET name=?, description=?, unit=?, unit_price=?, category=? WHERE id=?').run(name, description, unit, unit_price, category, req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
