import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';

const EMPTY_ITEM = { description: '', quantity: 1, unit: 'm²', unit_price: 0 };

function calcTotals(items, vatRate) {
  const subtotal = items.reduce((s, i) => s + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0), 0);
  const vatAmount = subtotal * (vatRate / 100);
  return { subtotal, vatAmount, total: subtotal + vatAmount };
}

export default function InvoiceForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [clients, setClients] = useState([]);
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
    items: [{ ...EMPTY_ITEM }],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/clients').then(r => setClients(r.data));
    if (isEdit) {
      api.get(`/invoices/${id}`).then(r => setForm({ ...r.data, items: r.data.items?.length ? r.data.items : [{ ...EMPTY_ITEM }] }));
    }
  }, [id]);

  function setField(key, val) { setForm(f => ({ ...f, [key]: val })); }

  function selectClient(cid) {
    const c = clients.find(x => x.id === parseInt(cid));
    if (c) {
      setForm(f => ({
        ...f,
        client_id: c.id,
        client_name: c.name,
        client_address: c.address,
        client_postal_code: c.postal_code,
        client_city: c.city,
      }));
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

  function addItem() { setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] })); }
  function removeItem(idx) {
    setForm(f => ({ ...f, items: f.items.length > 1 ? f.items.filter((_, i) => i !== idx) : f.items }));
  }

  const { subtotal, vatAmount, total } = calcTotals(form.items, form.vat_rate);
  const fmt = n => new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { ...form, subtotal, vat_amount: vatAmount, total };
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <h1 className="text-xl sm:text-2xl font-bold">{isEdit ? 'Rechnung bearbeiten' : 'Neue Rechnung'}</h1>
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate(-1)} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">
            Abbrechen
          </button>
          <button type="submit" disabled={saving} className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
            {saving ? 'Speichern…' : 'Speichern'}
          </button>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Header fields */}
      <div className="bg-white rounded-xl shadow p-6 grid grid-cols-2 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Typ</label>
          <select value={form.type} onChange={e => setField('type', e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500">
            <option>Rechnung</option>
            <option>Offerte</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
          <select value={form.status} onChange={e => setField('status', e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500">
            <option>Entwurf</option>
            <option>Gesendet</option>
            <option>Bezahlt</option>
            <option>Storniert</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">MwSt. (%)</label>
          <input type="number" step="0.1" value={form.vat_rate} onChange={e => setField('vat_rate', parseFloat(e.target.value))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Datum</label>
          <input type="date" required value={form.date} onChange={e => setField('date', e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Fälligkeitsdatum</label>
          <input type="date" value={form.due_date || ''} onChange={e => setField('due_date', e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Zahlungsbedingungen</label>
          <input type="text" value={form.payment_terms} onChange={e => setField('payment_terms', e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
        </div>
      </div>

      {/* Client */}
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Kunde</h2>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Aus Kundenliste wählen</label>
          <select
            value={form.client_id || ''}
            onChange={e => selectClient(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            <option value="">— Manuell eingeben —</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name} {c.city ? `– ${c.city}` : ''}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-500 mb-1">Name *</label>
            <input required type="text" value={form.client_name} onChange={e => setField('client_name', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-500 mb-1">Adresse</label>
            <input type="text" value={form.client_address} onChange={e => setField('client_address', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">PLZ</label>
            <input type="text" value={form.client_postal_code} onChange={e => setField('client_postal_code', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Ort</label>
            <input type="text" value={form.client_city} onChange={e => setField('client_city', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
          </div>
        </div>
      </div>

      {/* Line items */}
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Positionen</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase border-b">
                <th className="pb-2 text-left font-medium w-1/2">Beschreibung</th>
                <th className="pb-2 text-right font-medium w-20">Menge</th>
                <th className="pb-2 text-left font-medium w-20 pl-2">Einh.</th>
                <th className="pb-2 text-right font-medium w-28">Einzelpreis</th>
                <th className="pb-2 text-right font-medium w-28">Total</th>
                <th className="pb-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {form.items.map((item, idx) => {
                const lineTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0);
                return (
                  <tr key={idx}>
                    <td className="py-2 pr-2">
                      <input type="text" value={item.description} onChange={e => setItem(idx, 'description', e.target.value)}
                        placeholder="Beschreibung"
                        className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gray-500" />
                    </td>
                    <td className="py-2 px-1">
                      <input type="number" step="0.01" value={item.quantity} onChange={e => setItem(idx, 'quantity', e.target.value)}
                        className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-1 focus:ring-gray-500" />
                    </td>
                    <td className="py-2 px-1">
                      <input type="text" value={item.unit} onChange={e => setItem(idx, 'unit', e.target.value)}
                        className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-gray-500" />
                    </td>
                    <td className="py-2 px-1">
                      <input type="number" step="0.01" value={item.unit_price} onChange={e => setItem(idx, 'unit_price', e.target.value)}
                        className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-1 focus:ring-gray-500" />
                    </td>
                    <td className="py-2 pl-1 text-right font-medium text-gray-700">
                      {fmt(lineTotal)}
                    </td>
                    <td className="py-2 pl-2">
                      <button type="button" onClick={() => removeItem(idx)}
                        className="text-gray-300 hover:text-red-500 text-lg leading-none">×</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={addItem} className="text-gray-800 text-sm hover:underline">
          + Position hinzufügen
        </button>

        {/* Totals */}
        <div className="border-t pt-4 ml-auto max-w-xs space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Nettobetrag</span>
            <span className="font-medium">CHF {fmt(subtotal)}</span>
          </div>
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
          placeholder="Zahlungsinfos, Bankverbindung, Hinweise…" />
      </div>

      <div className="flex justify-end gap-3 pb-8">
        <button type="button" onClick={() => navigate(-1)} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">
          Abbrechen
        </button>
        <button type="submit" disabled={saving} className="bg-gray-800 hover:bg-gray-900 text-white px-6 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
          {saving ? 'Speichern…' : 'Speichern'}
        </button>
      </div>
    </form>
  );
}
