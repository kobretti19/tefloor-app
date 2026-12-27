import { useEffect, useState } from 'react';
import api from '../api';

const EMPTY = { name: '', address: '', postal_code: '', city: '', country: 'Schweiz', email: '', phone: '', notes: '' };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | {client}
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  function load() {
    api.get(`/clients${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(r => setClients(r.data));
  }
  useEffect(() => { load(); }, [q]);

  function startNew() { setForm(EMPTY); setEditing('new'); }
  function startEdit(c) { setForm({ ...c }); setEditing(c); }
  function cancel() { setEditing(null); }

  function setField(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing === 'new') {
        await api.post('/clients', form);
      } else {
        await api.put(`/clients/${editing.id}`, form);
      }
      setEditing(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function del(id, name) {
    if (!confirm(`Kunde "${name}" wirklich löschen?`)) return;
    await api.delete(`/clients/${id}`);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kunden</h1>
        <button onClick={startNew} className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium">
          + Neuer Kunde
        </button>
      </div>

      {/* Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl p-4 sm:p-8 w-full sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="font-bold text-lg mb-5">{editing === 'new' ? 'Neuer Kunde' : 'Kunde bearbeiten'}</h2>
            <form onSubmit={save} className="space-y-4">
              {[
                ['name', 'Name *', true],
                ['address', 'Adresse', false],
              ].map(([k, label, req]) => (
                <div key={k}>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                  <input required={req} type="text" value={form[k] || ''} onChange={e => setField(k, e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">PLZ</label>
                  <input type="text" value={form.postal_code || ''} onChange={e => setField('postal_code', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Ort</label>
                  <input type="text" value={form.city || ''} onChange={e => setField('city', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Telefon</label>
                  <input type="text" value={form.phone || ''} onChange={e => setField('phone', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">E-Mail</label>
                  <input type="email" value={form.email || ''} onChange={e => setField('email', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Notizen</label>
                <textarea rows={2} value={form.notes || ''} onChange={e => setField('notes', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={cancel} className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Abbrechen</button>
                <button type="submit" disabled={saving} className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
                  {saving ? 'Speichern…' : 'Speichern'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow p-4">
        <input type="text" placeholder="Suchen…" value={q} onChange={e => setQ(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full max-w-xs focus:outline-none focus:ring-2 focus:ring-gray-500" />
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left hidden sm:table-cell">Adresse</th>
              <th className="px-4 py-3 text-left hidden md:table-cell">Kontakt</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {clients.map(c => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">
                  <div>{c.name}</div>
                  <div className="text-xs text-gray-400 sm:hidden">{[c.postal_code, c.city].filter(Boolean).join(' ')}</div>
                </td>
                <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">{[c.address, c.postal_code, c.city].filter(Boolean).join(', ')}</td>
                <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{c.phone}{c.phone && c.email ? ' · ' : ''}{c.email}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-3 justify-end">
                    <button onClick={() => startEdit(c)} className="text-gray-400 hover:text-gray-800 text-xs">Bearbeiten</button>
                    <button onClick={() => del(c.id, c.name)} className="text-gray-400 hover:text-red-600 text-xs">Löschen</button>
                  </div>
                </td>
              </tr>
            ))}
            {clients.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-gray-400">Keine Kunden gefunden</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
