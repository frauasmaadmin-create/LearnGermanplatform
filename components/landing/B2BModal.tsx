'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { submitB2BRegistration } from '@/app/actions/register';
import Image from 'next/image';
import { Building2, User, Users, Clock, Mail, MessageSquare, MessageCircle, Phone, CheckCircle2, ArrowRight, X } from 'lucide-react';

interface B2BModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: any;
}

export function B2BModal({ isOpen, onClose, t }: B2BModalProps) {
  const [view, setView] = useState<'welcome' | 'form' | 'success'>('welcome');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    institution_name: '',
    contact_name: '',
    email: '',
    phone: '',
    whatsapp: '',
    estimated_students: '',
    proposed_timing: '',
    message: '',
  });

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');

    try {
      const result = await submitB2BRegistration({
          first_name: formData.contact_name,
          last_name: '(B2B Request)',
          email: formData.email,
          phone_number: formData.phone,
          whatsapp_number: formData.whatsapp,
          course_interested_in: 'B2B Partnership',
          primary_goal: formData.message,
          preferred_class_times: JSON.stringify({ proposed: formData.proposed_timing }),
          preferred_class_size: JSON.stringify({ estimated_students: formData.estimated_students }),
          preferred_class_format: JSON.stringify({ institution: formData.institution_name }),
          status: 'pending'
        });

      if (!result.success) {
        const error = result.error;
        if (error === 'duplicate') {
           throw new Error(t.emailRegistered || "Email already registered.");
        }
        throw new Error(error || "An unexpected error occurred.");
      }

      setStatus('idle');
      setView('success');
    } catch (err: any) {
      console.error('B2B registration error:', err);
      setStatus('error');
      setErrorMsg(err.message || t.applicationError);
    }
  };

  const resetAndClose = () => {
    setView('welcome');
    setStatus('idle');
    setFormData({
      institution_name: '',
      contact_name: '',
      email: '',
      phone: '',
      whatsapp: '',
      estimated_students: '',
      proposed_timing: '',
      message: '',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={resetAndClose}></div>
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10 flex flex-col">
        <button 
          onClick={resetAndClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 z-20"
        >
          <X className="w-6 h-6" />
        </button>

        {view === 'welcome' && (
          <div className="p-8 sm:p-12 text-center">
            <div className="w-24 h-24 bg-white shadow-sm border border-slate-100 rounded-full flex items-center justify-center mx-auto mb-6 overflow-hidden relative">
              <Image src="/Logo.png" alt="Logo" fill className="object-contain p-2" referrerPolicy="no-referrer" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-4">{t.b2bCarouselTitle}</h2>
            <p className="text-lg text-slate-600 mb-8 leading-relaxed">
              {t.b2bCarouselDesc}
            </p>
            <button
              onClick={() => setView('form')}
              className="inline-flex items-center justify-center px-8 py-4 text-base font-medium rounded-xl text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl w-full sm:w-auto"
            >
              {t.b2bRequestBtn}
              <ArrowRight className="ml-2 w-5 h-5" />
            </button>
          </div>
        )}

        {view === 'form' && (
          <div className="flex flex-col">
            <div className="bg-[#1A365D] p-6 sm:p-8 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start mb-4">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center overflow-hidden relative">
                  <Image src="/Logo.png" alt="Logo" fill className="object-contain p-1" referrerPolicy="no-referrer" />
                </div>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">{t.b2bCarouselTitle}</h2>
              <p className="text-blue-100">{t.b2bCarouselDesc}</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
              {status === 'error' && (
                <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm border border-red-100">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalInstName} *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      name="institution_name"
                      required
                      value={formData.institution_name}
                      onChange={handleChange}
                      className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-[#DD0000] focus:border-[#DD0000] outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalContactName} *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <User className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      name="contact_name"
                      required
                      value={formData.contact_name}
                      onChange={handleChange}
                      className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-[#DD0000] focus:border-[#DD0000] outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalEmail} *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Mail className="h-5 w-5" />
                    </div>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-[#DD0000] focus:border-[#DD0000] outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalPhone} *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Phone className="h-5 w-5" />
                    </div>
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleChange}
                      className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-[#DD0000] focus:border-[#DD0000] outline-none transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalWhatsapp}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-green-500">
                      <MessageCircle className="h-5 w-5" />
                    </div>
                    <input
                      type="tel"
                      name="whatsapp"
                      value={formData.whatsapp}
                      onChange={handleChange}
                      placeholder="+213..."
                      className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-green-500 focus:border-green-500 outline-none transition-colors"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalEstStudents}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Users className="h-5 w-5" />
                    </div>
                    <select
                      name="estimated_students"
                      value={formData.estimated_students}
                      onChange={handleChange}
                      className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-[#DD0000] focus:border-[#DD0000] outline-none transition-colors bg-white"
                    >
                      <option value="">Select...</option>
                      <option value="1-10">1 - 10</option>
                      <option value="11-30">11 - 30</option>
                      <option value="31-50">31 - 50</option>
                      <option value="50+">50+</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalTiming}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Clock className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      name="proposed_timing"
                      placeholder="e.g. Tuesdays at 10 AM"
                      value={formData.proposed_timing}
                      onChange={handleChange}
                      className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-[#DD0000] focus:border-[#DD0000] outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t.b2bModalMessage}</label>
                <div className="relative">
                  <div className="absolute top-3 left-3 pointer-events-none text-slate-400">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <textarea
                    name="message"
                    rows={4}
                    value={formData.message}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-[#DD0000] focus:border-[#DD0000] outline-none transition-colors resize-none"
                  ></textarea>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-sm text-base font-medium text-white bg-[#DD0000] hover:bg-[#b30000] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#DD0000] disabled:opacity-50 transition-colors"
                >
                  {status === 'loading' ? t.b2bModalSubmitting : t.b2bModalSubmit}
                </button>
              </div>
            </form>
          </div>
        )}

        {view === 'success' && (
          <div className="p-8 sm:p-12 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">{t.b2bModalSuccessTitle}</h2>
            <p className="text-slate-600 mb-8">{t.b2bModalSuccessDesc}</p>
            <button
              onClick={resetAndClose}
              className="inline-flex w-full sm:w-auto justify-center px-8 py-3 border border-transparent text-sm font-medium rounded-xl text-white bg-[#1A365D] hover:bg-[#2a4a7f]"
            >
              {t.b2bModalClose}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
