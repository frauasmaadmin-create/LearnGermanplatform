'use client';

import React, { useState, useEffect } from 'react';
import { translations, Language } from '@/lib/translations';
import { ChevronLeft, PlayCircle, FileText, CheckCircle2, Lock, BookOpen, Clock, Video, Mic, Download, Loader2, ChevronDown, ChevronRight, CheckSquare, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface StudentCourseDetailProps {
  courseId: string;
  onBack: () => void;
  lang: Language;
}

const localizeActivityTitle = (title: string, lang: Language) => {
  if (lang !== 'fr') return title;
  if (title === 'Listening Practice') return "Pratique de l'écoute";
  if (title === 'Speaking Practice') return "Expression orale";
  if (title === 'Knowledge Check (Quiz)') return "Contrôle des connaissances (Quiz)";
  if (title.startsWith('Topic:')) return title.replace(/^Topic:/i, 'Thème :');
  if (title.startsWith('Skills:')) return title.replace(/^Skills:/i, 'Compétences :');
  if (title.startsWith('Word Fields:')) return title.replace(/^Word Fields:/i, 'Champs lexicaux :');
  if (title.startsWith('Grammar:')) return title.replace(/^Grammar:/i, 'Grammaire :');
  return title;
};

const localizeModuleTitle = (title: string, lang: Language) => {
  if (lang !== 'fr') return title;
  if (/^Unit\s+/i.test(title)) {
    return title.replace(/^Unit\s+/i, 'Unité ');
  }
  return title;
};

const localizeLessonTitle = (title: string, lang: Language) => {
  if (lang !== 'fr') return title;
  if (/^Lesson\s+/i.test(title)) {
    return title.replace(/^Lesson\s+/i, 'Leçon ');
  }
  return title;
};

export default function StudentCourseDetail({ courseId, onBack, lang }: StudentCourseDetailProps) {
  const [course, setCourse] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function loadCourseData() {
      try {
        setLoading(true);
        // Load course details
        const { data: courseData, error: courseError } = await supabase
          .from('courses')
          .select('*')
          .eq('id', courseId)
          .single();
          
        if (courseError) throw courseError;
        
        let localizedCourse = courseData;
        if (lang === 'fr') {
          const frTrans = courseData.marketing_details?.translations?.fr || {};
          const standardCourse = (translations.fr.landing.courseDetails as any)?.[courseData.level];
          const levelTitles: Record<string, string> = {
            A1: 'Grand Débutant (Fondations)',
            A2: 'Élémentaire (Intermédiaire de Survie)',
            B1: 'Utilisateur Indépendant',
            B2: 'Utilisateur Avancé',
            C1: 'Utilisateur Expérimenté / Autonome',
            '1on1': 'Cours particuliers'
          };

          localizedCourse = {
            ...courseData,
            title: frTrans.title || levelTitles[courseData.level] || standardCourse?.title || courseData.title,
            description: frTrans.description || standardCourse?.description || courseData.description,
            marketing_details: {
              ...(courseData.marketing_details || {}),
              hours: frTrans.hours || courseData.marketing_details?.hours,
              duration: frTrans.duration || courseData.marketing_details?.duration,
              capacity: frTrans.capacity || courseData.marketing_details?.capacity,
              material: frTrans.material || courseData.marketing_details?.material,
              remarks: frTrans.remarks || courseData.marketing_details?.remarks,
              goodToKnow: frTrans.goodToKnow || courseData.marketing_details?.goodToKnow,
              classesPerWeek: frTrans.classesPerWeek || courseData.marketing_details?.classesPerWeek,
              classDuration: frTrans.classDuration || courseData.marketing_details?.classDuration,
              scheduleInfo: frTrans.scheduleInfo || courseData.marketing_details?.scheduleInfo,
              nextStartingDate: frTrans.nextStartingDate || courseData.marketing_details?.nextStartingDate
            }
          };
        }
        setCourse(localizedCourse);

        // Load modules
        const { data: mods, error: modsErr } = await supabase
          .from('course_modules')
          .select('*')
          .eq('course_id', courseId)
          .order('order_index', { ascending: true });
          
        if (modsErr) throw modsErr;

        if (mods && mods.length > 0) {
          const { data: lessData, error: lessErr } = await supabase
            .from('course_lessons')
            .select('*')
            .in('module_id', mods.map(m => m.id))
            .order('order_index', { ascending: true });
            
          if (lessErr) throw lessErr;

          let activitiesData: any[] = [];
          try {
            const { data: acts, error: actsErr } = await supabase
              .from('course_activities')
              .select('*')
              .in('lesson_id', (lessData || []).map(l => l.id))
              .order('order_index', { ascending: true });
            if (!actsErr && acts) activitiesData = acts;
          } catch (e) {
            console.warn("course_activities table might not exist");
          }

          const modulesWithLessons = mods.map((m, index) => {
            const modLessons = (lessData || []).filter(l => l.module_id === m.id).map(l => ({
              ...l,
              activities: activitiesData.filter(a => a.lesson_id === l.id)
            }));
            
            return {
              ...m,
              status: index === 0 ? 'current' : 'locked',
              lessons: modLessons
            };
          });
          
          setModules(modulesWithLessons);
          
          // Expand first lesson of first module by default
          if (modulesWithLessons.length > 0 && modulesWithLessons[0].lessons.length > 0) {
             setExpandedLessons({ [modulesWithLessons[0].lessons[0].id]: true });
          }
        } else {
          setModules([]);
        }

        // Load resources
        // CMS info fetching removed as courses table is now the single source of truth
      } catch (err) {
        console.error('Error loading course:', err);
      } finally {
        setLoading(false);
      }
    }
    
    loadCourseData();
  }, [courseId]);

  const toggleLesson = (id: string) => {
    setExpandedLessons(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="h-4 w-4" />;
      case 'quiz': return <CheckSquare className="h-4 w-4" />;
      case 'audio': return <Mic className="h-4 w-4" />;
      case 'document': return <FileText className="h-4 w-4" />;
      default: return <BookOpen className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6 items-center justify-center py-20">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        <p className="text-slate-500 font-medium">
          {lang === 'fr' ? 'Chargement des détails du cours...' : 'Loading course details...'}
        </p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex flex-col gap-6">
        <button onClick={onBack} className="flex items-center gap-2 text-base font-semibold text-slate-500 hover:text-slate-800 transition-colors w-fit">
          <ChevronLeft className="h-4 w-4" /> {lang === 'fr' ? 'Retour aux cours' : 'Back to Courses'}
        </button>
        <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
          <p className="text-slate-500 font-medium">{lang === 'fr' ? 'Cours introuvable.' : 'Course not found.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-base font-semibold text-slate-500 hover:text-slate-800 transition-colors w-fit"
      >
        <ChevronLeft className="h-4 w-4" /> {lang === 'fr' ? 'Retour aux cours' : 'Back to Courses'}
      </button>
      
      {/* Hero Section */}
      <div className="bg-slate-900 rounded-2xl p-8 text-white relative overflow-hidden flex flex-col md:flex-row gap-8 justify-between items-center shadow-lg">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
        <div className="relative z-10 flex-1">
          <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-bold uppercase tracking-wider mb-4 text-blue-200">
            {lang === 'fr' ? `NIVEAU ${course.level}` : `${course.level} Level`}
          </div>
          <h1 className="text-3xl font-bold mb-3">{course.title}</h1>
          <p className="text-slate-300 max-w-xl mb-6">{course.description || (lang === 'fr' ? "Aucune description fournie." : "No description provided.")}</p>
        </div>
        
        <div className="relative z-10 bg-white/10 backdrop-blur-md border border-white/10 rounded-xl p-6 w-full md:w-64 shrink-0 flex flex-col items-center text-center">
          <div className="text-4xl font-bold text-white mb-2">0%</div>
          <div className="text-base font-medium text-slate-300 mb-4">
            {lang === 'fr' ? 'Cours terminé' : 'Course Completed'}
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden mb-2">
            <div className="h-2 rounded-full bg-blue-500" style={{ width: `0%` }}></div>
          </div>
          <div className="text-base text-slate-400">
            {modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0)} {lang === 'fr' ? 'Leçons' : 'Lessons'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-2">
        {/* Curriculum Column */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <h2 className="text-xl font-bold text-slate-900">{lang === 'fr' ? 'Programme' : 'Curriculum'}</h2>
          
          <div className="flex flex-col gap-6">
            {modules.length === 0 ? (
              <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                <BookOpen className="h-8 w-8 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">
                  {lang === 'fr' ? 'Le programme est en cours de mise à jour.' : 'Curriculum is currently being updated.'}
                </p>
              </div>
            ) : (
              modules.map((mod) => (
                <div key={mod.id} className={`flex flex-col gap-3`}>
                  <div className="flex items-center gap-3 mb-2">
                    {mod.status === 'completed' ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                    ) : mod.status === 'locked' ? (
                      <Lock className="h-5 w-5 text-slate-400" />
                    ) : (
                      <div className="h-6 w-6 rounded-full border-2 border-blue-600 flex items-center justify-center bg-blue-50">
                        <div className="h-2.5 w-2.5 bg-blue-600 rounded-full"></div>
                      </div>
                    )}
                    <h3 className={`font-bold text-xl ${mod.status === 'locked' ? 'text-slate-500' : 'text-slate-900'}`}>
                      {localizeModuleTitle(mod.title, lang)}
                    </h3>
                  </div>
                  
                  <div className="flex flex-col gap-3 pl-2 sm:pl-9">
                    {(mod.lessons || []).map((lesson: any) => (
                      <div key={lesson.id} className={`bg-white rounded-xl border ${mod.status === 'locked' ? 'border-slate-200 opacity-75' : 'border-slate-200 shadow-sm hover:border-blue-300 transition-colors'} overflow-hidden`}>
                        <div 
                          className={`p-4 flex items-center justify-between cursor-pointer ${mod.status === 'locked' ? 'bg-slate-50' : 'hover:bg-slate-50'}`}
                          onClick={() => { if(mod.status !== 'locked') toggleLesson(lesson.id) }}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${mod.status === 'locked' ? 'bg-slate-100 text-slate-400' : 'bg-blue-50 text-blue-600'}`}>
                              {expandedLessons[lesson.id] ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                            </div>
                            <div>
                              <div className={`font-bold ${mod.status === 'locked' ? 'text-slate-500' : 'text-slate-800'}`}>
                                {localizeLessonTitle(lesson.title, lang)}
                              </div>
                              <div className="text-sm text-slate-500 mt-0.5">
                                {lesson.activities?.length || 0} {lang === 'fr' ? 'activités' : 'activities'}
                              </div>
                            </div>
                          </div>
                          {mod.status === 'locked' && <Lock className="h-4 w-4 text-slate-300" />}
                        </div>
                        
                        {expandedLessons[lesson.id] && mod.status !== 'locked' && (
                          <div className="border-t border-slate-100 bg-slate-50/50 p-2 divide-y divide-slate-100">
                            {(lesson.activities || []).map((act: any) => (
                              <div key={act.id} className="p-3 pl-4 flex items-center justify-between group hover:bg-white rounded-lg transition-colors cursor-pointer">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-white rounded shadow-sm text-blue-600 border border-slate-100 group-hover:border-blue-200">
                                    {getActivityIcon(act.type)}
                                  </div>
                                  <div>
                                    <span className="font-medium text-slate-700 group-hover:text-blue-700 transition-colors">
                                      {localizeActivityTitle(act.title, lang)}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                                    <Clock className="h-3 w-3" /> {act.duration || '5 min'}
                                  </span>
                                  <button className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-600">
                                    <PlayCircle className="h-5 w-5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                            {(lesson.activities || []).length === 0 && (
                              <div className="p-4 text-center text-sm text-slate-500 italic">
                                {lang === 'fr' ? 'Aucune activité disponible pour le moment.' : 'No activities available yet.'}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    {(mod.lessons || []).length === 0 && (
                      <div className="p-4 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 text-sm italic">
                        {lang === 'fr' ? 'Aucune leçon dans cette unité pour le moment.' : 'No lessons in this unit yet.'}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="flex flex-col gap-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-900 mb-4">{lang === 'fr' ? 'Informations sur le cours' : 'Course Info'}</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <BookOpen className="h-5 w-5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-base font-semibold text-slate-900">{lang === 'fr' ? 'Professeur' : 'Instructor'}</div>
                  <div className="text-base text-slate-500">Frau Asma</div>
                </div>
              </li>
              {course?.marketing_details?.duration && (
              <li className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-base font-semibold text-slate-900">{lang === 'fr' ? 'Durée' : 'Duration'}</div>
                  <div className="text-base text-slate-500">{course.marketing_details.duration}</div>
                </div>
              </li>
              )}
              {course?.marketing_details?.capacity && (
              <li className="flex items-start gap-3">
                <Users className="h-5 w-5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-base font-semibold text-slate-900">{lang === 'fr' ? 'Capacité' : 'Capacity'}</div>
                  <div className="text-base text-slate-500">{course.marketing_details.capacity}</div>
                </div>
              </li>
              )}
              {course?.marketing_details?.material && (
              <li className="flex items-start gap-3">
                <FileText className="h-5 w-5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-base font-semibold text-slate-900">{lang === 'fr' ? 'Support de cours' : 'Material'}</div>
                  <div className="text-base text-slate-500">{course.marketing_details.material}</div>
                </div>
              </li>
              )}
              {course?.marketing_details?.scheduleInfo && (
              <li className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-base font-semibold text-slate-900">{lang === 'fr' ? 'Horaires' : 'Schedule'}</div>
                  <div className="text-base text-slate-500">{course.marketing_details.scheduleInfo}</div>
                </div>
              </li>
              )}
            </ul>
          </div>
          
          </div>
      </div>
    </div>
  );
}
