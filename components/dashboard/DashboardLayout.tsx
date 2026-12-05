import React, { useState } from 'react';
import Image from 'next/image';
import { 
  LogOut, Globe, Menu, X, Home, BookOpen, Users, 
  Settings, UserPlus, DollarSign, FolderOpen, 
  CheckSquare, BarChart, BookMarked, CalendarClock, Calendar, Coffee, Clock, CalendarDays, Layout, Building2
} from 'lucide-react';
import { Language, translations } from '@/lib/translations';

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: string;
  firstName: string | null;
  userEmail: string | null;
  lang: Language;
  setLang: (lang: Language) => void;
  handleLogout: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function DashboardLayout({
  children, userRole, firstName, userEmail, lang, setLang, handleLogout, activeTab, setActiveTab
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const t = translations[lang].dashboard;

  const adminNav = [
    { id: 'overview', label: lang === 'fr' ? "Vue d'ensemble" : 'Overview', icon: Home },
    { id: 'courses', label: t.courses, icon: BookOpen },
    { id: 'schedule', label: t.schedule, icon: CalendarClock },
    { id: 'availability', label: lang === 'fr' ? 'Disponibilités' : 'Set Up Availability', icon: Clock },
    { id: 'timeoff', label: lang === 'fr' ? 'Congés' : 'Add Time Off', icon: Coffee },
    { id: 'pending', label: t.pendingRegistrations, icon: UserPlus },
    { id: 'users', label: t.manageUsers, icon: Users },
    { id: 'edit-landing', label: lang === 'fr' ? "Modifier la page d'accueil" : 'Edit the landing page', icon: Layout },
    { id: 'settings', label: lang === 'fr' ? 'Paramètres' : 'Settings', icon: Settings },
  ];

  const studentNav = [
    { id: 'overview', label: lang === 'fr' ? "Vue d'ensemble" : 'Overview', icon: Home },
    { id: 'courses', label: t.courses, icon: BookOpen },
    { id: 'oneonone', label: lang === 'fr' ? "Réserver un cours 1-à-1" : 'Book 1 on 1', icon: CalendarDays },
    { id: 'profile', label: lang === 'fr' ? "Informations Personnelles" : 'Personal Information', icon: Settings },
  ];

  
  const schoolNav = [
    { id: 'overview', label: lang === 'fr' ? 'Aperçu du Partenariat' : 'Partnership Overview', icon: Building2 },
    { id: 'students', label: lang === 'fr' ? 'Liste des Élèves' : 'Student Roster', icon: Users },
    { id: 'reports', label: lang === 'fr' ? 'Rapports de Progrès' : 'Progress Reports', icon: BarChart },
    { id: 'profile', label: lang === 'fr' ? "Paramètres de l'École" : 'School Settings', icon: Settings },
  ];

  const navItems = userRole === 'admin' ? adminNav : userRole === 'school' ? schoolNav : studentNav;


  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:block
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center px-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Image src="/Logo.png" alt="Logo" width={40} height={40} className="object-contain rounded-full shadow-sm" referrerPolicy="no-referrer" />
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-slate-900 leading-tight uppercase">
                LEARN GERMAN
              </span>
              <span className="text-[10px] text-slate-600 font-medium tracking-wide">
                With Frau Asma
              </span>
            </div>
          </div>
          <button 
            className="ml-auto lg:hidden text-slate-500 hover:text-slate-700"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-1 h-[calc(100vh-4rem)] overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-colors ${
                activeTab === item.id 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <item.icon className={`h-5 w-5 ${activeTab === item.id ? 'text-blue-600' : 'text-slate-400'}`} />
              {item.label}
            </button>
          ))}
          
          <div className="mt-auto pt-4 border-t border-slate-200 flex flex-col gap-1">
            <div className="px-3 py-2 text-sm font-semibold text-slate-400 uppercase tracking-wider">
              System
            </div>
            {/* Language Switcher in Sidebar (Optional) or we can keep it in header */}
            <div className="flex items-center justify-between px-3 py-2">
              <div className="flex items-center gap-3 text-base font-medium text-slate-600">
                <Globe className="h-5 w-5 text-slate-400" />
                {lang === 'fr' ? 'Langue' : 'Language'}
              </div>
              <select 
                className="text-base font-medium text-slate-600 bg-slate-100 rounded border-none outline-none cursor-pointer py-1 px-2"
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
              >
                <option value="en">EN</option>
                <option value="fr">FR</option>
              </select>
            </div>
            
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors mt-2"
            >
              <LogOut className="h-5 w-5 text-slate-400 group-hover:text-red-500" />
              {t.logout}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white/80 backdrop-blur-sm border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              className="lg:hidden text-slate-500 hover:text-slate-700"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-xl font-bold text-slate-800 capitalize hidden sm:block">
              {navItems.find(i => i.id === activeTab)?.label || 'Dashboard'}
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-100 rounded-full px-3 py-1.5 border border-slate-200">
              <div className="h-2 w-2 rounded-full bg-green-500"></div>
              <span className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                {userRole}
              </span>
            </div>
            <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base border border-blue-200">
              {firstName ? firstName.charAt(0).toUpperCase() : userEmail?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
