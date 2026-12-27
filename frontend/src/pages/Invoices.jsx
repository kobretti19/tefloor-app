import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

const STATUS_OPTIONS = ['', 'Entwurf', 'Gesendet', 'Bezahlt', 'Storniert'];
const TYPE_OPTIONS = ['', 'Rechnung', 'Offerte'];

function fmt(n) {
  return new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(n || 0);
}

const STATUS_META = {
  Entwurf:   { color: 'bg-gray-100 text-gray-600 border-gray-200',   icon: '✏️', label: 'Entwurf'   },
  Gesendet:  { color: 'bg-blue-50 text-blue-700 border-blue-200',    icon: '📤', label: 'Gesendet'  },
  Bezahlt:   { color: 'bg-green-50 text-green-700 border-green-200', icon: '✓',  label: 'Bezahlt'   },
  Storniert: { color: 'bg-red-50 text-red-600 border-red-200',       icon: '✕',  label: 'Storniert' },
};

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [filters, setFilters] = useState({ q: '', status: '', type: '' });
  const navigate = useNavigate();

  function load() {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.status) params.set('status', filters.status);
    if (filters.type) params.set('type', filters.type);
    api.get(`/invoices?${params}`).then(r => setInvoices(r.data));
  }

  useEffect(() => { load(); }, [filters]);

  async function deleteInv(id, num) {
    if (!confirm(`Rechnung ${num} wirklich löschen?`)) return;
    await api.delete(`/invoices/${id}`);
    load();
  }

  async function changeStatus(inv, newStatus) {
    setInvoices(list => list.map(i => i.id === inv.id ? { ...i, status: newStatus } : i));
    await api.put(`/invoices/${inv.id}`, { ...inv, status: newStatus });
  }

  return (
    <div className="space-y-3 sm:space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Rechnungen</h1>
        <Link to="/invoices/new" className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium">
          + Neue Rechnung
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow p-4 space-y-3">
        {/* Search */}
        <input
          type="text"
          placeholder="Suchen nach Kunde oder Nr…"
          value={filters.q}
          onChange={e => setFilters(f => ({ ...f, q: e.target.value }))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
        />

        {/* Status filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { val: '',          label: 'Alle' },
            { val: 'Entwurf',   label: '✏️ Entwurf' },
            { val: 'Gesendet',  label: '📤 Gesendet' },
            { val: 'Bezahlt',   label: '✓ Bezahlt' },
            { val: 'Storniert', label: '✕ Storniert' },
          ].map(({ val, label }) => (
            <button
              key={val}
              onClick={() => setFilters(f => ({ ...f, status: val }))}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                filters.status === val
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Type filter pills */}
        <div className="flex gap-1.5">
          {[
            { val: '',          label: 'Alle Typen' },
            { val: 'Rechnung',  label: 'Rechnung' },
            { val: 'Offerte',   label: 'Offerte' },
          ].map(({ val, label }) => (
            <button
              key={val}
              onClick={() => setFilters(f => ({ ...f, type: val }))}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                filters.type === val
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Nr.</th>
              <th className="px-4 py-3 text-left hidden sm:table-cell">Typ</th>
              <th className="px-4 py-3 text-left">Kunde</th>
              <th className="px-4 py-3 text-left hidden md:table-cell">Datum</th>
              <th className="px-4 py-3 text-right">Betrag</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 hidden sm:table-cell"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {invoices.map(inv => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link to={`/invoices/${inv.id}`} className="text-gray-800 hover:underline font-medium text-xs">
                    {inv.invoice_number}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">{inv.type}</td>
                <td className="px-4 py-3 font-medium">{inv.client_name}</td>
                <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{inv.date}</td>
                <td className="px-4 py-3 text-right font-medium">{fmt(inv.total)}</td>
                <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                  <select
                    value={inv.status}
                    onChange={e => changeStatus(inv, e.target.value)}
                    className={`px-2 py-1 rounded-full text-xs font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-gray-400 ${STATUS_META[inv.status]?.color || 'bg-gray-100 text-gray-600 border-gray-200'}`}
                  >
                    {Object.entries(STATUS_META).map(([key, m]) => (
                      <option key={key} value={key}>{m.icon} {m.label}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 hidden sm:table-cell">
                  <div className="flex gap-3 justify-end">
                    <button onClick={() => navigate(`/invoices/${inv.id}/edit`)} className="text-gray-400 hover:text-gray-800 text-xs">Bearbeiten</button>
                    <button onClick={() => deleteInv(inv.id, inv.invoice_number)} className="text-gray-400 hover:text-red-600 text-xs">Löschen</button>
                  </div>
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr><td colSpan={7} className="px-6 py-10 text-center text-gray-400">Keine Rechnungen gefunden</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
