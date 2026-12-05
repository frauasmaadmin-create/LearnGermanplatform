'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { getFullUserProfile, updateUserProfile } from '@/app/actions/user';
import { User, Phone, Calendar, BookOpen, Target, Loader2, Save, CheckCircle2 } from 'lucide-react';

interface StudentProfileProps {
  lang?: any;
}
export default function StudentProfile({ lang }: StudentProfileProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    whatsapp_number: '',
    date_of_birth: '',
    education_level: '',
    current_level: '',
    primary_goal: '',
    course_interested_in: ''
  });

  async function loadProfile() {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const profile = await getFullUserProfile(session.access_token);
      if (profile) {
        setFormData({
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          email: profile.email || '',
          phone_number: profile.regData?.phone_number || '',
          whatsapp_number: profile.regData?.whatsapp_number || '',
          date_of_birth: profile.regData?.date_of_birth || '',
          education_level: profile.regData?.education_level || '',
          current_level: profile.regData?.current_level || profile.regData?.level || '',
          primary_goal: profile.regData?.primary_goal || '',
          course_interested_in: profile.regData?.course_interested_in || ''
        });
      }
    } catch (err: any) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setSuccess(false);
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setErrorMsg('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setErrorMsg('Not authenticated');
        return;
      }

      const res = await updateUserProfile(session.access_token, formData);
      if (res.success) {
        setSuccess(true);
      } else {
        setErrorMsg(res.error || 'Failed to update profile');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <User className="h-6 w-6 text-blue-600" />
              {lang === 'fr' ? 'Informations personnelles' : 'Personal Information'}
            </h2>
            <p className="text-slate-500 mt-1">
              {lang === 'fr' 
                ? 'Gérez les détails de votre compte et vos préférences d\'apprentissage.' 
                : 'Manage your account details and learning preferences.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
          {errorMsg && (
            <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm font-medium">
              {errorMsg}
            </div>
          )}
          {success && (
            <div className="p-4 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              {lang === 'fr' ? 'Votre profil a été mis à jour avec succès.' : 'Your profile has been updated successfully.'}
            </div>
          )}

          {/* Core Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-800 border-b border-slate-100 pb-2">
              {lang === 'fr' ? 'Informations de base' : 'Basic Details'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Prénom' : 'First Name'}
                </label>
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Nom' : 'Last Name'}
                </label>
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Adresse e-mail' : 'Email Address'}
                </label>
                <input
                  type="email"
                  value={formData.email}
                  disabled
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed outline-none"
                />
                <p className="text-xs text-slate-500">
                  {lang === 'fr' ? "L'adresse e-mail ne peut pas être modifiée." : 'Email address cannot be changed.'}
                </p>
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Phone className="h-4 w-4" /> {lang === 'fr' ? 'Contact et profil' : 'Contact & Background'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Numéro de téléphone' : 'Phone Number'}
                </label>
                <input
                  type="tel"
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Numéro WhatsApp' : 'WhatsApp Number'}
                </label>
                <input
                  type="tel"
                  name="whatsapp_number"
                  value={formData.whatsapp_number}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Pays de résidence' : 'Country of Residence'}
                </label>
                <input
                  type="text"
                  name="country"
                  value={(formData as any).country || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Calendar className="h-4 w-4" /> {lang === 'fr' ? 'Date de naissance' : 'Date of Birth'}
                </label>
                <input
                  type="date"
                  name="date_of_birth"
                  value={formData.date_of_birth}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> {lang === 'fr' ? "Niveau d'études" : 'Education Level'}
                </label>
                <input
                  type="text"
                  name="education_level"
                  value={formData.education_level}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
            </div>
          </div>

          {/* Goals */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Target className="h-4 w-4" /> {lang === 'fr' ? 'Niveau et objectifs' : 'Proficiency & Goals'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Niveau actuel en allemand' : 'Current German Level'}
                </label>
                <select
                  name="current_level"
                  value={formData.current_level}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                >
                  <option value="">{lang === 'fr' ? 'Sélectionner un niveau' : 'Select Level'}</option>
                  <option value="none">{lang === 'fr' ? 'Grand débutant' : 'Complete Beginner'}</option>
                  <option value="A1">{lang === 'fr' ? 'A1 (Débutant)' : 'A1 (Beginner)'}</option>
                  <option value="A2">{lang === 'fr' ? 'A2 (Élémentaire)' : 'A2 (Elementary)'}</option>
                  <option value="B1">{lang === 'fr' ? 'B1 (Intermédiaire)' : 'B1 (Intermediate)'}</option>
                  <option value="B2">{lang === 'fr' ? 'B2 (Intermédiaire avancé)' : 'B2 (Upper Intermediate)'}</option>
                  <option value="C1">{lang === 'fr' ? 'C1 (Avancé)' : 'C1 (Advanced)'}</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  {lang === 'fr' ? 'Objectif principal' : 'Primary Goal'}
                </label>
                <input
                  type="text"
                  name="primary_goal"
                  value={formData.primary_goal}
                  onChange={handleChange}
                  placeholder={lang === 'fr' ? 'ex. Travail, Études, Visa' : 'e.g. Work, Study, Visa'}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center gap-2 transition-colors disabled:opacity-70"
            >
              {saving ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> {lang === 'fr' ? 'Enregistrement...' : 'Saving...'}
                </>
              ) : (
                <>
                  <Save className="h-5 w-5" /> {lang === 'fr' ? 'Enregistrer les modifications' : 'Save Changes'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
