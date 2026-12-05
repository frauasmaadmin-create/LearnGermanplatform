'use client';
import React, { useState, useEffect } from 'react';
import { translations, Language } from '@/lib/translations';
import { Book, CalendarClock, Video, SpellCheck, PencilLine, BarChart3, Trophy, Flame, Clock, PlayCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface StudentDashboardProps {
  lang: Language;
}

export default function StudentDashboard({ lang }: StudentDashboardProps) {
  const t = translations[lang].dashboard;
  const [upcomingClasses, setUpcomingClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        
        const { data: enrollments } = await supabase.from('enrollments').select('course_id').eq('student_id', user.id);
        const enrolledIds = enrollments?.map(e => e.course_id) || [];
        
        let allMyClasses: any[] = [];
        
        if (enrolledIds.length > 0) {
          const { data: groupClasses } = await supabase
            .from('classes')
            .select('*, course:courses(title, level)')
            .in('course_id', enrolledIds)
            .gte('schedule_time', new Date().toISOString());
          if (groupClasses) allMyClasses = [...allMyClasses, ...groupClasses];
        }
        
        const { data: potential1on1 } = await supabase
            .from('classes')
            .select('*')
            .is('course_id', null)
            .gte('schedule_time', new Date().toISOString());
            
        if (potential1on1) {
            const my1on1 = potential1on1.filter(cls => {
                if (cls.zoom_link && cls.zoom_link.startsWith('{')) {
                    try {
                        const parsed = JSON.parse(cls.zoom_link);
                        return parsed.type === '1on1' && parsed.student_id === user.id;
                    } catch(e) { return false; }
                }
                return false;
            });
            allMyClasses = [...allMyClasses, ...my1on1];
        }

        allMyClasses.sort((a, b) => new Date(a.schedule_time).getTime() - new Date(b.schedule_time).getTime());
        setUpcomingClasses(allMyClasses);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Column */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        
        {/* Welcome Banner */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl shadow-md p-8 text-white relative overflow-hidden">
          {/* Decorative shapes */}
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-48 h-48 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 right-1/4 w-32 h-32 rounded-full bg-blue-400/20 blur-xl"></div>
          
          <div className="relative z-10 flex flex-col h-full justify-between">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-white/70" />
              </div>
            ) : (
              <div>
                <h2 className="text-3xl font-bold mb-2">
                  {lang === 'fr' ? 'Bon retour !' : 'Welcome Back!'}
                </h2>
                {upcomingClasses.length > 0 ? (
                  <p className="text-blue-100 max-w-md text-lg">
                    {lang === 'fr' ? (
                      <>Vous avez <span className="font-bold text-white">{upcomingClasses.length}</span> cours à venir. Continuez sur cette belle lancée !</>
                    ) : (
                      <>You have <span className="font-bold text-white">{upcomingClasses.length}</span> upcoming {upcomingClasses.length === 1 ? 'class' : 'classes'} scheduled. Keep up the great momentum!</>
                    )}
                  </p>
                ) : (
                  <p className="text-blue-100 max-w-md">
                    {lang === 'fr' 
                      ? "Vous n'avez aucun cours prévu pour le moment. Allez dans l'onglet Cours pour vous inscrire ou vérifier votre emploi du temps."
                      : "You don't have any upcoming classes right now. Head over to the Courses tab to enroll or check your schedule."}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Classes List */}
        {!loading && upcomingClasses.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200">
               <h3 className="font-bold text-slate-800 flex items-center gap-2">
                 <CalendarClock className="h-5 w-5 text-blue-600" />
                 {lang === 'fr' ? 'Mes Cours à venir' : 'My Upcoming Classes'}
               </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingClasses.map((cls, idx) => {
                const dateObj = new Date(cls.schedule_time);
                let is1on1 = false;
                let zoomLink = cls.zoom_link;
                let title = cls.course?.title || (lang === 'fr' ? 'Cours Collectif' : 'Group Class');
                let level = cls.course?.level || '';

                let lessonName = '';
                if (cls.zoom_link && cls.zoom_link.startsWith('{')) {
                  try {
                    const parsed = JSON.parse(cls.zoom_link);
                    if (parsed.type === '1on1') {
                      is1on1 = true;
                      zoomLink = ''; 
                      title = lang === 'fr' ? "Session de Cours particuliers" : 'One-on-one Session';
                      level = parsed.level || 'Custom';
                    } else {
                      zoomLink = parsed.zoom_link || '';
                      if (parsed.lesson_title) {
                        lessonName = parsed.lesson_title;
                      }
                    }
                  } catch(e) {}
                }

                return (
                  <div key={cls.id || idx} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className={`h-8 w-8 rounded flex items-center justify-center font-bold text-sm ${is1on1 ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                          {is1on1 ? '1:1' : 'Grp'}
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-base">{title} <span className="font-normal text-slate-500">({level})</span></h3>
                          {lessonName && (
                            <p className="text-xs font-semibold text-purple-700 mt-0.5">
                              {lessonName}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-4 text-base font-medium mt-1">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <CalendarClock className="h-4 w-4 text-slate-400" />
                          {dateObj.toLocaleDateString()} at {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                       {zoomLink && !zoomLink.startsWith('{') ? (
                         <a href={zoomLink} target="_blank" rel="noopener noreferrer" className="bg-white text-blue-700 border border-slate-200 hover:bg-blue-50 px-4 py-2 rounded-lg font-bold transition-colors shadow-sm flex items-center gap-2 text-sm">
                           <Video className="h-4 w-4" /> {lang === 'fr' ? 'Rejoindre' : 'Join'}
                         </a>
                       ) : (
                         <span className="text-sm font-medium text-slate-500 px-4 py-2 border border-slate-200 rounded-lg bg-slate-50">
                           {is1on1 ? (lang === 'fr' ? 'Lien en attente' : 'Link pending') : (lang === 'fr' ? 'En présentiel' : 'In-person')}
                         </span>
                       )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Side Panel */}
      <div className="flex flex-col gap-6">
        
        {/* Current Level Profile */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col items-center text-center">
          <div className="h-20 w-20 bg-blue-100 rounded-full border-4 border-white shadow-md flex items-center justify-center mb-4 relative">
             <Trophy className="h-8 w-8 text-blue-600" />
             <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white text-sm font-bold px-2 py-0.5 rounded-full border-2 border-white shadow-sm">
               Top 10%
             </div>
          </div>
          <h2 className="text-xl font-bold text-slate-900">{lang === 'fr' ? 'Niveau A1' : 'A1 Level'}</h2>
          <p className="text-sm font-medium text-blue-600 uppercase tracking-wide mt-1">
            {lang === 'fr' ? 'Allemand Débutant' : 'Beginner German'}
          </p>
          <div className="w-full h-px bg-slate-100 my-4"></div>
          <div className="text-center">
            <p className="text-sm text-slate-600 mb-2">
              {lang === 'fr' 
                ? "Continuez votre bon travail ! Vous faites d'excellents progrès."
                : "Keep up the great work! You're making excellent progress."}
            </p>
            <div className="w-full flex justify-between text-base text-slate-500">
              <span>{lang === 'fr' ? 'Prochaine étape :' : 'Next milestone:'}</span>
              <span className="font-bold text-slate-900">{lang === 'fr' ? 'Niveau A2' : 'A2 Level'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
