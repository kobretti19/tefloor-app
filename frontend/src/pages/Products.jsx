import { useEffect, useState } from 'react';
import api from '../api';

const UNITS = ['m²', 'm', 'lm', 'h', 'Stk', 'Pauschal', '%', 'kg'];
const CATEGORIES = ['In Regie', 'Pauschal', 'Material', 'Neuverlegung', 'Reparatur', 'Bestehende Parkett', 'Sonstiges'];
const EMPTY = { name: '', description: '', unit: 'm²', unit_price: '', category: 'In Regie' };

const catColor = {
  'In Regie': 'bg-blue-50 text-blue-700',
  'Pauschal': 'bg-purple-50 text-purple-700',
  'Material': 'bg-orange-50 text-orange-700',
  'Neuverlegung': 'bg-green-50 text-green-700',
  'Reparatur': 'bg-yellow-50 text-yellow-700',
  'Bestehende Parkett': 'bg-amber-50 text-amber-700',
  'Sonstiges': 'bg-gray-50 text-gray-600',
};

const cls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  function load() { api.get('/products').then(r => setProducts(r.data)); }
  useEffect(load, []);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  function startEdit(p) {
    setForm({ name: p.name, description: p.description || '', unit: p.unit, unit_price: p.unit_price, category: p.category });
    setEditId(p.id);
    setShowForm(true);
  }

  function startNew() {
    setForm({ ...EMPTY });
    setEditId(null);
    setShowForm(true);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, unit_price: parseFloat(form.unit_price) || 0 };
    if (editId) {
      await api.put(`/products/${editId}`, payload);
    } else {
      await api.post('/products', payload);
    }
    setSaving(false);
    setShowForm(false);
    setEditId(null);
    load();
  }

  async function del(id, name) {
    if (!confirm(`«${name}» wirklich löschen?`)) return;
    await api.delete(`/products/${id}`);
    load();
  }

  const grouped = CATEGORIES.reduce((acc, cat) => {
    const items = products.filter(p => p.category === cat);
    if (items.length) acc[cat] = items;
    return acc;
  }, {});

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Produkte / Leistungen</h1>
        <button onClick={startNew} className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium">
          + Neues Produkt
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-xl shadow p-6 border-l-4 border-gray-700">
          <h2 className="font-semibold mb-4">{editId ? 'Produkt bearbeiten' : 'Neues Produkt'}</h2>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Name *</label>
                <input required type="text" value={form.name} onChange={e => set('name', e.target.value)} className={cls} placeholder="z.B. Parkett verlegen" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Kategorie</label>
                <select value={form.category} onChange={e => set('category', e.target.value)} className={cls}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Einheit</label>
                <select value={form.unit} onChange={e => set('unit', e.target.value)} className={cls}>
                  {UNITS.map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Standardpreis CHF</label>
                <input type="number" step="0.01" value={form.unit_price} onChange={e => set('unit_price', e.target.value)} className={cls} placeholder="0.00" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">Beschreibung (optional)</label>
                <input type="text" value={form.description} onChange={e => set('description', e.target.value)} className={cls} placeholder="z.B. inkl. Unterlage und Schienen" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
                {saving ? 'Speichern…' : 'Speichern'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Abbrechen</button>
            </div>
          </form>
        </div>
      )}

      {/* Product list grouped by category */}
      {Object.keys(grouped).length === 0 && !showForm && (
        <div className="bg-white rounded-xl shadow p-10 text-center text-gray-400">
          <p className="text-lg mb-2">Noch keine Produkte</p>
          <p className="text-sm">Erstelle Produkte und Leistungen, um sie schnell in Rechnungen einzufügen.</p>
        </div>
      )}

      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat} className="bg-white rounded-xl shadow overflow-hidden">
          <div className="px-6 py-3 border-b bg-gray-50 flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${catColor[cat] || 'bg-gray-100 text-gray-600'}`}>{cat}</span>
            <span className="text-xs text-gray-400">{items.length} Einträge</span>
          </div>
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-2 text-left">Name</th>
                <th className="px-4 py-2 text-left hidden sm:table-cell">Beschreibung</th>
                <th className="px-4 py-2 text-center">Einheit</th>
                <th className="px-4 py-2 text-right">Preis</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">{p.description}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{p.unit}</td>
                  <td className="px-4 py-3 text-right font-medium">{p.unit_price > 0 ? `CHF ${new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2 }).format(p.unit_price)}` : '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 justify-end">
                      <button onClick={() => startEdit(p)} className="text-gray-400 hover:text-gray-800 text-xs">Bearbeiten</button>
                      <button onClick={() => del(p.id, p.name)} className="text-gray-400 hover:text-red-600 text-xs">Löschen</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
