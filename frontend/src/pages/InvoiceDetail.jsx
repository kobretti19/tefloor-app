import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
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


function SwissQRBill({ inv, settings }) {
  const qrData = buildQRPayload(inv, settings);
  if (!qrData) return null;

  const iban = formatIBAN(settings.company_iban);
  const debtorPostalCity = [inv.client_postal_code, inv.client_city].filter(Boolean).join(' ');

  return (
    <div className="mt-4 print:mt-3 border-t-2 border-dashed border-gray-400 pt-1">
      {/* Scissors hint */}
      <div className="text-center text-gray-400 text-xs mb-1 select-none">✂ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─</div>

      <div className="flex border border-gray-300" style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}>

        {/* ── EMPFANGSSCHEIN (left, narrow) ── */}
        <div className="border-r border-gray-300 p-1.5 flex flex-col" style={{ width: '30%', minWidth: 150, fontSize: 10 }}>
          <p className="font-bold text-sm mb-1">Empfangsschein</p>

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
        <div className="p-1.5 flex-1" style={{ fontSize: 10 }}>
          <p className="font-bold text-sm mb-1">Zahlteil</p>

          <div className="flex gap-4">
            {/* QR code */}
            <div className="flex-shrink-0">
              <QRCodeSVG
                value={qrData}
                size={118}
                level="M"
                style={{ display: 'block' }}
              />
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
          <div className="flex gap-6 mt-1">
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

const CAT_COLORS = {
  'In Regie': 'bg-blue-50 text-blue-700',
  'Pauschal': 'bg-purple-50 text-purple-700',
  'Material': 'bg-orange-50 text-orange-700',
  'Neuverlegung': 'bg-green-50 text-green-700',
  'Reparatur': 'bg-yellow-50 text-yellow-700',
  'Bestehende Parkett': 'bg-amber-50 text-amber-700',
};

function PrintView({ inv, settings }) {
  if (!inv) return null;

  // Group items by category for display
  const items = inv.items || [];
  const categories = [...new Set(items.map(i => i.category || '').filter(Boolean))];
  const hasCategories = categories.length > 0;

  return (
    <div className="p-3 sm:p-8 print:p-2 max-w-3xl print:max-w-full mx-auto print:mx-0 font-sans text-xs sm:text-sm text-gray-800 invoice-print-wrap">

      {/* ── HEADER: Logo links, Rechnungsinfos rechts ── */}
      <div className="flex justify-between items-start mb-2 sm:mb-5 print:mb-2">
        <div>
          <img src={logo} alt="Tefloor" className="h-10 sm:h-14 print:h-10 w-auto mb-1" />
          <p className="text-gray-500 text-xs">{settings.company_address}</p>
          <p className="text-gray-500 text-xs">{settings.company_postal_city}</p>
          {settings.company_phone && <p className="text-gray-500 text-xs">Tel: {settings.company_phone}</p>}
          {settings.company_email && <p className="text-gray-500 text-xs">{settings.company_email}</p>}
          {settings.company_responsible && <p className="text-gray-500 text-xs">Verantwortlicher: {settings.company_responsible}</p>}
        </div>
        <div className="text-right">
          <p className="text-base sm:text-2xl font-bold text-gray-700">{inv.type}</p>
          <p className="text-gray-500 text-xs mt-1">Nr. {inv.invoice_number}</p>
          <p className="text-gray-500 text-xs">Datum: {inv.date}</p>
          {inv.due_date && <p className="text-gray-500 text-xs">Fällig: {inv.due_date}</p>}
        </div>
      </div>

      {/* ── FENSTERKUVERT: Absenderzeile + Empfänger-Adresse ── */}
      <div className="mt-1 mb-0.5">
        <p className="text-gray-400 border-b border-gray-200 pb-0.5" style={{ fontSize: 9 }}>
          {settings.company_name} · {settings.company_address} · {settings.company_postal_city}
        </p>
      </div>
      <div className="mb-3 sm:mb-6 print:mb-3" style={{ minHeight: 60 }}>
        <p className="font-semibold text-sm sm:text-base">{inv.client_name}</p>
        {inv.client_address && <p className="text-gray-700">{inv.client_address}</p>}
        {(inv.client_postal_code || inv.client_city) && (
          <p className="text-gray-700">{inv.client_postal_code} {inv.client_city}</p>
        )}
      </div>

      {/* ── OBJEKT ── */}
      {inv.object_description && (
        <div className="mb-2 sm:mb-4 print:mb-2 border-l-4 border-gray-300 pl-3">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide">Objekt / Baustelle</p>
          <p className="text-gray-800 font-medium">{inv.object_description}</p>
        </div>
      )}

      {/* ── ITEMS TABLE ── */}
      <div className="overflow-x-auto -mx-1">
        <table className="w-full mb-3 sm:mb-5 print:mb-2">
          <thead>
            <tr className="border-b-2 border-gray-300">
              <th className="pb-1 text-left font-semibold">Beschreibung</th>
              <th className="pb-1 text-right font-semibold">Menge</th>
              <th className="pb-1 text-left font-semibold pl-2 hidden sm:table-cell">Einh.</th>
              <th className="pb-1 text-right font-semibold text-xs sm:text-sm">Einzelpreis</th>
              <th className="pb-1 text-right font-semibold text-xs sm:text-sm">Betrag</th>
            </tr>
          </thead>
          <tbody>
            {hasCategories ? (
              // Grouped by category
              categories.map(cat => {
                const catItems = items.filter(i => (i.category || '') === cat);
                return (
                  <>
                    <tr key={`cat-${cat}`}>
                      <td colSpan={5} className="pt-2 pb-0.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${CAT_COLORS[cat] || 'bg-gray-100 text-gray-600'}`}>
                          {cat}
                        </span>
                      </td>
                    </tr>
                    {catItems.map((item, i) => (
                      <tr key={`${cat}-${i}`} className="border-b border-gray-100">
                        <td className="py-0.5 sm:py-1 print:py-0.5 pl-2">{item.description}</td>
                        <td className="py-0.5 sm:py-1 print:py-0.5 text-right">{item.quantity}<span className="sm:hidden text-gray-400"> {item.unit}</span></td>
                        <td className="py-0.5 sm:py-1 print:py-0.5 pl-2 text-gray-500 hidden sm:table-cell">{item.unit}</td>
                        <td className="py-0.5 sm:py-1 print:py-0.5 text-right text-xs sm:text-sm">{fmt(item.unit_price)}</td>
                        <td className="py-0.5 sm:py-1 print:py-0.5 text-right font-medium text-xs sm:text-sm">
                          {fmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
                        </td>
                      </tr>
                    ))}
                  </>
                );
              })
            ) : (
              // No categories — simple list
              items.map((item, i) => (
                <tr key={i} className="border-b border-gray-100">
                  <td className="py-0.5 sm:py-1 print:py-0.5">{item.description}</td>
                  <td className="py-0.5 sm:py-1 print:py-0.5 text-right">{item.quantity}<span className="sm:hidden text-gray-400"> {item.unit}</span></td>
                  <td className="py-0.5 sm:py-1 print:py-0.5 pl-2 text-gray-500 hidden sm:table-cell">{item.unit}</td>
                  <td className="py-0.5 sm:py-1 print:py-0.5 text-right text-xs sm:text-sm">{fmt(item.unit_price)}</td>
                  <td className="py-0.5 sm:py-1 print:py-0.5 text-right font-medium text-xs sm:text-sm">
                    {fmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── TOTALS ── */}
      <div className="flex justify-end mb-3 sm:mb-5 print:mb-2">
        <div className="w-44 sm:w-60 space-y-1 text-xs sm:text-sm">
          <div className="flex justify-between"><span className="text-gray-500">Nettobetrag</span><span>CHF {fmt(inv.subtotal)}</span></div>
          {(parseFloat(inv.rabatt) || 0) > 0 && (
            <>
              <div className="flex justify-between text-red-600">
                <span>Rabatt {inv.rabatt}%</span>
                <span>− CHF {fmt(inv.subtotal * (inv.rabatt / 100))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Zwischensumme</span>
                <span>CHF {fmt(inv.subtotal - inv.subtotal * (inv.rabatt / 100))}</span>
              </div>
            </>
          )}
          <div className="flex justify-between">
            <span className="text-gray-500">MwSt. {inv.vat_rate}%</span>
            <span>CHF {fmt(inv.vat_amount)}</span>
          </div>
          {settings.company_uid && (
            <div className="text-right text-gray-400" style={{ fontSize: 9 }}>MwSt-Nr.: {settings.company_uid}</div>
          )}
          <div className="flex justify-between font-bold text-xs sm:text-base border-t pt-2 mt-2">
            <span>Gesamtbetrag</span><span>CHF {fmt(inv.total)}</span>
          </div>
        </div>
      </div>

      {/* ── ZAHLUNGSBEDINGUNGEN + NOTIZEN ── */}
      <div className="border-t pt-2 mt-1 space-y-1">
        {inv.payment_terms && (
          <p className="text-gray-500 text-xs sm:text-sm">Zahlungsbedingungen: <span className="text-gray-700">{inv.payment_terms}</span></p>
        )}
        {inv.notes && <p className="text-gray-600 text-xs sm:text-sm mt-2 sm:mt-3 whitespace-pre-line">{inv.notes}</p>}
      </div>

      {/* ── SWISS QR BILL — only on sent (unpaid) Rechnungen ── */}
      {settings.company_iban && inv.type === 'Rechnung' && inv.status === 'Gesendet' && (
        <div style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
          <SwissQRBill inv={inv} settings={settings} />
        </div>
      )}

      {/* ── FOOTER ── */}
      <div className="mt-2 sm:mt-4 print:mt-2 text-center text-gray-400" style={{ fontSize: 9 }}>
        {settings.company_name} · {settings.company_address} · {settings.company_postal_city}
        {settings.company_uid ? ` · MwSt-Nr. ${settings.company_uid}` : ''}
      </div>
    </div>
  );
}

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [inv, setInv] = useState(null);
  const [settings, setSettings] = useState({});
  const [downloading, setDownloading] = useState(false);
  const printRef = useRef();
  const pdfRef = useRef();

  useEffect(() => {
    api.get(`/invoices/${id}`).then(r => setInv(r.data));
    api.get('/settings').then(r => setSettings(r.data));
  }, [id]);

  const handlePrint = useReactToPrint({ content: () => printRef.current });

  async function downloadPDF() {
    const element = pdfRef.current;
    if (!element) return;
    setDownloading(true);
    // Temporarily widen to A4 for capture, then restore
    const prevWidth = element.style.width;
    const prevMinWidth = element.style.minWidth;
    element.style.width = '794px';
    element.style.minWidth = '794px';
    await new Promise(r => setTimeout(r, 80));
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 794,
        scrollX: 0,
        scrollY: 0,
      });
      element.style.width = prevWidth;
      element.style.minWidth = prevMinWidth;
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = 210;
      const pdfH = 297;
      const imgH = (canvas.height / canvas.width) * pdfW;
      let heightLeft = imgH;
      let posY = 0;
      pdf.addImage(imgData, 'PNG', 0, posY, pdfW, imgH);
      heightLeft -= pdfH;
      while (heightLeft > 0) {
        pdf.addPage();
        posY = -(imgH - heightLeft);
        pdf.addImage(imgData, 'PNG', 0, posY, pdfW, imgH);
        heightLeft -= pdfH;
      }
      pdf.save(`Rechnung-${inv.invoice_number}.pdf`);
    } catch (err) {
      element.style.width = prevWidth;
      element.style.minWidth = prevMinWidth;
      console.error('PDF error:', err);
    } finally {
      setDownloading(false);
    }
  }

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

  // Steps only for Rechnung; Offerte has simpler flow
  const isRechnung = inv.type === 'Rechnung';
  const STEPS = isRechnung
    ? [
        { key: 'Entwurf',  label: 'Entwurf',  hint: 'Noch nicht gesendet' },
        { key: 'Gesendet', label: 'Gesendet', hint: 'QR-Rechnung aktiv' },
        { key: 'Bezahlt',  label: 'Bezahlt',  hint: 'Abgeschlossen' },
      ]
    : [
        { key: 'Entwurf',  label: 'Entwurf',  hint: 'In Bearbeitung' },
        { key: 'Gesendet', label: 'Gesendet', hint: 'An Kunde gesendet' },
        { key: 'Bezahlt',  label: 'Angenommen', hint: 'Offerte akzeptiert' },
      ];
  const stepKeys = STEPS.map(s => s.key);
  const currentStepIdx = stepKeys.indexOf(inv.status);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print bg-white rounded-xl shadow p-4 space-y-3">
        {/* Back */}
        <Link to="/invoices" className="text-gray-500 hover:text-gray-700 text-sm">← Zurück</Link>

        {/* Action buttons — 2-col grid on mobile, row on desktop */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <button
            onClick={handlePrint}
            className="border border-gray-300 px-4 py-3 sm:py-1.5 rounded-lg text-sm font-medium hover:bg-gray-50 text-center"
          >
            Drucken
          </button>
          <button
            onClick={downloadPDF}
            disabled={downloading}
            className="border border-gray-300 px-4 py-3 sm:py-1.5 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-60 flex items-center justify-center gap-1.5"
          >
            {downloading
              ? <><span className="inline-block w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></span> PDF…</>
              : <>↓ PDF</>}
          </button>
          <Link
            to={`/invoices/${id}/edit`}
            className="bg-gray-800 text-white px-4 py-3 sm:py-1.5 rounded-lg text-sm font-medium hover:bg-gray-900 text-center"
          >
            Bearbeiten
          </Link>
          <button
            onClick={deleteInv}
            className="border border-red-200 text-red-500 px-4 py-3 sm:py-1.5 rounded-lg text-sm font-medium hover:bg-red-50 text-center"
          >
            Löschen
          </button>
        </div>

        {/* Status stepper */}
        <div className="flex items-center gap-1 flex-wrap">
          {STEPS.map((step, i) => {
            const done = i < currentStepIdx;
            const active = i === currentStepIdx;
            const future = i > currentStepIdx;
            return (
              <div key={step.key} className="flex items-center gap-1">
                <button
                  onClick={() => changeStatus(step.key)}
                  title={step.hint}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    active  ? 'bg-gray-800 text-white border-gray-800 shadow-sm' :
                    done    ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' :
                              'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100 hover:text-gray-600'
                  }`}
                >
                  {done && <span className="mr-1">✓</span>}
                  {step.label}
                </button>
                {i < STEPS.length - 1 && (
                  <span className="text-gray-300 text-xs">→</span>
                )}
              </div>
            );
          })}
          {/* Storniert as separate action */}
          {inv.status !== 'Storniert' && (
            <button
              onClick={() => changeStatus('Storniert')}
              className="ml-2 text-xs text-red-400 hover:text-red-600 underline"
            >
              Stornieren
            </button>
          )}
          {inv.status === 'Storniert' && (
            <span className="ml-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
              Storniert
            </span>
          )}
          {/* QR hint */}
          {isRechnung && inv.status === 'Gesendet' && (
            <span className="ml-2 text-xs text-blue-500 bg-blue-50 px-2 py-1 rounded-full border border-blue-100">
              QR-Rechnung aktiv
            </span>
          )}
        </div>
        <p className="text-xs text-gray-400">Schritt anklicken zum Ändern — auch rückwärts möglich</p>
      </div>

      {/* Print content */}
      <div className="bg-white rounded-xl shadow no-print overflow-x-auto">
        <div ref={pdfRef} style={{ background: '#fff' }}>
          <PrintView inv={inv} settings={settings} />
        </div>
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
