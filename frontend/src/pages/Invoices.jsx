import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

const STATUS_OPTIONS = ['', 'Entwurf', 'Gesendet', 'Bezahlt', 'Storniert'];
const TYPE_OPTIONS = ['', 'Rechnung', 'Offerte'];

function fmt(n) {
  return new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(n || 0);
}

const statusColor = {
  Bezahlt: 'bg-green-100 text-green-700',
  Gesendet: 'bg-blue-100 text-blue-700',
  Entwurf: 'bg-gray-100 text-gray-600',
  Storniert: 'bg-red-100 text-red-600',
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Rechnungen</h1>
        <Link to="/invoices/new" className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2 rounded-lg text-sm font-medium">
          + Neue Rechnung
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Suchen…"
          value={filters.q}
          onChange={e => setFilters(f => ({ ...f, q: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-[180px] focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <select
          value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s || 'Alle Status'}</option>)}
        </select>
        <select
          value={filters.type}
          onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {TYPE_OPTIONS.map(t => <option key={t} value={t}>{t || 'Alle Typen'}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3 text-left">Nr.</th>
              <th className="px-6 py-3 text-left">Typ</th>
              <th className="px-6 py-3 text-left">Kunde</th>
              <th className="px-6 py-3 text-left">Datum</th>
              <th className="px-6 py-3 text-right">Betrag</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {invoices.map(inv => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-6 py-3">
                  <Link to={`/invoices/${inv.id}`} className="text-brand-600 hover:underline font-medium">
                    {inv.invoice_number}
                  </Link>
                </td>
                <td className="px-6 py-3 text-gray-500">{inv.type}</td>
                <td className="px-6 py-3 font-medium">{inv.client_name}</td>
                <td className="px-6 py-3 text-gray-500">{inv.date}</td>
                <td className="px-6 py-3 text-right font-medium">{fmt(inv.total)}</td>
                <td className="px-6 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[inv.status] || 'bg-gray-100 text-gray-600'}`}>
                    {inv.status}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <div className="flex gap-3 justify-end">
                    <button onClick={() => navigate(`/invoices/${inv.id}/edit`)} className="text-gray-400 hover:text-brand-600 text-xs">Bearbeiten</button>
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
  );
}
