import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

function fmt(n) {
  return new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(n || 0);
}

const STATUS_DOT = {
  Entwurf:   'bg-gray-400',
  Gesendet:  'bg-blue-500',
  Bezahlt:   'bg-green-500',
  Storniert: 'bg-red-400',
};

const STATUS_FILTERS = ['Alle', 'Entwurf', 'Gesendet', 'Bezahlt', 'Storniert'];
const TYPE_FILTERS   = ['Alle', 'Rechnung', 'Offerte'];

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

  const tabCls = (active) =>
    `pb-2 px-1 text-sm border-b-2 whitespace-nowrap transition-colors ${
      active
        ? 'border-gray-800 text-gray-900 font-semibold'
        : 'border-transparent text-gray-500 hover:text-gray-700'
    }`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">Rechnungen</h1>
        <Link to="/invoices/new" className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 text-sm font-medium rounded">
          + Neue Rechnung
        </Link>
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-gray-200 rounded shadow-sm">
        {/* Search */}
        <div className="px-4 pt-3 pb-2 border-b border-gray-100">
          <input
            type="text"
            placeholder="Suchen nach Kunde oder Rechnungs-Nr."
            value={filters.q}
            onChange={e => setFilters(f => ({ ...f, q: e.target.value }))}
            className="w-full text-sm text-gray-800 placeholder-gray-400 focus:outline-none"
          />
        </div>

        {/* Status tabs */}
        <div className="px-4 flex gap-4 overflow-x-auto border-b border-gray-100">
          {STATUS_FILTERS.map(s => (
            <button
              key={s}
              onClick={() => setFilters(f => ({ ...f, status: s === 'Alle' ? '' : s }))}
              className={tabCls(filters.status === (s === 'Alle' ? '' : s))}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Type tabs */}
        <div className="px-4 flex gap-4">
          {TYPE_FILTERS.map(t => (
            <button
              key={t}
              onClick={() => setFilters(f => ({ ...f, type: t === 'Alle' ? '' : t }))}
              className={tabCls(filters.type === (t === 'Alle' ? '' : t))}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3 text-left font-medium">Nr.</th>
                <th className="px-4 py-3 text-left font-medium hidden sm:table-cell">Typ</th>
                <th className="px-4 py-3 text-left font-medium">Kunde</th>
                <th className="px-4 py-3 text-left font-medium hidden md:table-cell">Datum</th>
                <th className="px-4 py-3 text-right font-medium">Betrag</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 hidden sm:table-cell"></th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv, idx) => (
                <tr
                  key={inv.id}
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                  className={`border-b border-gray-100 hover:bg-blue-50/40 cursor-pointer ${idx % 2 === 0 ? '' : 'bg-gray-50/40'}`}
                >
                  <td className="px-4 py-3">
                    <Link to={`/invoices/${inv.id}`} className="text-gray-800 hover:underline font-medium text-xs">
                      {inv.invoice_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">{inv.type}</td>
                  <td className="px-4 py-3 text-gray-800 font-medium">{inv.client_name}</td>
                  <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{inv.date}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-800">{fmt(inv.total)}</td>
                  <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_DOT[inv.status] || 'bg-gray-400'}`}></span>
                      <select
                        value={inv.status}
                        onChange={e => changeStatus(inv, e.target.value)}
                        className="text-xs text-gray-700 bg-transparent border-0 cursor-pointer focus:outline-none pr-1 -ml-0.5"
                      >
                        <option value="Entwurf">Entwurf</option>
                        <option value="Gesendet">Gesendet</option>
                        <option value="Bezahlt">Bezahlt</option>
                        <option value="Storniert">Storniert</option>
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell" onClick={e => e.stopPropagation()}>
                    <div className="flex gap-3 justify-end">
                      <button onClick={() => navigate(`/invoices/${inv.id}/edit`)} className="text-gray-400 hover:text-gray-700 text-xs">Bearbeiten</button>
                      <button onClick={() => deleteInv(inv.id, inv.invoice_number)} className="text-gray-400 hover:text-red-600 text-xs">Löschen</button>
                    </div>
                  </td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-400 text-sm">
                    Keine Einträge gefunden
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
