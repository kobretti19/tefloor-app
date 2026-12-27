import { useEffect, useState } from 'react';
import api from '../api';

export default function Settings() {
  const [form, setForm] = useState({});
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saved, setSaved] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get('/settings').then(r => setForm(r.data)); }, []);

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

  const F = ({ label, k, type = 'text', placeholder }) => (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <input type={type} value={form[k] || ''} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
    </div>
  );

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-2xl font-bold">Einstellungen</h1>

      {/* Company */}
      <form onSubmit={saveSettings} className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Firmenangaben</h2>
        <F label="Firmenname" k="company_name" />
        <F label="Adresse" k="company_address" />
        <F label="PLZ + Ort" k="company_postal_city" />
        <div className="grid grid-cols-2 gap-4">
          <F label="Telefon" k="company_phone" />
          <F label="E-Mail" k="company_email" type="email" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <F label="IBAN" k="company_iban" placeholder="CH00 0000 0000 0000 0000 0" />
          <F label="UID (MwSt-Nr.)" k="company_uid" placeholder="CHE-123.456.789 MWST" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <F label="Rechnungs-Präfix" k="invoice_prefix" placeholder="RG" />
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Nächste Rechnungsnummer</label>
            <input type="number" value={form.next_invoice_number || '1'} onChange={e => setForm(f => ({ ...f, next_invoice_number: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
          </div>
        </div>
        <div className="flex items-center gap-4 pt-2">
          <button type="submit" disabled={saving} className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
            {saving ? 'Speichern…' : 'Speichern'}
          </button>
          {saved && <span className="text-green-600 text-sm">Gespeichert ✓</span>}
        </div>
      </form>

      {/* Password */}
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
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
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
