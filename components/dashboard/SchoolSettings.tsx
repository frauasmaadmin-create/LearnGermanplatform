'use client';

import React, { useState } from 'react';
import { Language } from '@/lib/translations';
import { Save, Building2, Mail, Phone, MapPin, Shield } from 'lucide-react';

interface SchoolSettingsProps {
  lang: Language;
}

export default function SchoolSettings({ lang }: SchoolSettingsProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      setSuccessMsg(lang === 'fr' ? 'Paramètres mis à jour avec succès.' : 'Settings updated successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    }, 1000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {lang === 'fr' ? "Paramètres de l'École" : 'School Settings'}
        </h2>
        <p className="text-slate-600">
          {lang === 'fr' ? "Mettez à jour les informations de contact de votre institution." : "Update your institution's contact and billing information."}
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <form onSubmit={handleSave} className="p-6 sm:p-8 space-y-8">
          {/* Institutional Information */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              {lang === 'fr' ? "Informations sur l'Institution" : 'Institutional Information'}
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'fr' ? "Nom de l'Institution" : 'Institution Name'}
                </label>
                <input 
                  type="text" 
                  defaultValue="Elite Language Academy"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'fr' ? 'Taille Approximative (Élèves)' : 'Approximate Size (Students)'}
                </label>
                <select className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                  <option>1-50</option>
                  <option>51-200</option>
                  <option>201-500</option>
                  <option>500+</option>
                </select>
              </div>
            </div>
          </div>

          {/* Primary Contact */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Mail className="w-5 h-5 text-blue-600" />
              {lang === 'fr' ? 'Contact Principal' : 'Primary Contact'}
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'fr' ? 'Nom du Contact Principal' : 'Primary Contact Name'}
                </label>
                <input 
                  type="text" 
                  defaultValue="John Doe"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'fr' ? 'Adresse E-mail' : 'Email Address'}
                </label>
                <input 
                  type="email" 
                  defaultValue="contact@eliteacademy.com"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'fr' ? 'Numéro de Téléphone' : 'Phone Number'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    type="tel" 
                    defaultValue="+1 234 567 8900"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'fr' ? 'Numéro WhatsApp' : 'WhatsApp Number'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    type="tel" 
                    defaultValue="+1 234 567 8900"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Billing / Address */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              {lang === 'fr' ? 'Adresse de Facturation' : 'Billing Address'}
            </h3>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {lang === 'fr' ? 'Adresse Complète' : 'Full Address'}
              </label>
              <textarea 
                rows={3}
                defaultValue="123 Education Lane, Learning District\nCity, State 12345\nCountry"
                className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              ></textarea>
            </div>
          </div>

          {successMsg && (
            <div className="bg-green-50 text-green-700 p-4 rounded-lg flex items-center gap-2">
              <Shield className="w-5 h-5" />
              {successMsg}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button 
              type="submit" 
              disabled={isSaving}
              className="px-6 py-2.5 bg-[#1A365D] hover:bg-[#2a4a7f] text-white font-medium rounded-lg shadow-sm transition-colors flex items-center gap-2 disabled:opacity-70"
            >
              <Save className="w-4 h-4" />
              {isSaving 
                ? (lang === 'fr' ? 'Enregistrement...' : 'Saving...') 
                : (lang === 'fr' ? 'Enregistrer les Paramètres' : 'Save Settings')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
