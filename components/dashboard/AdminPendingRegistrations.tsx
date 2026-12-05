'use client';

import React, { useEffect, useState } from 'react';
import { translations, Language } from '@/lib/translations';
import { supabase } from '@/lib/supabase';
import { FileText, CheckCircle, XCircle, Loader2, Eye, Building2, Copy, Check, MessageCircle, ExternalLink } from 'lucide-react';

interface AdminPendingRegistrationsProps {
  lang: Language;
}

interface PendingRegistration {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  course_interested_in: string;
  level: string;
  status: string;
  created_at: string;
  phone_number?: string;
  whatsapp_number?: string;
}

export default function AdminPendingRegistrations({ lang }: AdminPendingRegistrationsProps) {
  const t = translations[lang].dashboard;
  const [pendingRegs, setPendingRegs] = useState<PendingRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedReg, setSelectedReg] = useState<any>(null);
  const [approvalResult, setApprovalResult] = useState<{ name: string; email: string; link: string; phone?: string; whatsapp?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchPendingRegistrations = async () => {
    try {
      const { data, error } = await supabase
        .from('pending_registrations')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching pending registrations:', error);
      } else if (data) {
        setPendingRegs(data);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTimeout(() => {
      fetchPendingRegistrations();
    }, 0);
  }, []);

  const handleApprove = async (reg: PendingRegistration, customLang?: 'en' | 'fr') => {
    setProcessingId(reg.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No active session");

      const publicOrigin = window.location.origin;
      const res = await fetch('/api/admin/approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          id: reg.id,
          email: reg.email,
          firstName: reg.first_name,
          lastName: reg.last_name,
          origin: publicOrigin,
          language: customLang || lang,
          role: reg.last_name === '(B2B Request)' || reg.course_interested_in === 'B2B Partnership' ? 'school' : 'student'
        })
      });

      const data = await res.json();
      if (!res.ok) {
        const errorMsg = typeof data.error === 'string' 
          ? data.error 
          : (data.error?.message || JSON.stringify(data.error || 'Failed to approve user'));
        throw new Error(errorMsg);
      }

      // Remove from list if successful
      setPendingRegs(prev => prev.filter(r => r.id !== reg.id));

      if (data.inviteLink) {
        const cleanLink = data.inviteLink;
        setApprovalResult({
          name: `${reg.first_name} ${reg.last_name}`,
          email: reg.email,
          link: cleanLink,
          phone: reg.phone_number,
          whatsapp: reg.whatsapp_number || reg.phone_number
        });
      } else {
        alert('Student approved successfully! An invitation email has been sent.');
      }
    } catch (err: any) {
      console.error(err);
      alert('Error approving student: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    try {
      const { error } = await supabase
        .from('pending_registrations')
        .update({ status: 'rejected' })
        .eq('id', id);
        
      if (!error) {
        setPendingRegs(prev => prev.filter(reg => reg.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <FileText className="h-5 w-5 text-amber-500" />
          {t.pendingRegistrations}
        </h2>
        <span className="bg-amber-100 text-amber-800 text-base font-bold px-2.5 py-0.5 rounded-full">
          {pendingRegs.length} {lang === 'fr' ? 'En Attente' : 'Pending'}
        </span>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-base text-left text-slate-600">
          <thead className="text-sm text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th scope="col" className="px-6 py-3">{lang === 'fr' ? 'Nom' : 'Name'}</th>
              <th scope="col" className="px-6 py-3">Email</th>
              <th scope="col" className="px-6 py-3">{lang === 'fr' ? 'Niveau' : 'Level'}</th>
              <th scope="col" className="px-6 py-3">{lang === 'fr' ? 'Cours' : 'Course'}</th>
              <th scope="col" className="px-6 py-3">{lang === 'fr' ? 'Heure' : 'Time'}</th>
              <th scope="col" className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-400">{lang === 'fr' ? 'Chargement...' : 'Loading...'}</td>
              </tr>
            ) : pendingRegs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                  {lang === 'fr' ? 'Aucune inscription en attente pour le moment.' : 'No pending registrations at the moment.'}
                </td>
              </tr>
            ) : (
              pendingRegs.map((reg) => {
                let displayCourse = reg.course_interested_in || 'Not specified';
                let displayTime = '-';
                
                // Extract time if it was a 1-on-1 class
                if (displayCourse.startsWith('One-on-one')) {
                  const match = displayCourse.match(/\(Time: (.*?)\)/);
                  if (match) {
                    displayTime = match[1];
                    displayCourse = displayCourse.replace(/\s*\(Time: .*?\)/, '');
                  }
                }

                return (
                <tr key={reg.id} className="bg-white border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">
                    {reg.first_name} {reg.last_name}
                  </td>
                  <td className="px-6 py-4">{reg.email}</td>
                  <td className="px-6 py-4">
                    {displayCourse.startsWith('One-on-one') ? <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-base font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">One-on-one</span> : (reg.level || 'Not specified')}
                  </td>
                  <td className="px-6 py-4">{displayCourse}</td>
                  <td className="px-6 py-4 font-medium text-slate-700">{displayTime}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => setSelectedReg(reg)} className="text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors" title="View Details"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => handleApprove(reg)}
                        disabled={processingId === reg.id}
                        className="text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 p-2 rounded-lg transition-colors disabled:opacity-50"
                        title="Approve"
                      >
                        {processingId === reg.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                      </button>
                      <button 
                        onClick={() => handleReject(reg.id)}
                        disabled={processingId === reg.id}
                        className="text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors disabled:opacity-50"
                        title="Reject"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </div></td></tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {/* Modal for Details */}
      {selectedReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-xl font-bold text-slate-900">Registration Details</h3>
              <button 
                onClick={() => setSelectedReg(null)}
                className="text-slate-400 hover:text-slate-600 p-2"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {selectedReg.last_name === '(B2B Request)' || selectedReg.course_interested_in === 'B2B Partnership' ? (
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-800 border-b pb-2 flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-blue-600" />
                      Institution Details
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-slate-500">Institution Name</div>
                        <div className="font-medium text-slate-900">{selectedReg.preferred_class_format ? JSON.parse(selectedReg.preferred_class_format).institution : '-'}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Contact Person</div>
                        <div className="font-medium text-slate-900">{selectedReg.first_name}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Email Address</div>
                        <div className="font-medium text-slate-900">{selectedReg.email}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Phone Number</div>
                        <div className="font-medium text-slate-900">{selectedReg.phone_number || '-'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-800 border-b pb-2">Partnership Requirements</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-slate-500">Estimated Students</div>
                        <div className="font-medium text-slate-900">{selectedReg.preferred_class_size ? JSON.parse(selectedReg.preferred_class_size).estimated_students : '-'}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Proposed Timings</div>
                        <div className="font-medium text-slate-900">{selectedReg.preferred_class_times ? JSON.parse(selectedReg.preferred_class_times).proposed : '-'}</div>
                      </div>
                      <div className="md:col-span-2">
                        <div className="text-sm text-slate-500">Additional Message</div>
                        <div className="font-medium text-slate-900 p-4 bg-slate-50 rounded-lg whitespace-pre-wrap border border-slate-100">{selectedReg.primary_goal || '-'}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Request Received At</div>
                        <div className="font-medium text-slate-900">{new Date(selectedReg.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-800 border-b pb-2">Personal Info</h4>
                    <div>
                      <div className="text-sm text-slate-500">Name</div>
                      <div className="font-medium text-slate-900">{selectedReg.first_name} {selectedReg.last_name}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">Email</div>
                      <div className="font-medium text-slate-900">{selectedReg.email}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">Phone Number</div>
                      <div className="font-medium text-slate-900">{selectedReg.phone_number || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">WhatsApp</div>
                      <div className="font-medium text-slate-900">{selectedReg.whatsapp_number || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">Country of Residence</div>
                      <div className="font-medium text-slate-900">{(selectedReg as any).country || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">Date of Birth</div>
                      <div className="font-medium text-slate-900">{selectedReg.date_of_birth || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">Education Level</div>
                      <div className="font-medium text-slate-900">{selectedReg.education_level || '-'}</div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-800 border-b pb-2">Course & Goals</h4>
                    <div>
                      <div className="text-sm text-slate-500">Interested Course</div>
                      <div className="font-medium text-slate-900">{selectedReg.course_interested_in || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">Current Level</div>
                      <div className="font-medium text-slate-900">{selectedReg.current_level || selectedReg.level || '-'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-500">Primary Goal</div>
                      <div className="font-medium text-slate-900">{selectedReg.primary_goal || '-'}</div>
                    </div>
                  </div>

                  <div className="space-y-4 md:col-span-2">
                    <h4 className="font-semibold text-slate-800 border-b pb-2">Preferences</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-slate-500">Class Times</div>
                        <div className="font-medium text-slate-900">{selectedReg.preferred_class_times || '-'}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Class Size</div>
                        <div className="font-medium text-slate-900">{selectedReg.preferred_class_size || '-'}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Format</div>
                        <div className="font-medium text-slate-900">{selectedReg.preferred_class_format || '-'}</div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-500">Applied At</div>
                        <div className="font-medium text-slate-900">{new Date(selectedReg.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-slate-200 flex justify-end gap-3 sticky bottom-0 bg-white">
              <button 
                onClick={() => setSelectedReg(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
              >
                Close
              </button>
              <button 
                onClick={() => {
                  handleReject(selectedReg.id);
                  setSelectedReg(null);
                }}
                disabled={processingId === selectedReg.id}
                className="px-4 py-2 bg-red-50 text-red-600 rounded-lg font-medium hover:bg-red-100 disabled:opacity-50 flex items-center gap-2"
              >
                <XCircle className="h-4 w-4" /> Reject
              </button>
              <select
                id="invite-lang-select"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                defaultValue={lang}
              >
                <option value="en">English Email</option>
                <option value="fr">French Email</option>
              </select>
              <button 
                onClick={() => {
                  const selectEl = document.getElementById('invite-lang-select') as HTMLSelectElement;
                  const chosenLang = selectEl ? selectEl.value as 'en' | 'fr' : lang;
                  handleApprove(selectedReg, chosenLang);
                  setSelectedReg(null);
                }}
                disabled={processingId === selectedReg.id}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-500 disabled:opacity-50 flex items-center gap-2"
              >
                {processingId === selectedReg.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approval Success Modal with Direct Password Setup Link */}
      {approvalResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="p-6 bg-emerald-50 border-b border-emerald-100 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {lang === 'fr' ? 'Étudiant approuvé !' : 'Student Approved!'}
                </h3>
                <p className="text-sm text-slate-600">
                  {approvalResult.name} ({approvalResult.email})
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'fr'
                  ? 'Un compte a été créé. Vous pouvez copier le lien direct de configuration du mot de passe ci-dessous et l\'envoyer directement à l\'étudiant.'
                  : 'An account has been created. You can copy the direct password setup link below and send it directly to the student.'}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {lang === 'fr' ? 'Lien direct de configuration :' : 'Direct Password Setup Link:'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={approvalResult.link}
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 font-mono select-all focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(approvalResult.link);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2500);
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
                      copied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? (lang === 'fr' ? 'Copié !' : 'Copied!') : (lang === 'fr' ? 'Copier' : 'Copy')}
                  </button>
                </div>
              </div>

              {/* Quick WhatsApp Action if phone available */}
              {approvalResult.whatsapp && (
                <div className="pt-2">
                  <a
                    href={`https://wa.me/${approvalResult.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                      lang === 'fr'
                        ? `Bonjour ${approvalResult.name}, bienvenue chez Deutsch mit Frau Asma ! Voici votre lien pour créer votre mot de passe et accéder à votre espace : ${approvalResult.link}`
                        : `Hello ${approvalResult.name}, welcome to Deutsch mit Frau Asma! Here is your link to set up your password and access your dashboard: ${approvalResult.link}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#25D366] text-white font-semibold hover:bg-[#20bd5a] transition-colors shadow-sm"
                  >
                    <MessageCircle className="h-5 w-5" />
                    {lang === 'fr' ? 'Envoyer le lien par WhatsApp' : 'Send Link via WhatsApp'}
                  </a>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => {
                  setApprovalResult(null);
                  setCopied(false);
                }}
                className="px-6 py-2 bg-slate-800 text-white text-sm font-semibold rounded-lg hover:bg-slate-700 transition-colors"
              >
                {lang === 'fr' ? 'Terminé' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
  );
}