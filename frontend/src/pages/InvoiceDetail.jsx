import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import api from '../api';

function fmt(n) {
  return new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);
}

const statusColor = {
  Bezahlt: 'bg-green-100 text-green-700',
  Gesendet: 'bg-blue-100 text-blue-700',
  Entwurf: 'bg-gray-100 text-gray-600',
  Storniert: 'bg-red-100 text-red-600',
};

function PrintView({ inv, settings }) {
  if (!inv) return null;
  return (
    <div className="p-10 max-w-3xl mx-auto font-sans text-sm text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-start mb-10">
        <div>
          <h1 className="text-2xl font-bold text-brand-700">{settings.company_name || 'MS Domino'}</h1>
          <p className="text-gray-500 text-xs mt-1 whitespace-pre-line">
            {settings.company_address}{settings.company_postal_city ? `\n${settings.company_postal_city}` : ''}
          </p>
          {settings.company_phone && <p className="text-gray-500 text-xs">Tel: {settings.company_phone}</p>}
          {settings.company_email && <p className="text-gray-500 text-xs">{settings.company_email}</p>}
          {settings.company_uid && <p className="text-gray-500 text-xs">UID: {settings.company_uid}</p>}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-gray-700">{inv.type}</p>
          <p className="text-gray-500 text-xs mt-1">Nr. {inv.invoice_number}</p>
          <p className="text-gray-500 text-xs">Datum: {inv.date}</p>
          {inv.due_date && <p className="text-gray-500 text-xs">Fällig: {inv.due_date}</p>}
        </div>
      </div>

      {/* Client */}
      <div className="mb-10">
        <p className="font-semibold">{inv.client_name}</p>
        {inv.client_address && <p className="text-gray-600">{inv.client_address}</p>}
        {(inv.client_postal_code || inv.client_city) && (
          <p className="text-gray-600">{inv.client_postal_code} {inv.client_city}</p>
        )}
      </div>

      {/* Items */}
      <table className="w-full mb-6 text-sm">
        <thead>
          <tr className="border-b-2 border-gray-300">
            <th className="pb-2 text-left font-semibold">Beschreibung</th>
            <th className="pb-2 text-right font-semibold">Menge</th>
            <th className="pb-2 text-left font-semibold pl-2">Einh.</th>
            <th className="pb-2 text-right font-semibold">Einzelpreis</th>
            <th className="pb-2 text-right font-semibold">Betrag</th>
          </tr>
        </thead>
        <tbody>
          {(inv.items || []).map((item, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className="py-2">{item.description}</td>
              <td className="py-2 text-right">{item.quantity}</td>
              <td className="py-2 pl-2 text-gray-500">{item.unit}</td>
              <td className="py-2 text-right">CHF {fmt(item.unit_price)}</td>
              <td className="py-2 text-right font-medium">
                CHF {fmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mb-8">
        <div className="w-56 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-gray-500">Nettobetrag</span><span>CHF {fmt(inv.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">MwSt. {inv.vat_rate}%</span><span>CHF {fmt(inv.vat_amount)}</span></div>
          <div className="flex justify-between font-bold text-base border-t pt-2 mt-2">
            <span>Gesamtbetrag</span><span>CHF {fmt(inv.total)}</span>
          </div>
        </div>
      </div>

      {/* Payment / Notes */}
      {inv.payment_terms && <p className="text-gray-600 text-xs mb-1">Zahlungsbedingungen: {inv.payment_terms}</p>}
      {settings.company_iban && <p className="text-gray-600 text-xs mb-1">IBAN: {settings.company_iban}</p>}
      {inv.notes && <p className="text-gray-600 text-xs mt-3 whitespace-pre-line">{inv.notes}</p>}

      <div className="mt-12 text-center text-gray-400 text-xs">
        {settings.company_name} · {settings.company_address} · {settings.company_postal_city}
      </div>
    </div>
  );
}

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [inv, setInv] = useState(null);
  const [settings, setSettings] = useState({});
  const printRef = useRef();

  useEffect(() => {
    api.get(`/invoices/${id}`).then(r => setInv(r.data));
    api.get('/settings').then(r => setSettings(r.data));
  }, [id]);

  const handlePrint = useReactToPrint({ content: () => printRef.current });

  async function changeStatus(status) {
    await api.put(`/invoices/${id}`, { ...inv, status });
    setInv(i => ({ ...i, status }));
  }

  async function deleteInv() {
    if (!confirm('Rechnung wirklich löschen?')) return;
    await api.delete(`/invoices/${id}`);
    navigate('/invoices');
  }

  if (!inv) return <div className="text-gray-400 py-20 text-center">Laden…</div>;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex items-center gap-3 no-print">
        <Link to="/invoices" className="text-gray-500 hover:text-gray-700 text-sm">← Zurück</Link>
        <span className="text-gray-300">|</span>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor[inv.status] || 'bg-gray-100 text-gray-600'}`}>{inv.status}</span>
        <div className="ml-auto flex gap-2">
          <select
            value={inv.status}
            onChange={e => changeStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option>Entwurf</option>
            <option>Gesendet</option>
            <option>Bezahlt</option>
            <option>Storniert</option>
          </select>
          <button onClick={handlePrint} className="border border-gray-300 px-4 py-1.5 rounded-lg text-sm hover:bg-gray-50">
            Drucken / PDF
          </button>
          <Link to={`/invoices/${id}/edit`} className="bg-brand-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-brand-700">
            Bearbeiten
          </Link>
          <button onClick={deleteInv} className="border border-red-200 text-red-600 px-4 py-1.5 rounded-lg text-sm hover:bg-red-50">
            Löschen
          </button>
        </div>
      </div>

      {/* Print content */}
      <div className="bg-white rounded-xl shadow no-print">
        <PrintView inv={inv} settings={settings} />
      </div>

      {/* Hidden print-only copy */}
      <div className="hidden">
        <div ref={printRef}>
          <PrintView inv={inv} settings={settings} />
        </div>
      </div>
    </div>
  );
}
