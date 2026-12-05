'use client';

import React, { useState, useEffect } from 'react';
import { Mail, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { getAdminNotificationEmail, updateAdminNotificationEmail } from '@/app/actions/admin';
import { Language } from '@/lib/translations';

interface AdminSettingsProps {
  lang: Language;
}

export default function AdminSettings({ lang }: AdminSettingsProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    async function loadEmail() {
      const res = await getAdminNotificationEmail();
      if (res.success && res.email) {
        setEmail(res.email);
      }
      setLoading(false);
    }
    loadEmail();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus('idle');
    
    const res = await updateAdminNotificationEmail(email);
    if (res.success) {
      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
    } else {
      setStatus('error');
      setErrorMessage(res.error || (lang === 'fr' ? 'Échec de la mise à jour' : 'Failed to update email'));
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {lang === 'fr' ? 'Paramètres de Notification' : 'Notification Settings'}
              </h2>
              <p className="text-sm text-slate-500">
                {lang === 'fr' ? 'Gérer où les alertes système et les nouvelles inscriptions sont envoyées.' : 'Manage where system alerts and new registrations are sent.'}
              </p>
            </div>
          </div>
        </div>
        
        <form onSubmit={handleSave} className="p-6 space-y-6">
          
          {status === 'success' && (
            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-lg flex items-start gap-3 text-emerald-700">
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-sm">{lang === 'fr' ? 'Paramètres Enregistrés' : 'Settings Saved'}</h4>
                <p className="text-sm text-emerald-600 mt-1">
                  {lang === 'fr' ? 'L\'email de notification a été mis à jour avec succès.' : 'Notification email has been updated successfully.'}
                </p>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 text-red-700">
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-sm">{lang === 'fr' ? 'Erreur lors de l\'enregistrement' : 'Error Saving Settings'}</h4>
                <p className="text-sm text-red-600 mt-1">{errorMessage}</p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              {lang === 'fr' ? 'Email de Notification Administrateur' : 'Admin Notification Email'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                placeholder="e.g. admin@example.com"
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {lang === 'fr' ? 'Cet email recevra les notifications pour les nouvelles inscriptions d\'étudiants et les demandes de partenariat d\'écoles B2B.' : 'This email will receive notifications for new student registrations and B2B school partnership requests.'}
            </p>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-sm disabled:opacity-70"
            >
              {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              {saving ? (lang === 'fr' ? 'Enregistrement...' : 'Saving...') : (lang === 'fr' ? 'Enregistrer les Paramètres' : 'Save Settings')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
