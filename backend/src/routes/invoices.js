const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

router.use(auth);

function nextInvoiceNumber() {
  const prefix = db.prepare("SELECT value FROM settings WHERE key = 'invoice_prefix'").get()?.value || 'RG';
  const next = parseInt(db.prepare("SELECT value FROM settings WHERE key = 'next_invoice_number'").get()?.value || '1');
  const year = new Date().getFullYear();
  db.prepare("UPDATE settings SET value = ? WHERE key = 'next_invoice_number'").run(String(next + 1));
  return `${prefix}-${year}-${String(next).padStart(4, '0')}`;
}

router.get('/', (req, res) => {
  const { q, status, type, client_id } = req.query;
  let sql = 'SELECT * FROM invoices WHERE 1=1';
  const params = [];
  if (q) { sql += ' AND (client_name LIKE ? OR invoice_number LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (type) { sql += ' AND type = ?'; params.push(type); }
  if (client_id) { sql += ' AND client_id = ?'; params.push(client_id); }
  sql += ' ORDER BY date DESC, id DESC';
  const rows = db.prepare(sql).all(...params);
  rows.forEach(r => { try { r.items = JSON.parse(r.items); } catch { r.items = []; } });
  res.json(rows);
});

router.get('/stats', (req, res) => {
  const total = db.prepare("SELECT COUNT(*) as c FROM invoices").get().c;
  const paid = db.prepare("SELECT COUNT(*) as c, COALESCE(SUM(total),0) as s FROM invoices WHERE status = 'Bezahlt'").get();
  const open = db.prepare("SELECT COUNT(*) as c, COALESCE(SUM(total),0) as s FROM invoices WHERE status IN ('Gesendet','Entwurf')").get();
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const revenue = db.prepare(`SELECT COALESCE(SUM(total),0) as s FROM invoices WHERE status = 'Bezahlt' AND date LIKE ?`).get(`${thisMonth}%`);
  res.json({ total, paid_count: paid.c, paid_sum: paid.s, open_count: open.c, open_sum: open.s, revenue_this_year: revenue.s });
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Nicht gefunden' });
  try { row.items = JSON.parse(row.items); } catch { row.items = []; }
  res.json(row);
});

router.post('/', (req, res) => {
  const {
    type = 'Rechnung', client_id, client_name, client_address, client_postal_code, client_city,
    date, due_date, items = [], notes, payment_terms, status = 'Entwurf',
    subtotal = 0, vat_rate = 8.1, vat_amount = 0, total = 0, object_description = '', rabatt = 0
  } = req.body;

  if (!client_name || !date) return res.status(400).json({ error: 'Kundenname und Datum erforderlich' });

  const invoice_number = req.body.invoice_number || nextInvoiceNumber();
  const result = db.prepare(`
    INSERT INTO invoices
      (invoice_number, type, client_id, client_name, client_address, client_postal_code, client_city,
       date, due_date, items, notes, payment_terms, status, subtotal, vat_rate, vat_amount, total, object_description, rabatt)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    invoice_number, type, client_id || null, client_name, client_address || '', client_postal_code || '', client_city || '',
    date, due_date || null, JSON.stringify(items), notes || '', payment_terms || '30 Tage netto',
    status, subtotal, vat_rate, vat_amount, total, object_description, rabatt || 0
  );
  res.status(201).json({ id: result.lastInsertRowid, invoice_number });
});

router.put('/:id', (req, res) => {
  const {
    type, client_id, client_name, client_address, client_postal_code, client_city,
    date, due_date, items, notes, payment_terms, status,
    subtotal, vat_rate, vat_amount, total, object_description = '', rabatt = 0
  } = req.body;
  db.prepare(`
    UPDATE invoices SET
      type=?, client_id=?, client_name=?, client_address=?, client_postal_code=?, client_city=?,
      date=?, due_date=?, items=?, notes=?, payment_terms=?, status=?,
      subtotal=?, vat_rate=?, vat_amount=?, total=?, object_description=?, rabatt=?, updated_at=datetime('now')
    WHERE id=?
  `).run(
    type, client_id || null, client_name, client_address, client_postal_code, client_city,
    date, due_date, JSON.stringify(items || []), notes, payment_terms, status,
    subtotal, vat_rate, vat_amount, total, object_description, rabatt || 0, req.params.id
  );
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM invoices WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
