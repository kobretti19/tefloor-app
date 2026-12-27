import { useEffect, useState } from 'react';
import api from '../api';

const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500';

function formatIban(raw) {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 21);
  return clean.match(/.{1,4}/g)?.join(' ') ?? clean;
}

export default function Settings() {
  const [form, setForm] = useState({});
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saved, setSaved] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get('/settings').then(r => setForm(r.data)); }, []);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function saveSettings(e) {
    e.preventDefault();
    setSaving(true);
    await api.put('/settings', form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    setSaving(false);
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) { setPwMsg('Passwörter stimmen nicht überein'); return; }
    try {
      await api.post('/auth/change-password', pwForm);
      setPwMsg('Passwort geändert');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwMsg(err.response?.data?.error || 'Fehler');
    }
    setTimeout(() => setPwMsg(''), 4000);
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-2xl font-bold">Einstellungen</h1>

      <form onSubmit={saveSettings} className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Firmenangaben</h2>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Firmenname</label>
          <input type="text" value={form.company_name || ''} onChange={e => set('company_name', e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Adresse</label>
          <input type="text" value={form.company_address || ''} onChange={e => set('company_address', e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">PLZ + Ort</label>
          <input type="text" value={form.company_postal_city || ''} onChange={e => set('company_postal_city', e.target.value)} className={inputCls} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Telefon</label>
            <input type="text" value={form.company_phone || ''} onChange={e => set('company_phone', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">E-Mail</label>
            <input type="email" value={form.company_email || ''} onChange={e => set('company_email', e.target.value)} className={inputCls} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Verantwortlicher</label>
          <input type="text" value={form.company_responsible || ''} onChange={e => set('company_responsible', e.target.value)} placeholder="Slavisa Tejic" className={inputCls} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">IBAN</label>
            <input
              type="text"
              value={form.company_iban || ''}
              onChange={e => set('company_iban', formatIban(e.target.value))}
              placeholder="CH56 0483 5012 3456 7800 9"
              className={`${inputCls} font-mono tracking-wide`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">UID (MwSt-Nr.)</label>
            <input type="text" value={form.company_uid || ''} onChange={e => set('company_uid', e.target.value)} placeholder="CHE-123.456.789 MWST" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Rechnungs-Präfix</label>
            <input type="text" value={form.invoice_prefix || ''} onChange={e => set('invoice_prefix', e.target.value)} placeholder="RG" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Nächste Rechnungsnummer</label>
            <input type="number" value={form.next_invoice_number || '1'} onChange={e => set('next_invoice_number', e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button type="submit" disabled={saving} className="bg-gray-800 hover:bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
            {saving ? 'Speichern…' : 'Speichern'}
          </button>
          {saved && <span className="text-green-600 text-sm">Gespeichert ✓</span>}
        </div>
      </form>

      <form onSubmit={changePassword} className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Passwort ändern</h2>
        {[
          ['currentPassword', 'Aktuelles Passwort'],
          ['newPassword', 'Neues Passwort'],
          ['confirm', 'Passwort bestätigen'],
        ].map(([k, label]) => (
          <div key={k}>
            <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
            <input required type="password" value={pwForm[k]} onChange={e => setPwForm(f => ({ ...f, [k]: e.target.value }))}
              className={inputCls} />
          </div>
        ))}
        <div className="flex items-center gap-4 pt-2">
          <button type="submit" className="bg-gray-700 hover:bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium">
            Passwort ändern
          </button>
          {pwMsg && <span className={`text-sm ${pwMsg.includes('geändert') ? 'text-green-600' : 'text-red-600'}`}>{pwMsg}</span>}
        </div>
      </form>
    </div>
  );
}
