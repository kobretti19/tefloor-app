import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import { QRCodeSVG } from 'qrcode.react';
import api from '../api';
import logo from '../logo';

function fmt(n) {
  return new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);
}

function formatIBAN(iban) {
  return (iban || '').replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
}

const statusColor = {
  Bezahlt: 'bg-green-100 text-green-700',
  Gesendet: 'bg-blue-100 text-blue-700',
  Entwurf: 'bg-gray-100 text-gray-600',
  Storniert: 'bg-red-100 text-red-600',
};

function buildQRPayload(inv, settings) {
  const iban = (settings.company_iban || '').replace(/\s/g, '');
  if (!iban) return null;

  const debtorPostalCity = [inv.client_postal_code, inv.client_city].filter(Boolean).join(' ');
  const hasDebtor = !!(inv.client_name);

  const lines = [
    'SPC',
    '0200',
    '1',
    iban,
    'K',
    settings.company_name || '',
    settings.company_address || '',
    settings.company_postal_city || '',
    '',
    '',
    'CH',
    // Ultimate creditor (7 empty lines)
    '', '', '', '', '', '', '',
    inv.total ? parseFloat(inv.total).toFixed(2) : '',
    'CHF',
    hasDebtor ? 'K' : '',
    inv.client_name || '',
    inv.client_address || '',
    debtorPostalCity,
    '',
    '',
    hasDebtor ? 'CH' : '',
    'NON',
    '',
    `Rechnung ${inv.invoice_number}`,
    'EPD',
  ];
  return lines.join('\n');
}

function SwissCross({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7">
      <rect width="7" height="7" fill="white" />
      <rect x="2" y="0.6" width="3" height="5.8" fill="#FF0000" rx="0.2" />
      <rect x="0.6" y="2" width="5.8" height="3" fill="#FF0000" rx="0.2" />
    </svg>
  );
}

function SwissQRBill({ inv, settings }) {
  const qrData = buildQRPayload(inv, settings);
  if (!qrData) return null;

  const iban = formatIBAN(settings.company_iban);
  const debtorPostalCity = [inv.client_postal_code, inv.client_city].filter(Boolean).join(' ');

  return (
    <div className="mt-8 border-t-2 border-dashed border-gray-400 pt-1">
      {/* Scissors hint */}
      <div className="text-center text-gray-400 text-xs mb-1 select-none">✂ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─</div>

      <div className="flex border border-gray-300" style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}>

        {/* ── EMPFANGSSCHEIN (left, narrow) ── */}
        <div className="border-r border-gray-300 p-2 flex flex-col" style={{ width: '30%', minWidth: 160, fontSize: 11 }}>
          <p className="font-bold text-sm mb-2">Empfangsschein</p>

          <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Konto / Zahlbar an</p>
          <p className="font-mono leading-tight" style={{ fontSize: 9 }}>{iban}</p>
          <p style={{ fontSize: 9 }}>{settings.company_name}</p>
          {settings.company_address && <p style={{ fontSize: 9 }}>{settings.company_address}</p>}
          {settings.company_postal_city && <p style={{ fontSize: 9 }}>{settings.company_postal_city}</p>}

          <div className="mt-2">
            <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Zahlbar durch</p>
            <p style={{ fontSize: 9 }}>{inv.client_name}</p>
            {inv.client_address && <p style={{ fontSize: 9 }}>{inv.client_address}</p>}
            {debtorPostalCity && <p style={{ fontSize: 9 }}>{debtorPostalCity}</p>}
          </div>

          <div className="mt-auto pt-3">
            <div className="flex gap-4">
              <div>
                <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Währung</p>
                <p style={{ fontSize: 11 }}>CHF</p>
              </div>
              <div>
                <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Betrag</p>
                <p style={{ fontSize: 11 }}>{fmt(inv.total)}</p>
              </div>
            </div>
            <p className="text-right mt-2 text-gray-500" style={{ fontSize: 9 }}>Annahmestelle</p>
          </div>
        </div>

        {/* ── ZAHLTEIL (right, wide) ── */}
        <div className="p-2 flex-1" style={{ fontSize: 11 }}>
          <p className="font-bold text-sm mb-2">Zahlteil</p>

          <div className="flex gap-4">
            {/* QR code with Swiss cross overlay */}
            <div className="relative flex-shrink-0" style={{ width: 140, height: 140 }}>
              <QRCodeSVG
                value={qrData}
                size={140}
                level="M"
                style={{ display: 'block' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <SwissCross size={28} />
              </div>
            </div>

            {/* Creditor info right of QR */}
            <div>
              <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Konto / Zahlbar an</p>
              <p className="font-mono leading-tight" style={{ fontSize: 10 }}>{iban}</p>
              <p style={{ fontSize: 10 }}>{settings.company_name}</p>
              {settings.company_address && <p style={{ fontSize: 10 }}>{settings.company_address}</p>}
              {settings.company_postal_city && <p style={{ fontSize: 10 }}>{settings.company_postal_city}</p>}

              <div className="mt-2">
                <p className="text-gray-500 font-bold mt-1" style={{ fontSize: 9 }}>Zusätzliche Informationen</p>
                <p style={{ fontSize: 10 }}>Rechnung {inv.invoice_number}</p>
                {inv.payment_terms && <p style={{ fontSize: 10 }}>{inv.payment_terms}</p>}
              </div>

              <div className="mt-2">
                <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Zahlbar durch</p>
                <p style={{ fontSize: 10 }}>{inv.client_name}</p>
                {inv.client_address && <p style={{ fontSize: 10 }}>{inv.client_address}</p>}
                {debtorPostalCity && <p style={{ fontSize: 10 }}>{debtorPostalCity}</p>}
              </div>
            </div>
          </div>

          {/* Amount below QR */}
          <div className="flex gap-6 mt-3">
            <div>
              <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Währung</p>
              <p style={{ fontSize: 13, fontWeight: 600 }}>CHF</p>
            </div>
            <div>
              <p className="text-gray-500 font-bold" style={{ fontSize: 9 }}>Betrag</p>
              <p style={{ fontSize: 13, fontWeight: 600 }}>{fmt(inv.total)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PrintView({ inv, settings }) {
  if (!inv) return null;
  return (
    <div className="p-3 sm:p-10 max-w-3xl mx-auto font-sans text-xs sm:text-sm text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-start mb-4 sm:mb-10">
        <div>
          <img src={logo} alt="Tefloor" className="h-10 sm:h-16 w-auto mb-1 sm:mb-2" />
          <p className="text-gray-500 text-xs mt-1 whitespace-pre-line">
            {settings.company_address}{settings.company_postal_city ? `\n${settings.company_postal_city}` : ''}
          </p>
          {settings.company_phone && <p className="text-gray-500 text-xs">Tel: {settings.company_phone}</p>}
          {settings.company_email && <p className="text-gray-500 text-xs">{settings.company_email}</p>}
          {settings.company_uid && <p className="text-gray-500 text-xs">UID: {settings.company_uid}</p>}
        </div>
        <div className="text-right">
          <p className="text-base sm:text-2xl font-bold text-gray-700">{inv.type}</p>
          <p className="text-gray-500 text-xs mt-1">Nr. {inv.invoice_number}</p>
          <p className="text-gray-500 text-xs">Datum: {inv.date}</p>
          {inv.due_date && <p className="text-gray-500 text-xs">Fällig: {inv.due_date}</p>}
        </div>
      </div>

      {/* Client */}
      <div className="mb-4 sm:mb-10">
        <p className="font-semibold">{inv.client_name}</p>
        {inv.client_address && <p className="text-gray-600">{inv.client_address}</p>}
        {(inv.client_postal_code || inv.client_city) && (
          <p className="text-gray-600">{inv.client_postal_code} {inv.client_city}</p>
        )}
      </div>

      {/* Items */}
      <div className="overflow-x-auto -mx-1">
      <table className="w-full mb-4 sm:mb-6">
        <thead>
          <tr className="border-b-2 border-gray-300">
            <th className="pb-1 sm:pb-2 text-left font-semibold">Beschreibung</th>
            <th className="pb-1 sm:pb-2 text-right font-semibold">Menge</th>
            <th className="pb-1 sm:pb-2 text-left font-semibold pl-1 sm:pl-2 hidden sm:table-cell">Einh.</th>
            <th className="pb-1 sm:pb-2 text-right font-semibold text-xs sm:text-sm">Einzelpreis</th>
            <th className="pb-1 sm:pb-2 text-right font-semibold text-xs sm:text-sm">Betrag</th>
          </tr>
        </thead>
        <tbody>
          {(inv.items || []).map((item, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className="py-1 sm:py-2">{item.description}</td>
              <td className="py-1 sm:py-2 text-right">{item.quantity} <span className="sm:hidden text-gray-400">{item.unit}</span></td>
              <td className="py-1 sm:py-2 pl-1 sm:pl-2 text-gray-500 hidden sm:table-cell">{item.unit}</td>
              <td className="py-1 sm:py-2 text-right text-xs sm:text-sm">{fmt(item.unit_price)}</td>
              <td className="py-1 sm:py-2 text-right font-medium text-xs sm:text-sm">
                {fmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      {/* Totals */}
      <div className="flex justify-end mb-4 sm:mb-8">
        <div className="w-40 sm:w-56 space-y-1 text-xs sm:text-sm">
          <div className="flex justify-between"><span className="text-gray-500">Nettobetrag</span><span>CHF {fmt(inv.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">MwSt. {inv.vat_rate}%</span><span>CHF {fmt(inv.vat_amount)}</span></div>
          <div className="flex justify-between font-bold text-xs sm:text-base border-t pt-2 mt-2">
            <span>Gesamtbetrag</span><span>CHF {fmt(inv.total)}</span>
          </div>
        </div>
      </div>

      {/* Notes / payment terms */}
      <div className="border-t pt-3 sm:pt-4 mt-1 sm:mt-2 space-y-1">
        {inv.payment_terms && (
          <p className="text-gray-500 text-xs sm:text-sm">Zahlungsbedingungen: <span className="text-gray-700">{inv.payment_terms}</span></p>
        )}
        {inv.notes && <p className="text-gray-600 text-xs sm:text-sm mt-2 sm:mt-3 whitespace-pre-line">{inv.notes}</p>}
      </div>

      {/* Swiss QR Bill */}
      {settings.company_iban && <SwissQRBill inv={inv} settings={settings} />}

      <div className="mt-4 sm:mt-8 text-center text-gray-400 text-xs">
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
      <div className="no-print space-y-2">
        <div className="flex items-center gap-2">
          <Link to="/invoices" className="text-gray-500 hover:text-gray-700 text-sm">← Zurück</Link>
          <span className="text-gray-300">|</span>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor[inv.status] || 'bg-gray-100 text-gray-600'}`}>{inv.status}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={inv.status}
            onChange={e => changeStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            <option>Entwurf</option>
            <option>Gesendet</option>
            <option>Bezahlt</option>
            <option>Storniert</option>
          </select>
          <button onClick={handlePrint} className="border border-gray-300 px-4 py-1.5 rounded-lg text-sm hover:bg-gray-50">
            Drucken / PDF
          </button>
          <Link to={`/invoices/${id}/edit`} className="bg-gray-800 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-gray-900">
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
