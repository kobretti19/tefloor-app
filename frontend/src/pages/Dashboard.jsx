import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

function StatCard({ label, value, sub, color }) {
  return (
    <div className={`bg-white rounded-xl shadow p-6 border-l-4 ${color}`}>
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function fmt(n) {
  return new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(n || 0);
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    api.get('/invoices/stats').then(r => setStats(r.data));
    api.get('/invoices?').then(r => setRecent(r.data.slice(0, 8)));
  }, []);

  const statusColor = {
    Bezahlt: 'bg-green-100 text-green-700',
    Gesendet: 'bg-blue-100 text-blue-700',
    Entwurf: 'bg-gray-100 text-gray-600',
    Storniert: 'bg-red-100 text-red-600',
  };

  return (
    <div className="space-y-4 sm:space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link to="/invoices/new" className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors">
          + Neue Rechnung
        </Link>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Rechnungen gesamt" value={stats.total} color="border-gray-700" />
          <StatCard label="Bezahlt" value={stats.paid_count} sub={fmt(stats.paid_sum)} color="border-green-500" />
          <StatCard label="Offen" value={stats.open_count} sub={fmt(stats.open_sum)} color="border-yellow-500" />
          <StatCard label="Umsatz diesen Monat" value={fmt(stats.revenue_this_year)} color="border-purple-500" />
        </div>
      )}

      <div className="bg-white rounded-xl shadow">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h2 className="font-semibold">Letzte Rechnungen</h2>
          <Link to="/invoices" className="text-gray-800 text-sm hover:underline">Alle anzeigen</Link>
        </div>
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
            </tr>
          </thead>
          <tbody className="divide-y">
            {recent.map(inv => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link to={`/invoices/${inv.id}`} className="text-gray-800 hover:underline font-medium text-xs">
                    {inv.invoice_number}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">{inv.type}</td>
                <td className="px-4 py-3">{inv.client_name}</td>
                <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{inv.date}</td>
                <td className="px-4 py-3 text-right font-medium">{fmt(inv.total)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[inv.status] || 'bg-gray-100 text-gray-600'}`}>
                    {inv.status}
                  </span>
                </td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">Noch keine Rechnungen</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
