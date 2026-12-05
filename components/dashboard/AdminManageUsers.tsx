'use client';

import React, { useEffect, useState } from 'react';
import { translations, Language } from '@/lib/translations';
import { supabase } from '@/lib/supabase';
import { Users, Loader2, Edit2, Check, X, Search, GraduationCap, ChevronRight, BookOpen, Clock, FileText, Activity, MessageSquare, MessageCircle, Phone, User, Target, Settings, Sliders, AlertTriangle, Key, Copy, ExternalLink } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { getAllUsers, updateUserRole, updateUserStatus, updatePaymentStatus, deleteUserCompletely } from '@/app/actions/admin';

interface AdminManageUsersProps {
  lang: Language;
}

interface UserData {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
  enrollments?: any[];
  phone?: string;
  is_active?: boolean;
  reg_details?: any;
}

export default function AdminManageUsers({ lang }: AdminManageUsersProps) {
  const t = translations[lang].dashboard;
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<string>('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState<'personal' | 'account' | 'enrollments' | 'proficiency' | 'preferences' | 'notes'>('personal');

  const [linkModal, setLinkModal] = useState<{ name: string; email: string; link: string; phone?: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [generatingLinkEmail, setGeneratingLinkEmail] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const data = await getAllUsers(session.access_token);
      if (data) {
         setUsers(data as any);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUsers();
  }, []);

  const handleGenerateLink = async (targetUser: UserData) => {
    setGeneratingLinkEmail(targetUser.email);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");

      const publicOrigin = window.location.origin;
      const res = await fetch('/api/admin/generate-invite-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          email: targetUser.email,
          origin: publicOrigin
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate link');
      }

      const cleanLink = data.setupLink || '';
      setLinkModal({
        name: `${targetUser.first_name} ${targetUser.last_name}`,
        email: targetUser.email,
        link: cleanLink,
        phone: targetUser.phone || targetUser.reg_details?.whatsapp_number || targetUser.reg_details?.phone_number
      });
    } catch (err: any) {
      alert('Error generating setup link: ' + (err.message || 'Unknown error'));
    } finally {
      setGeneratingLinkEmail(null);
    }
  };

  const handleUpdateRole = async (id: string) => {
    setProcessingId(id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      await updateUserRole(session.access_token, id, editRole);
      const error = null;
        
      if (!error) {
        setUsers(prev => prev.map(user => 
          user.id === id ? { ...user, role: editRole } : user
        ));
        setEditingId(null);
      } else {
        alert('Failed to update role');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteUser = async (id: string) => {
    setProcessingId(id + '_delete');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      await deleteUserCompletely(session.access_token, id);
      
      setUsers(prev => prev.filter(user => user.id !== id));
      if (selectedUser?.id === id) {
        setSelectedUser(null);
      }
      alert('User deleted successfully.');
    } catch (err: any) {
      console.error('Error deleting user:', err);
      alert('Failed to delete user: ' + (err.message || 'Unknown error'));
    } finally {
      setProcessingId(null);
    }
  };

  const handleUpdatePaymentStatus = async (enrollmentId: string, newStatus: string) => {
    setProcessingId(enrollmentId + '_payment');
    try {
      const { error } = await supabase
        .from('enrollments')
        .update({ payment_status: newStatus })
        .eq('id', enrollmentId);
        
      if (!error) {
        setUsers(prev => prev.map(user => {
          if (user.id === selectedUser?.id) {
            return {
              ...user,
              enrollments: user.enrollments?.map(e => e.id === enrollmentId ? { ...e, payment_status: newStatus } : e)
            };
          }
          return user;
        }));
        
        if (selectedUser) {
          setSelectedUser(prev => prev ? {
            ...prev,
            enrollments: prev.enrollments?.map(e => e.id === enrollmentId ? { ...e, payment_status: newStatus } : e)
          } : null);
        }
      } else {
        console.error(error);
        alert('Failed to update payment status. Did you run the SQL command to add the column?');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProcessingId(null);
    }
  };

  const handleUpdateActiveStatus = async (id: string, currentStatus: boolean) => {
    setProcessingId(id + '_status');
    const newStatus = !currentStatus;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      await updateUserStatus(session.access_token, id, newStatus);
      const error = null;
        
      if (!error) {
        setUsers(prev => prev.map(user => 
          user.id === id ? { ...user, is_active: newStatus } : user
        ));
        
        // Also update selectedUser if it's the one being toggled
        if (selectedUser?.id === id) {
          setSelectedUser(prev => prev ? { ...prev, is_active: newStatus } : null);
        }
      } else {
        console.error(error);
        alert('Failed to update active status. Please make sure the column exists.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProcessingId(null);
    }
  };

  const filteredUsers = users.filter(user => 
    (user.first_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    (user.last_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    (user.email?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  return (
    <div className="relative">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-6 w-6 text-blue-600" />
              {lang === 'fr' ? 'Base de données des étudiants et utilisateurs' : 'Student Database & Users'}
            </h2>
            <p className="text-slate-600 mt-1">{lang === 'fr' ? 'Gérer les rôles des utilisateurs et suivre les progrès des étudiants.' : 'Manage user roles and track student progress.'}</p>
          </div>
          
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder={lang === 'fr' ? 'Rechercher par nom, e-mail...' : 'Search by name, email...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none w-full sm:w-72 transition-shadow"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-base text-left text-slate-600">
            <thead className="text-sm text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold text-slate-700">{lang === 'fr' ? 'Nom de l\'étudiant' : 'Student Name'}</th>
                <th scope="col" className="px-6 py-4 font-semibold text-slate-700">{lang === 'fr' ? 'Contact' : 'Contact'}</th>
                <th scope="col" className="px-6 py-4 font-semibold text-slate-700">{lang === 'fr' ? 'Niveau / Cours' : 'Level / Course'}</th>
                <th scope="col" className="px-6 py-4 font-semibold text-slate-700">{lang === 'fr' ? 'Statut' : 'Status'}</th>
                <th scope="col" className="px-6 py-4 font-semibold text-slate-700">{lang === 'fr' ? 'Rôle' : 'Role'}</th>
                <th scope="col" className="px-6 py-4 font-semibold text-slate-700">{lang === 'fr' ? 'Inscrit' : 'Joined'}</th>
                <th scope="col" className="px-6 py-4 text-right font-semibold text-slate-700">{lang === 'fr' ? 'Actions' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-blue-500" />
                    {lang === 'fr' ? 'Chargement de la base de données...' : 'Loading database...'}
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center">
                      <Users className="h-10 w-10 text-slate-300 mb-3" />
                      <p className="text-lg font-medium text-slate-600">{lang === 'fr' ? 'Aucun utilisateur trouvé' : 'No users found'}</p>
                      <p className="text-sm">{lang === 'fr' ? 'Essayez de modifier vos critères de recherche.' : 'Try adjusting your search criteria.'}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="bg-white hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-xl font-semibold text-slate-900">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">
                          {user.first_name ? user.first_name.charAt(0).toUpperCase() : '?'}
                        </div>
                        <div>
                          {user.first_name} {user.last_name}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-slate-600">{user.email}</span>
                    </td>
                    <td className="px-6 py-4">
                      {user.role === 'student' ? (
                        user.enrollments && user.enrollments.length > 0 ? (
                          <div className="flex flex-col gap-1">
                            {user.enrollments.map((e, idx) => (
                              <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
                                <GraduationCap className="h-3.5 w-3.5" />
                                {e.courses?.level || 'Unknown'} - {e.courses?.title || 'Course'}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-sm italic">{lang === 'fr' ? 'Non inscrit' : 'Not enrolled'}</span>
                        )
                      ) : (
                        <span className="text-slate-400 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        user.is_active !== false
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                          : 'bg-slate-50 text-slate-600 ring-slate-500/10'
                      }`}>
                        {user.is_active !== false ? (lang === 'fr' ? 'Actif' : 'Active') : (lang === 'fr' ? 'Inactif' : 'Inactive')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {editingId === user.id ? (
                        <select 
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className="bg-white border border-slate-300 rounded-md text-sm px-3 py-1.5 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="student">{lang === 'fr' ? 'Étudiant' : 'Student'}</option>
                          <option value="teacher">{lang === 'fr' ? 'Professeur' : 'Teacher'}</option>
                          <option value="admin">Admin</option>
                          <option value="school">{lang === 'fr' ? 'École (B2B)' : 'School (B2B)'}</option>
                        </select>
                      ) : (
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                          user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                          user.role === 'teacher' ? 'bg-blue-100 text-blue-800' :
                          user.role === 'school' ? 'bg-orange-100 text-orange-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {lang === 'fr' ? (user.role === 'admin' ? 'Admin' : user.role === 'teacher' ? 'Professeur' : user.role === 'school' ? 'École' : 'Étudiant') : (user.role || 'student')}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {user.created_at ? format(new Date(user.created_at), 'MMM d, yyyy') : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {editingId === user.id ? (
                          <>
                            <button 
                              onClick={() => handleUpdateRole(user.id)}
                              disabled={processingId === user.id}
                              className="text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 p-2 rounded-lg transition-colors disabled:opacity-50"
                              title={lang === 'fr' ? 'Enregistrer' : 'Save'}
                            >
                              {processingId === user.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                            </button>
                            <button 
                              onClick={() => setEditingId(null)}
                              disabled={processingId === user.id}
                              className="text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 p-2 rounded-lg transition-colors disabled:opacity-50"
                              title={lang === 'fr' ? 'Annuler' : 'Cancel'}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            {(user.role === 'student' || user.role === 'school') && (
                              <button 
                                onClick={() => setSelectedUser(user)}
                                className="text-slate-600 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium border border-slate-200 hover:border-blue-200"
                              >
                                {lang === 'fr' ? 'Voir le profil' : 'View Profile'}
                              </button>
                            )}
                            <button
                              onClick={() => handleGenerateLink(user)}
                              disabled={generatingLinkEmail === user.email}
                              className="text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium border border-amber-200 disabled:opacity-50"
                              title={lang === 'fr' ? 'Générer le lien du mot de passe' : 'Generate Password Setup Link'}
                            >
                              {generatingLinkEmail === user.email ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Key className="h-4 w-4" />
                              )}
                            </button>
                            <button 
                              onClick={() => {
                                setEditingId(user.id);
                                setEditRole(user.role || 'student');
                              }}
                              className="text-slate-500 hover:text-blue-600 p-2 rounded-lg transition-colors"
                              title={lang === 'fr' ? 'Modifier le rôle' : 'Edit Role'}
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      
            {/* Student Profile Modal/Overlay */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => { setSelectedUser(null); setActiveProfileTab('account'); }}></div>
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col sm:flex-row overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Left Sidebar */}
            <div className="w-full sm:w-64 bg-slate-50 border-r border-slate-200 flex flex-col shrink-0">
              <div className="p-6 border-b border-slate-200">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-700 font-bold text-xl flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                    {selectedUser.first_name ? selectedUser.first_name.charAt(0).toUpperCase() : '?'}
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="text-lg font-bold text-slate-900 truncate" title={`${selectedUser.first_name} ${selectedUser.last_name}`}>{selectedUser.first_name} {selectedUser.last_name}</h3>
                    <p className="text-sm text-slate-500 truncate" title={selectedUser.email}>{selectedUser.email}</p>
                  </div>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-1">
                <button 
                  onClick={() => setActiveProfileTab('personal')}
                  className={`w-full text-left px-4 py-3 rounded-lg font-medium text-base transition-colors flex items-center gap-3 ${activeProfileTab === 'personal' ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <User className="h-4 w-4" /> Personal Information
                </button>
                <button 
                  onClick={() => setActiveProfileTab('account')}
                  className={`w-full text-left px-4 py-3 rounded-lg font-medium text-base transition-colors flex items-center gap-3 ${activeProfileTab === 'account' ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <Activity className="h-4 w-4" /> Account Status
                </button>
                <button 
                  onClick={() => setActiveProfileTab('enrollments')}
                  className={`w-full text-left px-4 py-3 rounded-lg font-medium text-base transition-colors flex items-center gap-3 ${activeProfileTab === 'enrollments' ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <BookOpen className="h-4 w-4" /> Enrolled Courses
                </button>

                <button 
                  onClick={() => setActiveProfileTab('preferences')}
                  className={`w-full text-left px-4 py-3 rounded-lg font-medium text-base transition-colors flex items-center gap-3 ${activeProfileTab === 'preferences' ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <Sliders className="h-4 w-4" /> Learning Preferences
                </button>
                <button 
                  onClick={() => setActiveProfileTab('notes')}
                  className={`w-full text-left px-4 py-3 rounded-lg font-medium text-base transition-colors flex items-center gap-3 ${activeProfileTab === 'notes' ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <MessageSquare className="h-4 w-4" /> Notes / Remarks
                </button>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col bg-white overflow-hidden min-h-[500px]">
              {/* Header with close button */}
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                <h3 className="font-semibold text-slate-800 text-lg">
                  {activeProfileTab === 'account' && 'Account Status'}
                  {activeProfileTab === 'enrollments' && 'Enrolled Courses'}

                  {activeProfileTab === 'notes' && 'Notes / Remarks'}
                </h3>
                <button 
                  onClick={() => { setSelectedUser(null); setActiveProfileTab('account'); }}
                  className="text-slate-400 hover:text-slate-600 bg-white hover:bg-slate-100 p-2 rounded-full transition-colors border border-slate-200 shadow-sm"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              {/* Body */}
              <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50 space-y-6">
              

                {activeProfileTab === 'personal' && (
                  <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                      <h4 className="text-sm font-bold tracking-wider text-slate-400 uppercase mb-4 flex items-center gap-2">
                        <User className="h-4 w-4" /> Personal Information
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">Full Name</p>
                          <p className="text-xl font-semibold text-slate-900">{selectedUser.first_name} {selectedUser.last_name}</p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">Email</p>
                          <p className="text-xl font-semibold text-slate-900">{selectedUser.email}</p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">Phone Number</p>
                          <p className="text-xl font-semibold text-slate-900">{selectedUser.phone || selectedUser.reg_details?.phone_number || '-'}</p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">WhatsApp Number</p>
                          <p className="text-xl font-semibold text-slate-900">{selectedUser.reg_details?.whatsapp_number || '-'}</p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">Country of Residence</p>
                          <p className="text-xl font-semibold text-slate-900">{(selectedUser.reg_details as any)?.country || '-'}</p>
                        </div>
                        {selectedUser.role !== 'school' && (
                          <>
                            <div>
                              <p className="text-base font-medium text-slate-500 mb-1">Date of Birth</p>
                              <p className="text-xl font-semibold text-slate-900">{selectedUser.reg_details?.date_of_birth || '-'}</p>
                            </div>
                            <div>
                              <p className="text-base font-medium text-slate-500 mb-1">Education Level</p>
                              <p className="text-xl font-semibold text-slate-900">{selectedUser.reg_details?.education_level || '-'}</p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeProfileTab === 'proficiency' && (
                  <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                      <h4 className="text-sm font-bold tracking-wider text-slate-400 uppercase mb-4 flex items-center gap-2">
                        <Target className="h-4 w-4" /> Proficiency & Goals
                      </h4>
                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">Current German Level</p>
                          <p className="text-xl font-semibold text-slate-900">{selectedUser.reg_details?.current_level || selectedUser.reg_details?.level || '-'}</p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">Primary Goal for Learning German</p>
                          <p className="text-xl font-semibold text-slate-900">{selectedUser.reg_details?.primary_goal || '-'}</p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">Course Interested In</p>
                          <p className="text-xl font-semibold text-slate-900">{selectedUser.reg_details?.course_interested_in || '-'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeProfileTab === 'preferences' && (
                  <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                      <h4 className="text-sm font-bold tracking-wider text-slate-400 uppercase mb-4 flex items-center gap-2">
                        <Sliders className="h-4 w-4" /> Learning Preferences & Details
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">
                            {selectedUser.role === 'school' ? 'Proposed Class Timings' : 'Preferred Class Times'}
                          </p>
                          <p className="text-lg font-semibold text-slate-900">
                            {(() => {
                              const val = selectedUser.reg_details?.preferred_class_times;
                              if (!val) return '-';
                              try { const parsed = JSON.parse(val); return Object.values(parsed)[0] || val; } catch(e) { return val; }
                            })()}
                          </p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">
                            {selectedUser.role === 'school' ? 'Estimated Students' : 'Preferred Class Size'}
                          </p>
                          <p className="text-lg font-semibold text-slate-900">
                            {(() => {
                              const val = selectedUser.reg_details?.preferred_class_size;
                              if (!val) return '-';
                              try { const parsed = JSON.parse(val); return Object.values(parsed)[0] || val; } catch(e) { return val; }
                            })()}
                          </p>
                        </div>
                        <div>
                          <p className="text-base font-medium text-slate-500 mb-1">
                            {selectedUser.role === 'school' ? 'Institution Name' : 'Preferred Format'}
                          </p>
                          <p className="text-lg font-semibold text-slate-900">
                            {(() => {
                              const val = selectedUser.reg_details?.preferred_class_format;
                              if (!val) return '-';
                              try { const parsed = JSON.parse(val); return Object.values(parsed)[0] || val; } catch(e) { return val; }
                            })()}
                          </p>
                        </div>
                        {selectedUser.role !== 'school' && (
                          <div>
                            <p className="text-base font-medium text-slate-500 mb-1">Course Interested In</p>
                            <p className="text-lg font-semibold text-slate-900">{selectedUser.reg_details?.course_interested_in || '-'}</p>
                          </div>
                        )}
                        <div className="sm:col-span-2">
                          <p className="text-base font-medium text-slate-500 mb-1">
                            {selectedUser.role === 'school' ? 'Registration Message' : 'Primary Goal'}
                          </p>
                          <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-slate-800 text-base whitespace-pre-wrap">
                            {selectedUser.reg_details?.primary_goal || 'No message provided.'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeProfileTab === 'account' && (
                  <div className="space-y-6">
                    {/* Active Status Toggle */}
                    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                            <Activity className="h-5 w-5 text-indigo-500" />
                            Account Status
                          </h3>
                          <p className="text-base text-slate-500 mt-2">
                            {selectedUser.is_active !== false 
                               ? "Active students can book classes and access their courses." 
                               : "Inactive students cannot access their courses or book sessions."}
                          </p>
                        </div>
                        <button
                          onClick={() => handleUpdateActiveStatus(selectedUser.id, selectedUser.is_active !== false)}
                          disabled={processingId === selectedUser.id + '_status'}
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            selectedUser.is_active !== false ? 'bg-indigo-600' : 'bg-slate-200'
                          }`}
                        >
                          <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            selectedUser.is_active !== false ? 'translate-x-5' : 'translate-x-0'
                          }`} />
                        </button>
                      </div>
                    </div>

                    {/* Delete Account */}
                    <div className="bg-red-50 border border-red-200 rounded-xl p-6 shadow-sm mt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="text-xl font-semibold text-red-700 flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-red-600" />
                            Danger Zone
                          </h3>
                          <p className="text-base text-red-600/80 mt-2 max-w-xl">
                            Permanently delete this user from the platform and database. 
                            This action cannot be undone, and the user will lose all access, course history, and enrollments.
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            if (window.confirm(`Are you absolutely sure you want to delete ${selectedUser.first_name} ${selectedUser.last_name}?\n\nThis action cannot be undone and will permanently remove them from the database.`)) {
                              handleDeleteUser(selectedUser.id);
                            }
                          }}
                          disabled={processingId === selectedUser.id + '_delete'}
                          className="inline-flex items-center justify-center rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 disabled:opacity-50 whitespace-nowrap"
                        >
                          {processingId === selectedUser.id + '_delete' ? 'Deleting...' : 'Delete User completely'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {activeProfileTab === 'enrollments' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-sm font-bold tracking-wider text-slate-400 uppercase mb-4 flex items-center gap-2">
                        <BookOpen className="h-4 w-4" /> Enrolled Courses
                      </h4>
                      {selectedUser.enrollments && selectedUser.enrollments.length > 0 ? (
                        <div className="grid gap-4 sm:grid-cols-2">
                          {selectedUser.enrollments.map((e, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
                              <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-sm font-semibold bg-blue-50 text-blue-700 mb-2">
                                {e.courses?.level}
                              </span>
                              <h5 className="text-lg font-bold text-slate-800 line-clamp-2 mb-3">{e.courses?.title}</h5>
                              
                              <div className="mb-4 flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                                <span className="text-base font-medium text-slate-500 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Payment Status
                                </span>
                                <select
                                  value={e.payment_status || 'unpaid'}
                                  onChange={(ev) => handleUpdatePaymentStatus(e.id, ev.target.value)}
                                  disabled={processingId === e.id + '_payment'}
                                  className={`text-sm font-semibold px-3 py-1.5 rounded-md border-0 ring-1 ring-inset focus:ring-2 focus:ring-blue-600 ${
                                    (!e.payment_status || e.payment_status === 'unpaid') ? 'bg-red-50 text-red-700 ring-red-600/20' : 
                                    e.payment_status === 'partial' ? 'bg-amber-50 text-amber-700 ring-amber-600/20' :
                                    'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                                  }`}
                                >
                                  <option value="unpaid">Unpaid</option>
                                  <option value="partial">Partial / In Progress</option>
                                  <option value="paid">Paid</option>
                                </select>
                              </div>
                              
                              <div className="space-y-1">
                                <div className="flex justify-between text-sm font-medium">
                                  <span className="text-slate-500">Course Progress</span>
                                  <span className="text-blue-600">
                                    {Math.floor(e.progress || 0)}%
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                  <div 
                                    className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                                    style={{ width: `${Math.floor(e.progress || 0)}%` }}
                                  ></div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-slate-500 bg-slate-100 p-4 rounded-lg italic text-center">{selectedUser.role === 'school' ? 'This school does not have any active course contracts.' : 'This student is not currently enrolled in any courses.'}</p>
                      )}
                    </div>
                  </div>
                )}





                {activeProfileTab === 'notes' && (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm text-center">
                     <MessageSquare className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                     <h4 className="text-lg font-semibold text-slate-700 mb-1">Notes / Remarks</h4>
                     <p className="text-slate-500">Keep private notes for this student.</p>
                     <textarea
                        className="mt-4 w-full h-32 border border-slate-200 rounded-lg p-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                        placeholder="Add a private note about this student's progress..."
                     ></textarea>
                     <div className="mt-3 flex justify-end">
                       <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                         Save Note
                       </button>
                     </div>
                  </div>
                )}
                
              </div>
              
              {/* Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 shrink-0">
                <button 
                  onClick={() => { setSelectedUser(null); setActiveProfileTab('account'); }}
                  className="px-5 py-2.5 rounded-lg text-slate-600 font-medium hover:bg-slate-200 transition-colors"
                >
                  {lang === 'fr' ? 'Fermer le profil' : 'Close Profile'}
                </button>
                <button 
                  onClick={() => handleGenerateLink(selectedUser)}
                  disabled={generatingLinkEmail === selectedUser.email}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
                >
                  {generatingLinkEmail === selectedUser.email ? <Loader2 className="h-4 w-4 animate-spin" /> : <Key className="h-4 w-4" />}
                  {lang === 'fr' ? 'Lien mot de passe' : 'Password Link'}
                </button>
                {selectedUser.phone && (
                  <a 
                    href={`https://wa.me/${selectedUser.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-lg bg-[#25D366] text-white font-medium hover:bg-[#20bd5a] transition-colors shadow-sm flex items-center gap-2"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                )}
                <a href={`mailto:${selectedUser.email}`} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors shadow-sm flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Email
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Direct Password Setup Link Modal */}
      {linkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="p-6 bg-amber-50 border-b border-amber-100 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Key className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {lang === 'fr' ? 'Lien de configuration du mot de passe' : 'Password Setup Link'}
                </h3>
                <p className="text-sm text-slate-600">
                  {linkModal.name} ({linkModal.email})
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'fr'
                  ? 'Ce lien direct permet à l\'étudiant de définir son mot de passe et d\'accéder immédiatement à son compte sans aucune erreur de redirection.'
                  : 'This direct link allows the student to set their password and access their account immediately without any redirection errors.'}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {lang === 'fr' ? 'Lien direct :' : 'Direct Link:'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={linkModal.link}
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 font-mono select-all focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(linkModal.link);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2500);
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
                      copiedLink
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-600 hover:bg-amber-700 text-white'
                    }`}
                  >
                    {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedLink ? (lang === 'fr' ? 'Copié !' : 'Copied!') : (lang === 'fr' ? 'Copier' : 'Copy')}
                  </button>
                </div>
              </div>

              {linkModal.phone && (
                <div className="pt-2">
                  <a
                    href={`https://wa.me/${linkModal.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                      lang === 'fr'
                        ? `Bonjour ${linkModal.name}, voici votre lien direct pour créer votre mot de passe et vous connecter à votre compte Deutsch mit Frau Asma : ${linkModal.link}`
                        : `Hello ${linkModal.name}, here is your direct link to set up your password and log into your Deutsch mit Frau Asma account: ${linkModal.link}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#25D366] text-white font-semibold hover:bg-[#20bd5a] transition-colors shadow-sm"
                  >
                    <MessageCircle className="h-5 w-5" />
                    {lang === 'fr' ? 'Envoyer par WhatsApp' : 'Send via WhatsApp'}
                  </a>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => {
                  setLinkModal(null);
                  setCopiedLink(false);
                }}
                className="px-6 py-2 bg-slate-800 text-white text-sm font-semibold rounded-lg hover:bg-slate-700 transition-colors"
              >
                {lang === 'fr' ? 'Fermer' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
