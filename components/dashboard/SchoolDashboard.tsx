"use client";

import React, { useState } from 'react';
import { 
  Building2, Users, LineChart, FileText, ArrowRight, Mail, MessageCircle,
  LayoutDashboard, ClipboardList, TrendingUp, Search, Filter, Download,
  CheckCircle2, XCircle, Clock
} from 'lucide-react';
import { Language } from '@/lib/translations';

interface SchoolDashboardProps {
  lang: Language;
  activeTab?: string;
}

export default function SchoolDashboard({ lang, activeTab = 'overview' }: SchoolDashboardProps) {
  const currentView = activeTab === 'students' ? 'roster' : activeTab;
  const [searchQuery, setSearchQuery] = useState('');

  // Mock data for visual demonstration
  const mockStudents = [
    { id: 1, name: 'Alice Dubois', level: 'A1', group: 'Mon/Wed Afternoon', attendance: '92%', status: 'Active' },
    { id: 2, name: 'Marc Tremblay', level: 'A2', group: 'Tue/Thu Evening', attendance: '88%', status: 'Active' },
    { id: 3, name: 'Sophie Martin', level: 'B1', group: 'Weekend Intensive', attendance: '100%', status: 'Active' },
    { id: 4, name: 'Jean Rousseau', level: 'A1', group: 'Mon/Wed Afternoon', attendance: '45%', status: 'At Risk' },
  ];

  const mockReports = [
    { id: 1, title: 'August 2026 Monthly Progress', date: 'Aug 31, 2026', type: 'Monthly Report', status: 'Available' },
    { id: 2, title: 'Mid-term Assessment - A1 Group', date: 'Aug 15, 2026', type: 'Assessment', status: 'Available' },
    { id: 3, title: 'July 2026 Monthly Progress', date: 'Jul 31, 2026', type: 'Monthly Report', status: 'Available' },
  ];

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{lang === 'fr' ? 'Élèves Inscrits' : 'Enrolled Students'}</p>
              <h3 className="text-2xl font-bold text-slate-900">4</h3>
            </div>
          </div>
          <p className="text-sm text-slate-600">{lang === 'fr' ? 'Vos élèves actifs.' : 'Your active students.'}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{lang === 'fr' ? 'Contrats Actifs' : 'Active Contracts'}</p>
              <h3 className="text-2xl font-bold text-slate-900">1</h3>
            </div>
          </div>
          <p className="text-sm text-slate-600">{lang === 'fr' ? 'Votre partenariat B2B a été approuvé.' : 'Your B2B partnership is approved.'}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600">
              <LineChart className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{lang === 'fr' ? 'Rapports Disponibles' : 'Available Reports'}</p>
              <h3 className="text-2xl font-bold text-slate-900">3</h3>
            </div>
          </div>
          <p className="text-sm text-slate-600">{lang === 'fr' ? "Consultez l'onglet Rapports." : 'Check the Reports tab.'}</p>
        </div>
      </div>

      <div className="bg-[#1A365D] rounded-xl text-white p-8">
        <div className="max-w-3xl">
          <h3 className="text-2xl font-bold mb-4">
            {lang === 'fr' ? 'Bienvenue sur votre portail B2B' : 'Welcome to your B2B Portal'}
          </h3>
          <p className="text-blue-100 mb-6 text-lg">
            {lang === 'fr' 
              ? 'Frau Asma va préparer un programme personnalisé basé sur vos exigences. Vous recevrez bientôt un e-mail avec la proposition de devis et les détails du programme.' 
              : 'Frau Asma will prepare a customized curriculum based on your requirements. You will receive an email shortly with the quote proposal and curriculum details.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a href="mailto:learngermanonline25@gmail.com" className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-[#DD0000] hover:bg-red-700 font-medium transition-colors">
              <Mail className="w-5 h-5 mr-2" />
              {lang === 'fr' ? 'Par e-mail' : 'Email Contact'}
            </a>
            <a href="https://wa.me/213775608204" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-green-500 hover:bg-green-600 font-medium transition-colors text-white">
              <MessageCircle className="w-5 h-5 mr-2" />
              {lang === 'fr' ? 'Contacter via WhatsApp' : 'Contact via WhatsApp'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );

  const renderRoster = () => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-xl font-bold text-slate-800">
          {lang === 'fr' ? 'Liste des Élèves' : 'Student Roster'}
        </h3>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder={lang === 'fr' ? 'Rechercher...' : 'Search students...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none w-full sm:w-64"
            />
          </div>
          <button className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
              <th className="px-6 py-4 font-medium">{lang === 'fr' ? "Nom de l'Élève" : 'Student Name'}</th>
              <th className="px-6 py-4 font-medium">{lang === 'fr' ? 'Niveau' : 'Level'}</th>
              <th className="px-6 py-4 font-medium">{lang === 'fr' ? 'Groupe' : 'Group'}</th>
              <th className="px-6 py-4 font-medium">{lang === 'fr' ? 'Assiduité' : 'Attendance'}</th>
              <th className="px-6 py-4 font-medium">{lang === 'fr' ? 'Statut' : 'Status'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {mockStudents.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).map((student) => (
              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="font-medium text-slate-900">{student.name}</div>
                </td>
                <td className="px-6 py-4 text-slate-600">
                  <span className="inline-flex items-center justify-center px-2.5 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-semibold">
                    {student.level}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-600 text-sm">{student.group}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${parseInt(student.attendance) > 80 ? 'bg-green-500' : 'bg-amber-500'}`} 
                        style={{ width: student.attendance }}
                      />
                    </div>
                    <span className="text-sm text-slate-600 font-medium">{student.attendance}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    student.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {student.status === 'Active' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                    {student.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderReports = () => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200">
        <h3 className="text-xl font-bold text-slate-800">
          {lang === 'fr' ? 'Rapports de Progrès' : 'Progress Reports'}
        </h3>
        <p className="text-slate-500 text-sm mt-1">
          {lang === 'fr' 
            ? "Téléchargez et consultez les rapports mensuels et les résultats d'évaluation de vos élèves." 
            : 'Download and view monthly reports and assessment results for your students.'}
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        {mockReports.map((report) => (
          <div key={report.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">{report.title}</h4>
                <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {report.date}
                  </span>
                  <span>•</span>
                  <span>{report.type}</span>
                </div>
              </div>
            </div>
            <button className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 hover:text-blue-600 transition-colors w-full sm:w-auto shadow-sm">
              <Download className="w-4 h-4" />
              {lang === 'fr' ? 'Télécharger PDF' : 'Download PDF'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Content */}
      <div className="">
        {currentView === 'overview' && renderOverview()}
        {currentView === 'roster' && renderRoster()}
        {currentView === 'reports' && renderReports()}
      </div>
    </div>
  );
}
