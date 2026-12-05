'use client';

import React, { useEffect, useState } from 'react';
import { translations, Language } from '@/lib/translations';
import { Users, FileText, ChevronUp, ChevronDown, CalendarClock, UserPlus, Clock, ArrowRight, Loader2, BookOpen, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getAdminDashboardStats, deleteClassAction } from '@/app/actions/admin';
import { format, isAfter, startOfDay, addDays } from 'date-fns';

interface AdminDashboardProps {
  lang: Language;
}

export default function AdminDashboard({ lang }: AdminDashboardProps) {
  const t = translations[lang].dashboard;
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pending: 0,
    students: 0,
    resources: 0,
    upcomingClasses: 0
  });
  const [upcomingSessions, setUpcomingSessions] = useState<any[]>([]);
  const [courseBreakdown, setCourseBreakdown] = useState<any[]>([]);
  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({});


  const handleDeleteClass = async (id: string) => {
    if (confirm('Are you sure you want to delete this class?')) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const result = await deleteClassAction(session.access_token, id);
        if (!result.success) throw new Error(result.error);
        
        setUpcomingSessions(prev => {
           return prev.map(group => {
              return {
                 ...group,
                 sessions: group.sessions.filter((s: any) => s.id !== id)
              };
           }).filter(group => group.sessions.length > 0);
        });
        
        setStats(prev => ({
           ...prev,
           upcomingClasses: Math.max(0, prev.upcomingClasses - 1)
        }));
      } catch (err) {
        console.error('Error deleting class:', err);
        alert('Failed to delete class.');
      }
    }
  };

  const toggleCourse = (courseName: string) => {
    setExpandedCourses(prev => ({
      ...prev,
      [courseName]: !prev[courseName]
    }));
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const { data: { session } } = await supabase.auth.getSession();
        
        let pendingCount = 0;
        let studentCount = 0;
        let resourcesCount = 0;
        let classesData: any[] = [];
        let enrollments: any[] = [];
        
        if (session) {
           const stats = await getAdminDashboardStats(session.access_token);
           pendingCount = stats.pendingCount;
           studentCount = stats.studentCount;
           resourcesCount = stats.resourcesCount;
           classesData = stats.classesData;
           enrollments = stats.enrollments;
        }

        const classesCount = classesData ? classesData.length : 0;
        
        // Parse classes to find 1on1 sessions or format them nicely
        const formattedSessions = (classesData || []).map((cls) => {
          let is1on1 = false;
          let studentName = 'Group Class';
          let level = cls.courses?.level || 'Mixed';
          
          if (!cls.course_id && cls.zoom_link && cls.zoom_link.startsWith('{')) {
            try {
              const parsed = JSON.parse(cls.zoom_link);
              if (parsed.type === '1on1') {
                is1on1 = true;
                studentName = parsed.student_name || 'Exam Prep Student';
                level = parsed.level || 'Custom';
              }
            } catch (e) {}
          } else if (cls.courses?.title) {
            studentName = cls.courses.title;
          }

          return {
            id: cls.id,
            student: studentName,
            is1on1,
            date: format(new Date(cls.schedule_time), 'MMM d, yyyy, h:mm a'),
            level: level,
            rawDate: new Date(cls.schedule_time)
          };
        });

        // 5. Enrollments breakdown
          
        let breakdown: Record<string, number> = {};
        if (enrollments) {
          enrollments.forEach(e => {
            const courseName = e.courses ? `${e.courses.level} - ${e.courses.title}` : 'Unknown Course';
            breakdown[courseName] = (breakdown[courseName] || 0) + 1;
          });
        }
        
        const breakdownArray = Object.keys(breakdown).map(name => ({
          name,
          count: breakdown[name]
        })).sort((a, b) => b.count - a.count);

        setStats({
          pending: pendingCount || 0,
          students: studentCount || 0,
          resources: resourcesCount || 0,
          upcomingClasses: classesCount || 0
        });
        
        // Group sessions by course
        const grouped = formattedSessions.reduce((acc: any, session: any) => {
          const key = session.is1on1 ? 'One-on-one classes' : `${session.level} - ${session.student}`;
          if (!acc[key]) acc[key] = [];
          acc[key].push(session);
          return acc;
        }, {});
        
        const groupedArray = Object.keys(grouped).map(key => ({
          courseTitle: key === 'One-on-one classes' ? (lang === 'fr' ? 'Cours particuliers' : 'One-on-one classes') : key,
          is1on1: key === 'One-on-one classes',
          sessions: grouped[key] // We can show all or slice them
        }));
        
        setUpcomingSessions(groupedArray);
        setCourseBreakdown(breakdownArray);

      } catch (error) {
        console.error("Dashboard fetch error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* Admin Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4">
        
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <UserPlus className="w-16 h-16 text-orange-500" />
          </div>
          <div className="flex items-center gap-3 mb-2 text-slate-500 relative z-10">
            <UserPlus className="h-5 w-5 text-orange-500" />
            <h3 className="font-semibold text-base">{lang === 'fr' ? 'Inscriptions' : 'Pending Reg.'}</h3>
          </div>
          <span className="text-3xl font-bold text-slate-900 relative z-10">
            {loading ? <Loader2 className="h-8 w-8 animate-spin text-slate-300" /> : `${stats.pending}`}
          </span>
          <p className="text-sm text-slate-500 mt-1 relative z-10">{lang === 'fr' ? 'En attente' : 'Needs approval'}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Users className="w-16 h-16 text-blue-500" />
          </div>
          <div className="flex items-center gap-3 mb-2 text-slate-500 relative z-10">
            <Users className="h-5 w-5 text-blue-500" />
            <h3 className="font-semibold text-base">{t.manageUsers}</h3>
          </div>
          <span className="text-3xl font-bold text-slate-900 relative z-10">
            {loading ? <Loader2 className="h-8 w-8 animate-spin text-slate-300" /> : `${stats.students}`}
          </span>
          <p className="text-sm text-slate-500 mt-1 relative z-10">{lang === 'fr' ? 'Inscrits' : 'Total enrolled'}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <CalendarClock className="w-16 h-16 text-red-500" />
          </div>
          <div className="flex items-center gap-3 mb-2 text-slate-500 relative z-10">
            <CalendarClock className="h-5 w-5 text-red-500" />
            <h3 className="font-semibold text-base">{t.schedule}</h3>
          </div>
          <span className="text-3xl font-bold text-slate-900 relative z-10">
            {loading ? <Loader2 className="h-8 w-8 animate-spin text-slate-300" /> : `${stats.upcomingClasses}`}
          </span>
          <p className="text-sm text-slate-500 mt-1 relative z-10">{lang === 'fr' ? 'Dans les 30 jours' : 'Next 30 days'}</p>
        </div>
      </div>

      {/* Split layout for Upcoming Classes and Student Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {/* Upcoming Classes List */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-full">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-lg text-slate-800">{lang === 'fr' ? 'Cours à venir' : 'Upcoming Classes'}</h3>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {loading ? (
                <div className="p-10 flex justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
                </div>
              ) : upcomingSessions.length === 0 ? (
                <div className="p-10 flex flex-col items-center justify-center text-slate-500">
                  <CalendarClock className="h-10 w-10 text-slate-300 mb-3" />
                  <p>{lang === 'fr' ? 'Aucun cours prévu pour les 30 prochains jours.' : 'No upcoming classes in the next 30 days.'}</p>
                </div>
              ) : (
                <div className="max-h-[600px] overflow-y-auto">
                  <div className="p-4 space-y-4">
                  {upcomingSessions.map((group, groupIdx) => (
                    <div key={groupIdx} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                      <button 
                        onClick={() => toggleCourse(group.courseTitle)}
                        className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                      >
                        <div className="flex items-center gap-3">
                          {group.is1on1 ? (
                            <CalendarClock className="h-5 w-5 text-purple-600" />
                          ) : (
                            <BookOpen className="h-5 w-5 text-blue-600" />
                          )}
                          <span className="font-bold text-lg text-slate-900">{group.is1on1 ? (lang === 'fr' ? 'Sessions 1-à-1' : '1-on-1 Sessions') : group.courseTitle}</span>
                          <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">
                            {group.sessions.length} {group.sessions.length === 1 ? (lang === 'fr' ? 'Cours' : 'Class') : (lang === 'fr' ? 'Cours' : 'Classes')}
                          </span>
                        </div>
                        {expandedCourses[group.courseTitle] ? (
                          <ChevronUp className="h-5 w-5 text-slate-500" />
                        ) : (
                          <ChevronDown className="h-5 w-5 text-slate-500" />
                        )}
                      </button>
                      
                      {expandedCourses[group.courseTitle] && (
                        <div className="p-4 bg-white border-t border-slate-200 divide-y divide-slate-100">
                          {group.sessions.map((session: any, i: number) => (
                            <div key={i} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between transition-colors">
                              <div className="flex items-center gap-4">
                                <div className={`h-10 w-10 rounded-full font-bold flex items-center justify-center shrink-0 ${
                                  session.is1on1 
                                    ? 'bg-purple-100 text-purple-700' 
                                    : 'bg-blue-100 text-blue-700'
                                }`}>
                                  {session.is1on1 ? session.student.charAt(0).toUpperCase() : <Clock className="h-4 w-4" />}
                                </div>
                                <div>
                                  {session.is1on1 && (
                                    <h5 className="font-medium text-slate-900">{session.student}</h5>
                                  )}
                                  <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                                    {session.date}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right flex items-center gap-3">
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleDeleteClass(session.id);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                  title="Delete class"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                                <span className="inline-flex items-center rounded-md bg-slate-50 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
                                  {format(session.rawDate, 'EEEE')}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Student Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200">
            <h3 className="font-semibold text-lg text-slate-800 flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-500" />
              {lang === 'fr' ? 'Étudiants par Cours' : 'Students by Class'}
            </h3>
          </div>
          <div className="p-6 flex-1">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
              </div>
            ) : courseBreakdown.length === 0 ? (
              <p className="text-slate-500 text-center mt-10">{lang === 'fr' ? 'Aucune inscription pour le moment.' : 'No enrollments yet.'}</p>
            ) : (
              <div className="space-y-4">
                {courseBreakdown.map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm font-medium mb-1.5">
                      <span className="text-slate-700">{item.name}</span>
                      <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">{item.count}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-indigo-500 h-2 rounded-full" 
                        style={{ width: `${Math.min(100, (item.count / Math.max(1, stats.students)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
                
                {/* 1-on-1 estimate */}
                <div className="pt-4 mt-4 border-t border-slate-100"> 
                  <div className="flex justify-between text-sm font-medium mb-1.5">
                      <span className="text-slate-700">{lang === 'fr' ? 'Sessions 1-à-1 à venir' : 'Upcoming 1-on-1 Sessions'}</span>
                      <span className="text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md">
                        {upcomingSessions.filter(s => s.is1on1).length}
                      </span>
                    </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
