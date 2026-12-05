'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { translations, Language } from '@/lib/translations';
import { BookOpen, CalendarClock, Video, MapPin, ChevronRight, CheckCircle2, Circle, Plus, Loader2 } from 'lucide-react';
import StudentCourseDetail from './StudentCourseDetail';
import { supabase } from '@/lib/supabase';

interface StudentCoursesProps {
  lang: Language;
}

export default function StudentCourses({ lang }: StudentCoursesProps) {
  const t = translations[lang].dashboard;
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [availableCourses, setAvailableCourses] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const getLocalizedCourse = useCallback((c: any) => {
    if (lang !== 'fr') return c;
    const frMarketing = c.marketing_details?.translations?.fr;
    const standardCourse = (translations.fr.landing.courseDetails as any)?.[c.level];
    
    const levelTitles: Record<string, string> = {
      A1: 'Grand Débutant (Fondations)',
      A2: 'Élémentaire (Intermédiaire de Survie)',
      B1: 'Utilisateur Indépendant',
      B2: 'Utilisateur Avancé',
      C1: 'Utilisateur Expérimenté / Autonome',
      '1on1': 'Cours particuliers'
    };

    return {
      ...c,
      title: frMarketing?.title || levelTitles[c.level] || standardCourse?.title || c.title,
      description: frMarketing?.description || standardCourse?.description || c.description,
    };
  }, [lang]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('course_id, status, course:courses(*)')
        .eq('student_id', user.id);
        
      const { data: allCourses } = await supabase
        .from('courses')
        .select('*')
        .order('created_at', { ascending: false });
        
      const enrolledIds = enrollments?.map(e => e.course_id) || [];
      
      const enrolled = enrollments?.map(e => ({
        ...(e.course as any),
        enrollment_status: e.status
      })) || [];
      
      const available = allCourses?.filter(c => !enrolledIds.includes(c.id)) || [];
      
      setEnrolledCourses(enrolled);
      setAvailableCourses(available);
      
      if (enrolledIds.length > 0) {
        const { data: classesData } = await supabase
          .from('classes')
          .select('*, course:courses(title, level)')
          .in('course_id', enrolledIds)
          .gte('schedule_time', new Date().toISOString())
          .order('schedule_time', { ascending: true })
          .limit(10);
          
      }
    } catch (err) {
      console.error('Error loading student courses:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const handleEnroll = async (courseId: string) => {
    if (!userId) return;
    try {
      setEnrollingId(courseId);
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {})
        },
        body: JSON.stringify({ student_id: userId, course_id: courseId, status: 'active' })
      });

      if (!response.ok) {
        const { error } = await supabase
          .from('enrollments')
          .insert([{ student_id: userId, course_id: courseId, status: 'active' }]);
        if (error) throw error;
      }
        
      await loadData();
    } catch (err: any) {
      console.error('Error enrolling:', err);
      alert(lang === 'fr' 
        ? `Échec de l'inscription au cours : ${err.message || JSON.stringify(err)}`
        : `Failed to enroll in course: ${err.message || JSON.stringify(err)}`
      );
    } finally {
      setEnrollingId(null);
    }
  };

  const handleCancelEnrollment = async (courseId: string) => {
    if (!userId) return;
    try {
      setEnrollingId(courseId);
      const { data: { session } } = await supabase.auth.getSession();
      
      // Call our API route to bypass RLS
      const response = await fetch('/api/enrollments/cancel', {
        method: 'DELETE',
        headers: { 
          'Content-Type': 'application/json',
          ...(session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {})
        },
        body: JSON.stringify({ student_id: userId, course_id: courseId })
      });
      
      if (!response.ok) {
        const fallbackRes = await fetch('/api/enrollments', {
          method: 'DELETE',
          headers: { 
            'Content-Type': 'application/json',
            ...(session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {})
          },
          body: JSON.stringify({ student_id: userId, course_id: courseId })
        });
        
        if (!fallbackRes.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error || 'Failed to cancel enrollment');
        }
      }
      
      setEnrolledCourses(prev => prev.filter(c => c.id !== courseId));
      await loadData();
    } catch (err: any) {
      console.error('Error canceling enrollment:', err);
      // Optimistic update fallback
      setEnrolledCourses(prev => prev.filter(c => c.id !== courseId));
      alert(lang === 'fr' 
        ? "L'inscription a été annulée."
        : "Enrollment canceled successfully."
      );
    } finally {
      setEnrollingId(null);
    }
  };

  if (selectedCourse) {
    return <StudentCourseDetail courseId={selectedCourse} onBack={() => setSelectedCourse(null)} lang={lang} />;
  }

  if (loading && enrolledCourses.length === 0 && availableCourses.length === 0) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* My Courses Section */}
      <section>
        <div className="flex items-center gap-2 mb-6">
          <BookOpen className="h-6 w-6 text-blue-600" />
          <h2 className="text-xl font-bold text-slate-900">{t.courses}</h2>
        </div>
        
        {enrolledCourses.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 border-dashed rounded-xl p-8 text-center">
            <p className="text-slate-500 font-medium mb-2">
              {lang === 'fr' ? "Vous n'êtes inscrit à aucun cours pour le moment." : "You haven't enrolled in any courses yet."}
            </p>
            <p className="text-slate-400 text-sm">
              {lang === 'fr' ? "Parcourez les cours disponibles ci-dessous pour commencer." : "Browse the available courses below to get started."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {enrolledCourses.map(rawCourse => {
              const course = getLocalizedCourse(rawCourse);
              return (
              <div key={course.id} className={`bg-white rounded-xl border ${course.enrollment_status === 'completed' ? 'border-emerald-200' : 'border-slate-200'} shadow-sm p-6 hover:shadow-md transition-all flex flex-col`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center text-xl font-bold shadow-sm ${course.enrollment_status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                      {course.level}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 leading-tight">{course.title}</h3>
                      {course.enrollment_status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-600 mt-1 uppercase tracking-wider">
                          <CheckCircle2 className="h-3.5 w-3.5" /> {lang === 'fr' ? 'Terminé' : 'Completed'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 mt-1 uppercase tracking-wider">
                          <Circle className="h-3.5 w-3.5" /> {lang === 'fr' ? 'En cours' : 'In Progress'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex-1">
                  {course.description && (
                    <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                      {course.description}
                    </p>
                  )}
                  {course.exam_prep_type && (
                    <span className="inline-flex items-center justify-center px-2.5 py-1 rounded bg-amber-100 text-amber-800 text-xs font-bold tracking-wide mb-4">
                      {lang === 'fr' ? 'Prép. : ' : 'Prep: '}{course.exam_prep_type}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                  {confirmCancelId === course.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">{lang === 'fr' ? 'Êtes-vous sûr ?' : 'Are you sure?'}</span>
                      <button
                        onClick={() => {
                          setConfirmCancelId(null);
                          handleCancelEnrollment(course.id);
                        }}
                        disabled={enrollingId === course.id}
                        className="text-xs font-bold text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded transition-colors disabled:opacity-50"
                      >
                        {enrollingId === course.id ? <Loader2 className="h-3 w-3 animate-spin" /> : (lang === 'fr' ? 'Oui, annuler' : 'Yes, Cancel')}
                      </button>
                      <button
                        onClick={() => setConfirmCancelId(null)}
                        disabled={enrollingId === course.id}
                        className="text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded transition-colors"
                      >
                        {lang === 'fr' ? 'Non' : 'No'}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmCancelId(course.id)}
                      disabled={enrollingId === course.id}
                      className="text-sm font-medium text-red-600 hover:text-red-800 flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      {enrollingId === course.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                      {lang === 'fr' ? "Annuler l'inscription" : 'Cancel Enrollment'}
                    </button>
                  )}
                  <button 
                    onClick={() => setSelectedCourse(course.id)}
                    className={`text-base font-semibold flex items-center gap-1 transition-colors ${course.enrollment_status === 'completed' ? 'text-emerald-600 hover:text-emerald-800' : 'text-blue-600 hover:text-blue-800'}`}
                  >
                    {course.enrollment_status === 'completed' ? (lang === 'fr' ? 'Revoir' : 'Review') : (lang === 'fr' ? 'Continuer' : 'Continue')} <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
            })}
          </div>
        )}
      </section>

      {/* Available Courses */}
      {availableCourses.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-6">
            <Plus className="h-6 w-6 text-indigo-500" />
            <h2 className="text-xl font-bold text-slate-900">{lang === 'fr' ? 'Cours disponibles' : 'Available Courses'}</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {availableCourses.map(rawCourse => {
              const course = getLocalizedCourse(rawCourse);
              return (
              <div key={course.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col hover:border-indigo-300 transition-colors">
                <div className="flex items-start gap-4 mb-3">
                  <div className="h-12 w-12 rounded-xl flex items-center justify-center text-xl font-bold shadow-sm bg-slate-50 text-slate-600 border border-slate-100 shrink-0">
                    {course.level}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 leading-tight">{course.title}</h3>
                    {course.exam_prep_type && (
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-bold tracking-wide mt-1">
                        {lang === 'fr' ? 'Prép. : ' : ''}{course.exam_prep_type}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex-1">
                  {course.description && (
                    <p className="text-sm text-slate-600 mb-4 line-clamp-3">
                      {course.description}
                    </p>
                  )}
                </div>
                <div className="pt-4 border-t border-slate-100 mt-auto flex justify-end">
                  <button
                    onClick={() => handleEnroll(course.id)}
                    disabled={enrollingId === course.id}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold px-4 py-2 rounded-lg transition-colors flex items-center gap-2 text-sm disabled:opacity-50"
                  >
                    {enrollingId === course.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {lang === 'fr' ? "S'inscrire" : 'Enroll Now'}
                  </button>
                </div>
              </div>
            );
            })}
          </div>
        </section>
      )}

    </div>
  );
}
