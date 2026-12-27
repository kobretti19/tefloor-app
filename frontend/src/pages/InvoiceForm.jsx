import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';

const UNITS = ['m²', 'm', 'lm', 'h', 'Stk', 'Pauschal', '%', 'kg', 'custom'];
const CATEGORIES = ['In Regie', 'Pauschal', 'Material', 'Neuverlegung', 'Reparatur', 'Bestehende Parkett', 'Sonstiges'];
const EMPTY_ITEM = { description: '', quantity: 1, unit: 'm²', unit_price: 0, category: 'In Regie', custom_unit: '' };

function calcTotals(items, vatRate, rabatt = 0) {
  const subtotal = items.reduce((s, i) => s + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0), 0);
  const rabattAmount = subtotal * ((parseFloat(rabatt) || 0) / 100);
  const afterRabatt = subtotal - rabattAmount;
  const vatAmount = afterRabatt * (vatRate / 100);
  return { subtotal, rabattAmount, afterRabatt, vatAmount, total: afterRabatt + vatAmount };
}

export default function InvoiceForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [showProductPicker, setShowProductPicker] = useState(null); // item index or null
  const [form, setForm] = useState({
    type: 'Rechnung',
    client_id: '',
    client_name: '',
    client_address: '',
    client_postal_code: '',
    client_city: '',
    date: new Date().toISOString().slice(0, 10),
    due_date: '',
    payment_terms: '30 Tage netto',
    status: 'Entwurf',
    notes: '',
    vat_rate: 8.1,
    rabatt: 0,
    object_description: '',
    items: [{ ...EMPTY_ITEM }],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedToast, setSavedToast] = useState('');

  useEffect(() => {
    api.get('/clients').then(r => setClients(r.data));
    api.get('/products').then(r => setProducts(r.data));
    if (isEdit) {
      api.get(`/invoices/${id}`).then(r => {
        const items = r.data.items?.length ? r.data.items.map(it => ({
          ...EMPTY_ITEM, ...it,
          custom_unit: UNITS.includes(it.unit) ? '' : it.unit,
          unit: UNITS.includes(it.unit) ? it.unit : 'custom',
        })) : [{ ...EMPTY_ITEM }];
        setForm({ ...r.data, items });
      });
    }
  }, [id]);

  function setField(key, val) { setForm(f => ({ ...f, [key]: val })); }

  function selectClient(cid) {
    const c = clients.find(x => x.id === parseInt(cid));
    if (c) {
      setForm(f => ({ ...f, client_id: c.id, client_name: c.name, client_address: c.address, client_postal_code: c.postal_code, client_city: c.city }));
    } else {
      setField('client_id', '');
    }
  }

  function setItem(idx, key, val) {
    setForm(f => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [key]: val };
      return { ...f, items };
    });
  }

  function applyProduct(idx, product) {
    setForm(f => {
      const items = [...f.items];
      items[idx] = {
        ...items[idx],
        description: product.name + (product.description ? ` – ${product.description}` : ''),
        unit: UNITS.includes(product.unit) ? product.unit : 'custom',
        custom_unit: UNITS.includes(product.unit) ? '' : product.unit,
        unit_price: product.unit_price,
        category: product.category,
      };
      return { ...f, items };
    });
    setShowProductPicker(null);
  }

  async function saveItemToCatalog(item) {
    const unit = getUnit(item);
    if (!item.description) return;
    try {
      await api.post('/products', {
        name: item.description,
        description: '',
        unit: unit || 'm²',
        unit_price: parseFloat(item.unit_price) || 0,
        category: item.category || 'In Regie',
      });
      const r = await api.get('/products');
      setProducts(r.data);
      setSavedToast('Im Katalog gespeichert');
      setTimeout(() => setSavedToast(''), 2500);
    } catch {}
  }

  function addItem() { setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] })); }
  function removeItem(idx) {
    setForm(f => ({ ...f, items: f.items.length > 1 ? f.items.filter((_, i) => i !== idx) : f.items }));
  }

  const { subtotal, rabattAmount, afterRabatt, vatAmount, total } = calcTotals(form.items, form.vat_rate, form.rabatt);
  const fmt = n => new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

  function getUnit(item) {
    return item.unit === 'custom' ? (item.custom_unit || '') : item.unit;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const items = form.items.map(it => ({ ...it, unit: getUnit(it) }));
      const payload = { ...form, items, subtotal, vat_amount: vatAmount, total, rabatt: form.rabatt || 0 };
      if (isEdit) {
        await api.put(`/invoices/${id}`, payload);
        navigate(`/invoices/${id}`);
      } else {
        const { data } = await api.post('/invoices', payload);
        navigate(`/invoices/${data.id}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Fehler beim Speichern');
    } finally {
      setSaving(false);
    }
  }

  const cls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500';
  const smCls = 'w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gray-500';

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <h1 className="text-xl sm:text-2xl font-bold">{isEdit ? 'Rechnung bearbeiten' : 'Neue Rechnung'}</h1>
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Abbrechen</button>
          <button type="submit" disabled={saving} className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
            {saving ? 'Speichern…' : 'Speichern'}
          </button>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
      {savedToast && <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-2 rounded-lg shadow text-sm">{savedToast}</div>}

      {/* Header fields */}
      <div className="bg-white rounded-xl shadow p-6 grid grid-cols-2 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Typ</label>
          <select value={form.type} onChange={e => setField('type', e.target.value)} className={cls}>
            <option>Rechnung</option>
            <option>Offerte</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
          <select value={form.status} onChange={e => setField('status', e.target.value)} className={cls}>
            <option>Entwurf</option>
            <option>Gesendet</option>
            <option>Bezahlt</option>
            <option>Storniert</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">MwSt. (%)</label>
          <input type="number" step="0.1" value={form.vat_rate} onChange={e => setField('vat_rate', parseFloat(e.target.value))} className={cls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Datum</label>
          <input type="date" required value={form.date} onChange={e => setField('date', e.target.value)} className={cls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Fälligkeitsdatum</label>
          <input type="date" value={form.due_date || ''} onChange={e => setField('due_date', e.target.value)} className={cls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Zahlungsbedingungen</label>
          <input type="text" value={form.payment_terms} onChange={e => setField('payment_terms', e.target.value)} className={cls} />
        </div>
        <div className="col-span-2 md:col-span-3">
          <label className="block text-xs font-medium text-gray-500 mb-1">Objekt / Baustelle</label>
          <input type="text" value={form.object_description || ''} onChange={e => setField('object_description', e.target.value)}
            placeholder="z.B. Wohnung Musterstrasse 5, 8000 Zürich – Parkett EG"
            className={cls} />
        </div>
      </div>

      {/* Client */}
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Kunde</h2>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Aus Kundenliste wählen</label>
          <select value={form.client_id || ''} onChange={e => selectClient(e.target.value)} className={cls}>
            <option value="">— Manuell eingeben —</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name} {c.city ? `– ${c.city}` : ''}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-500 mb-1">Name *</label>
            <input required type="text" value={form.client_name} onChange={e => setField('client_name', e.target.value)} className={cls} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-500 mb-1">Adresse</label>
            <input type="text" value={form.client_address} onChange={e => setField('client_address', e.target.value)} className={cls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">PLZ</label>
            <input type="text" value={form.client_postal_code} onChange={e => setField('client_postal_code', e.target.value)} className={cls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Ort</label>
            <input type="text" value={form.client_city} onChange={e => setField('client_city', e.target.value)} className={cls} />
          </div>
        </div>
      </div>

      {/* Line items */}
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Positionen</h2>
        <div className="space-y-3">
          {form.items.map((item, idx) => {
            const lineTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0);
            return (
              <div key={idx} className="border border-gray-100 rounded-lg p-3 space-y-2 bg-gray-50">
                {/* Row 1: Category + Description */}
                <div className="flex gap-2">
                  <select
                    value={item.category || 'In Regie'}
                    onChange={e => setItem(idx, 'category', e.target.value)}
                    className="border border-gray-300 rounded px-2 py-1.5 text-xs font-medium text-gray-600 bg-white focus:outline-none focus:ring-1 focus:ring-gray-500 flex-shrink-0"
                  >
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <input
                    type="text"
                    value={item.description}
                    onChange={e => setItem(idx, 'description', e.target.value)}
                    placeholder="Beschreibung der Position"
                    className={`${smCls} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowProductPicker(showProductPicker === idx ? null : idx)}
                    className="text-xs border border-gray-300 bg-white rounded px-2 py-1.5 hover:bg-gray-100 flex-shrink-0 text-gray-500"
                    title="Produkt aus Katalog wählen"
                  >
                    📦
                  </button>
                  <button
                    type="button"
                    onClick={() => saveItemToCatalog(item)}
                    className="text-xs border border-gray-300 bg-white rounded px-2 py-1.5 hover:bg-gray-100 flex-shrink-0 text-gray-500"
                    title="Im Katalog speichern"
                  >
                    💾
                  </button>
                  <button type="button" onClick={() => removeItem(idx)} className="text-gray-300 hover:text-red-500 text-xl leading-none flex-shrink-0">×</button>
                </div>

                {/* Product picker dropdown */}
                {showProductPicker === idx && products.length > 0 && (
                  <div className="border border-gray-200 rounded bg-white shadow-md max-h-48 overflow-y-auto">
                    {CATEGORIES.filter(cat => products.some(p => p.category === cat)).map(cat => (
                      <div key={cat}>
                        <div className="px-3 py-1 text-xs font-semibold text-gray-400 bg-gray-50 uppercase tracking-wide">{cat}</div>
                        {products.filter(p => p.category === cat).map(p => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => applyProduct(idx, p)}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 flex justify-between items-center"
                          >
                            <span>{p.name}{p.description ? <span className="text-gray-400"> – {p.description}</span> : ''}</span>
                            <span className="text-gray-500 text-xs ml-2">{p.unit_price > 0 ? `CHF ${p.unit_price}/${p.unit}` : p.unit}</span>
                          </button>
                        ))}
                      </div>
                    ))}
                    {products.length === 0 && <p className="px-3 py-2 text-sm text-gray-400">Keine Produkte</p>}
                  </div>
                )}

                {/* Row 2: Quantity + Unit + Price + Total */}
                <div className="flex gap-2 items-center">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-400 mb-0.5">Menge</label>
                    <input type="number" step="0.01" value={item.quantity}
                      onChange={e => setItem(idx, 'quantity', e.target.value)}
                      className={`${smCls} text-right`} />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-400 mb-0.5">Einheit</label>
                    <select
                      value={item.unit}
                      onChange={e => setItem(idx, 'unit', e.target.value)}
                      className={smCls}
                    >
                      {UNITS.map(u => <option key={u} value={u}>{u === 'custom' ? '— Manuell —' : u}</option>)}
                    </select>
                  </div>
                  {item.unit === 'custom' && (
                    <div className="flex-1">
                      <label className="block text-xs text-gray-400 mb-0.5">Einh. Text</label>
                      <input type="text" value={item.custom_unit || ''}
                        onChange={e => setItem(idx, 'custom_unit', e.target.value)}
                        placeholder="z.B. lfm"
                        className={smCls} />
                    </div>
                  )}
                  <div className="flex-1">
                    <label className="block text-xs text-gray-400 mb-0.5">Einzelpreis CHF</label>
                    <input type="number" step="0.01" value={item.unit_price}
                      onChange={e => setItem(idx, 'unit_price', e.target.value)}
                      className={`${smCls} text-right`} />
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <label className="block text-xs text-gray-400 mb-0.5">Total</label>
                    <span className="text-sm font-semibold text-gray-700">CHF {fmt(lineTotal)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button type="button" onClick={addItem} className="text-gray-800 text-sm hover:underline">
          + Position hinzufügen
        </button>

        {/* Rabatt row */}
        <div className="flex items-center gap-3 pt-2 border-t">
          <span className="text-sm font-medium text-gray-600 w-24 shrink-0">Rabatt</span>
          <input
            type="number" step="0.1" min="0" max="100"
            value={form.rabatt || 0}
            onChange={e => setField('rabatt', parseFloat(e.target.value) || 0)}
            className="w-20 border border-gray-300 rounded px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-1 focus:ring-gray-500"
          />
          <span className="text-sm text-gray-500">%</span>
          {(parseFloat(form.rabatt) || 0) > 0 && (
            <span className="text-sm text-red-600 font-medium">− CHF {fmt(rabattAmount)}</span>
          )}
        </div>

        {/* Totals */}
        <div className="border-t pt-4 ml-auto max-w-xs space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Nettobetrag</span>
            <span className="font-medium">CHF {fmt(subtotal)}</span>
          </div>
          {(parseFloat(form.rabatt) || 0) > 0 && (
            <>
              <div className="flex justify-between text-red-600">
                <span>Rabatt {form.rabatt}%</span>
                <span className="font-medium">− CHF {fmt(rabattAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Zwischensumme</span>
                <span className="font-medium">CHF {fmt(afterRabatt)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between">
            <span className="text-gray-500">MwSt. {form.vat_rate}%</span>
            <span className="font-medium">CHF {fmt(vatAmount)}</span>
          </div>
          <div className="flex justify-between text-base font-bold border-t pt-2">
            <span>Gesamtbetrag</span>
            <span>CHF {fmt(total)}</span>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="bg-white rounded-xl shadow p-6">
        <label className="block text-xs font-medium text-gray-500 mb-2">Bemerkungen</label>
        <textarea rows={3} value={form.notes || ''} onChange={e => setField('notes', e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
          placeholder="Zahlungsinfos, Hinweise…" />
      </div>

      <div className="flex justify-end gap-3 pb-8">
        <button type="button" onClick={() => navigate(-1)} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Abbrechen</button>
        <button type="submit" disabled={saving} className="bg-gray-800 hover:bg-gray-900 text-white px-6 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
          {saving ? 'Speichern…' : 'Speichern'}
        </button>
      </div>
    </form>
  );
}
