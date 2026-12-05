'use client';

import React, { useState, useEffect, useRef } from 'react';
import { translations, Language } from '@/lib/translations';
import { 
  CalendarClock, ChevronDown, ChevronUp, Plus, Video, MapPin, 
  Edit2, Trash2, Loader2, Save, X, Upload, Sparkles, CheckCircle2, 
  Calendar, Clock, BookOpen, Layers
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { deleteClassAction, saveClassAction, bulkImportClassesAction, generateCourseScheduleAction } from '@/app/actions/admin';

interface AdminScheduleProps {
  lang: Language;
}

export default function AdminSchedule({ lang }: AdminScheduleProps) {
  const t = translations[lang].dashboard;
  
  const [classes, setClasses] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<any[] | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    course_id: '',
    lesson_id: '',
    schedule_date: '',
    schedule_time: '',
    zoom_link: ''
  });
  
  // Auto-schedule generator state
  const [isAutoScheduleOpen, setIsAutoScheduleOpen] = useState(false);
  const [autoCourseId, setAutoCourseId] = useState('');
  const [autoStartDate, setAutoStartDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [autoTime, setAutoTime] = useState('18:00');
  const [autoSelectedDays, setAutoSelectedDays] = useState<number[]>([1, 3]); // Mon & Wed by default
  const [autoZoomLink, setAutoZoomLink] = useState('');
  const [autoOverwrite, setAutoOverwrite] = useState(true);
  const [autoLessons, setAutoLessons] = useState<any[]>([]);
  const [loadingAutoLessons, setLoadingAutoLessons] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [customSessionCount, setCustomSessionCount] = useState(10);

  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({});

  const toggleCourse = (courseName: string) => {
    setExpandedCourses(prev => ({
      ...prev,
      [courseName]: !prev[courseName]
    }));
  };

  const fetchLessonsForAuto = async (cId: string) => {
    if (!cId) {
      setAutoLessons([]);
      return;
    }
    setLoadingAutoLessons(true);
    try {
      const { data: mods, error: modsErr } = await supabase
        .from('course_modules')
        .select('id, title, order_index')
        .eq('course_id', cId)
        .order('order_index', { ascending: true });
        
      if (modsErr || !mods || mods.length === 0) {
        setAutoLessons([]);
        setLoadingAutoLessons(false);
        return;
      }
      
      const { data: lessData, error: lessErr } = await supabase
        .from('course_lessons')
        .select('id, title, module_id, order_index')
        .in('module_id', mods.map(m => m.id))
        .order('order_index', { ascending: true });
        
      if (lessErr) throw lessErr;
      
      const sorted = (lessData || []).map(l => {
        const mod = mods.find(m => m.id === l.module_id);
        return { 
          ...l, 
          module_title: mod?.title || '', 
          mod_order: mod?.order_index || 0 
        };
      }).sort((a, b) => {
        if (a.mod_order !== b.mod_order) return a.mod_order - b.mod_order;
        return (a.order_index || 0) - (b.order_index || 0);
      });
      
      setAutoLessons(sorted);
    } catch (e) {
      console.error('Error fetching lessons for auto-schedule:', e);
    } finally {
      setLoadingAutoLessons(false);
    }
  };

  const calculateGeneratedSchedule = () => {
    if (!autoStartDate || autoSelectedDays.length === 0 || !autoTime || !autoCourseId) return [];

    const totalCount = autoLessons.length > 0 ? autoLessons.length : customSessionCount;
    if (totalCount <= 0) return [];

    const results: any[] = [];
    const [startYear, startMonth, startDay] = autoStartDate.split('-').map(Number);
    const currentDate = new Date(startYear, startMonth - 1, startDay, 12, 0, 0);

    for (let i = 0; i < totalCount; i++) {
      if (i > 0) {
        currentDate.setDate(currentDate.getDate() + 1);
      }
      let attempts = 0;
      while (!autoSelectedDays.includes(currentDate.getDay()) && attempts < 14) {
        currentDate.setDate(currentDate.getDate() + 1);
        attempts++;
      }

      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0');
      const day = String(currentDate.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const localDateTime = new Date(`${dateStr}T${autoTime}`);
      const lesson = autoLessons[i] || null;

      results.push({
        course_id: autoCourseId,
        lesson_id: lesson ? lesson.id : null,
        lesson_title: lesson ? lesson.title : (lang === 'fr' ? `Session ${i + 1}` : `Session ${i + 1}`),
        module_title: lesson ? lesson.module_title : '',
        schedule_time: localDateTime.toISOString(),
        date_formatted: localDateTime.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        }),
        time_formatted: autoTime,
        zoom_link: autoZoomLink
      });
    }

    return results;
  };

  const handleRunAutoSchedule = async () => {
    const planned = calculateGeneratedSchedule();
    if (planned.length === 0) {
      setError(lang === 'fr' ? 'Veuillez sélectionner au moins un jour et configurer les options.' : 'Please select at least one day and configure the options.');
      return;
    }

    setIsGenerating(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const payload = planned.map(p => {
        let zoomVal = p.zoom_link || null;
        if (p.lesson_title) {
          zoomVal = JSON.stringify({
            lesson_title: p.lesson_title,
            module_title: p.module_title || '',
            zoom_link: p.zoom_link || ''
          });
        }
        return {
          course_id: p.course_id,
          schedule_time: p.schedule_time,
          zoom_link: zoomVal
        };
      });

      const res = await generateCourseScheduleAction(
        session.access_token,
        autoCourseId,
        payload,
        autoOverwrite
      );

      if (!res.success) {
        throw new Error(res.error || 'Failed to auto-generate schedule');
      }

      const selectedCourse = courses.find(c => c.id === autoCourseId);
      const courseName = selectedCourse ? selectedCourse.title : '';

      setSuccessMessage(
        lang === 'fr' 
          ? `${res.count} cours ont été générés et planifiés avec succès pour ${courseName} !`
          : `Successfully generated and scheduled ${res.count} classes for ${courseName}!`
      );
      setIsAutoScheduleOpen(false);
      fetchData();
    } catch (err: any) {
      console.error('Error auto-generating schedule:', err);
      setError(err.message || 'Error generating schedule');
    } finally {
      setIsGenerating(false);
    }
  };

  
  useEffect(() => {
    if (formData.course_id) {
      fetchLessons(formData.course_id);
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
    setLessons([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.course_id]);

  async function fetchLessons(courseId: string) {
    try {
      const { data: mods, error: modsErr } = await supabase
        .from('course_modules')
        .select('id, title')
        .eq('course_id', courseId)
        .order('order_index', { ascending: true });
        
      if (modsErr || !mods || mods.length === 0) {
        setLessons([]);
        return;
      }
      
      const { data: lessData, error: lessErr } = await supabase
        .from('course_lessons')
        .select('id, title, module_id')
        .in('module_id', mods.map(m => m.id))
        .order('order_index', { ascending: true });
        
      if (lessErr) throw lessErr;
      
      const enrichedLessons = (lessData || []).map(l => {
        const mod = mods.find(m => m.id === l.module_id);
        return { ...l, module_title: mod?.title || '' };
      });
      setLessons(enrichedLessons);
      
      // Auto-select first lesson if none selected and we are not editing
      if (enrichedLessons.length > 0 && !isEditing) {
        setFormData(prev => ({ ...prev, lesson_id: enrichedLessons[0].id }));
      }
    } catch (e) {
      console.error('Error fetching lessons', e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      
      // Fetch courses for the dropdown
      const { data: coursesData, error: coursesError } = await supabase
        .from('courses')
        .select('id, title, level')
        .order('title', { ascending: true });
        
      if (coursesError) throw coursesError;
      setCourses(coursesData || []);
      
      if (coursesData && coursesData.length > 0) {
        setFormData(prev => ({ ...prev, course_id: coursesData[0].id }));
      }
      
      // Fetch classes
      const { data: classesData, error: classesError } = await supabase
        .from('classes')
        .select(`
          id,
          schedule_time,
          zoom_link,
          course:courses(id, title, level)
        `)
        .order('schedule_time', { ascending: true });
        
      if (classesError) throw classesError;
      
      // Transform data for display
      const transformedClasses = (classesData || []).map((cls: any) => {
        const dateObj = new Date(cls.schedule_time);
        
        let linkObj: any = null;
        let is1on1 = false;
        let lessonTitle = '';
        let moduleTitle = '';
        let zoomLinkStr = cls.zoom_link || '';
        let cleanZoomLink = cls.zoom_link || '';

        try {
          if (zoomLinkStr.startsWith('{')) {
            linkObj = JSON.parse(zoomLinkStr);
            if (linkObj.type === '1on1') {
              is1on1 = true;
            } else {
              lessonTitle = linkObj.lesson_title || '';
              moduleTitle = linkObj.module_title || '';
              cleanZoomLink = linkObj.zoom_link || '';
            }
          }
        } catch(e) {}

        const endDateObj = new Date(dateObj.getTime() + 45 * 60000); // 45 min class

        return {
          id: cls.id,
          course_id: cls.course?.id,
          lesson_id: null,
          lesson_title: is1on1 
            ? (lang === 'fr' ? 'Cours particuliers' : 'One-on-one classes') 
            : (lessonTitle || cls.lesson?.title || ''),
          module_title: moduleTitle,
          title: is1on1 ? (lang === 'fr' ? 'Cours particuliers' : 'One-on-one classes') : (cls.course?.title || 'Unknown Course'),
          level: is1on1 ? 'Custom' : (cls.course?.level || ''),
          date: dateObj.toISOString().split('T')[0],
          raw_iso: cls.schedule_time,
          time: dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          endTime: is1on1 ? endDateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null,
          type: (is1on1 ? linkObj?.zoom_link : cleanZoomLink) ? 'online' : 'offline',
          link: is1on1 ? (linkObj?.zoom_link || '') : cleanZoomLink,
          location: (is1on1 ? linkObj?.zoom_link : cleanZoomLink) ? '' : 'In-person',
          is1on1: is1on1,
          student_id: is1on1 ? linkObj?.student_id : null,
          student_name: is1on1 ? linkObj?.student_name : null,
          notes: is1on1 ? linkObj?.notes : null,
        };
      });
      
      setClasses(transformedClasses);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError('Failed to load schedule data.');
    } finally {
      setLoading(false);
    }
  };

  
  
  
  
  
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setError('');
    setSuccessMessage('');
    
    try {
      const text = await file.text();
      const lines = text.split(/\r\n|\n|\r/).filter(l => l.trim());
      if (lines.length < 2) throw new Error(`your exact CSV structure and order should be :
Course Name
Module
Lesson
date
time
Duration (min)
Zoom Link (Optional)
Topic
Skills/Content
Word Fields
Grammar`);

      let delimiter = ',';
      if (lines[0].includes('\t')) delimiter = '\t';
      else if (lines[0].includes(';')) delimiter = ';';

      const parseCSVLine = (line: string) => {
        const result = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '"') {
            inQuotes = !inQuotes;
          } else if (line[i] === delimiter && !inQuotes) {
            result.push(cur);
            cur = '';
          } else {
            cur += line[i];
          }
        }
        result.push(cur);
        return result;
      };

      const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase());
      
      const colCourse = headers.findIndex(h => h.includes('course'));
      const colDate = headers.findIndex(h => h.includes('date'));
      const colTime = headers.findIndex(h => h.includes('time'));
      const colZoom = headers.findIndex(h => h.includes('zoom'));

      if (colCourse === -1 || colDate === -1 || colTime === -1) {
        throw new Error(`Header mismatch. Detected headers: "${headers.join(', ')}".\n\nYour exact CSV structure and order should be :\nCourse Name
Module
Lesson
date
time
Duration (min)
Zoom Link (Optional)
Topic
Skills/Content
Word Fields
Grammar`);
      }

      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const row = parseCSVLine(lines[i]);
        if (row.length > colTime) {
          rows.push({
            course_title: row[colCourse]?.trim() || '',
            date: row[colDate]?.trim() || '',
            time: row[colTime]?.trim() || '',
            zoom_link: colZoom !== -1 && row[colZoom] ? row[colZoom].trim() : ''
          });
        }
      }

      const { data: allCourses, error: coursesError } = await supabase.from('courses').select('id, title, level');
      if (coursesError) throw coursesError;

      const classesToInsert = [];
      
      for (const row of rows) {
        if (!row.date || !row.time || !row.course_title) continue;
        
        // Find course ID by title or level (fuzzy match)
        const matchedCourse = allCourses?.find(c => 
          c.title.toLowerCase() === row.course_title.toLowerCase() ||
          c.title.toLowerCase().includes(row.course_title.toLowerCase()) || 
          row.course_title.toLowerCase().includes(c.title.toLowerCase()) ||
          (c.level && c.level.toLowerCase() === row.course_title.toLowerCase()) ||
          (c.level && row.course_title.toLowerCase().includes(c.level.toLowerCase()))
        );
        
        if (matchedCourse) {
          let formattedDate = row.date;
          if (formattedDate.includes('/')) {
            const parts = formattedDate.split('/');
            if (parts.length === 3) {
               formattedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
          } else if (formattedDate.includes('.')) {
            const parts = formattedDate.split('.');
            if (parts.length === 3) {
               formattedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
          } else if (formattedDate.includes('-')) {
             const parts = formattedDate.split('-');
             if (parts[0].length === 2) { // DD-MM-YYYY
                formattedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
             }
          }
          
          const timeFormat = row.time.length === 4 ? `0${row.time}` : row.time; // e.g. 9:00 to 09:00
          const localDateTimeStr = `${formattedDate}T${timeFormat}`;
          
          const localDateTime = new Date(localDateTimeStr);
          if (!isNaN(localDateTime.getTime())) {
             classesToInsert.push({
               course_id: matchedCourse.id,
               schedule_time: localDateTime.toISOString(),
               zoom_link: row.zoom_link || null
             });
          }
        }
      }

      if (classesToInsert.length > 0) {
        // check if any of these courses already have classes
        const uniqueCourseIds = Array.from(new Set(classesToInsert.map(c => c.course_id)));
        const existingClasses = classes.filter(c => uniqueCourseIds.includes(c.course?.id || c.course_id));
        
        if (existingClasses.length > 0) {
          setPendingImport(classesToInsert);
          setIsImporting(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }
        
        await executeImport(classesToInsert);
      } else {
        setError('No valid classes found to import. Check course titles, dates (DD/MM/YYYY), and times (HH:mm).');
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }

    } catch (err: any) {
      console.error('Import error:', err);
      setError('Failed to import CSV: ' + err.message);
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const executeImport = async (classesToInsert: any[]) => {
    setIsImporting(true);
    setPendingImport(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const result = await bulkImportClassesAction(session.access_token, classesToInsert);
      if (!result.success) throw new Error(result.error);
      
      setSuccessMessage(`Successfully imported ${classesToInsert.length} classes!`);
      setTimeout(() => setSuccessMessage(''), 5000);
      fetchData();
    } catch (err: any) {
      console.error('Import error:', err);
      setError('Failed to import CSV: ' + err.message);
    } finally {
      setIsImporting(false);
    }
  };



  const handleAddNew = () => {
    const today = new Date();
    setFormData({
      course_id: courses.length > 0 ? courses[0].id : '',
      lesson_id: '',
      schedule_date: today.toISOString().split('T')[0],
      schedule_time: '10:00',
      zoom_link: ''
    });
    setEditingId(null);
    setIsEditing(true);
  };

  const handleEdit = (cls: any) => {
    // Convert 12-hour format back to 24-hour for the time input if needed
    // or parse from the original if we kept it. For simplicity, we just set what we have.
    // The time input expects "HH:mm" in 24h format.
    
    // We'll need to re-parse the date/time from the original string
    const timeRaw = cls.raw_iso ? new Date(cls.raw_iso).toISOString().split('T')[1].substring(0,5) : '10:00';
    setFormData({
      course_id: cls.course_id,
      lesson_id: cls.lesson_id || '',
      schedule_date: cls.date,
      schedule_time: timeRaw,
      zoom_link: cls.link || ''
    });
    setEditingId(cls.id);
    setIsEditing(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const result = await deleteClassAction(session.access_token, id);
      
      if (!result.success) throw new Error(result.error);
      setClasses(classes.filter(c => c.id !== id));
    } catch (err: any) {
      console.error('Error deleting class:', err);
      alert('Failed to delete class.');
    }
  };

  const handleSave = async () => {
    if (!formData.course_id || !formData.schedule_date || !formData.schedule_time) {
      alert('Course, date, and time are required.');
      return;
    }
    
    try {
      setLoading(true);
      
      // Combine date and time to a UTC ISO string
      const localDateTime = new Date(`${formData.schedule_date}T${formData.schedule_time}`);
      const scheduleTimeIso = localDateTime.toISOString();
      
      let finalZoomLink = formData.zoom_link || null;
      if (editingId) {
        const existingClass = classes.find((c: any) => c.id === editingId);
        if (existingClass && existingClass.is1on1) {
          // Re-build JSON object
          finalZoomLink = JSON.stringify({
            type: '1on1',
            student_id: existingClass.student_id,
            student_name: existingClass.student_name,
            notes: existingClass.notes,
            level: existingClass.level,
            zoom_link: formData.zoom_link || ''
          });
        } else if (formData.lesson_id) {
          const selectedLesson = lessons.find(l => l.id === formData.lesson_id);
          if (selectedLesson) {
            finalZoomLink = JSON.stringify({
              lesson_title: selectedLesson.title,
              module_title: selectedLesson.module_title || '',
              zoom_link: formData.zoom_link || ''
            });
          }
        }
      } else if (formData.lesson_id) {
        const selectedLesson = lessons.find(l => l.id === formData.lesson_id);
        if (selectedLesson) {
          finalZoomLink = JSON.stringify({
            lesson_title: selectedLesson.title,
            module_title: selectedLesson.module_title || '',
            zoom_link: formData.zoom_link || ''
          });
        }
      }

      const payload = {
        course_id: formData.course_id,
        schedule_time: scheduleTimeIso,
        zoom_link: finalZoomLink
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from('classes')
          .update(payload)
          .eq('id', editingId);
          
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('classes')
          .insert([payload]);
          
        if (insertError) throw insertError;
      }
      
      setIsEditing(false);
      fetchData();
    } catch (err: any) {
      console.error('Error saving class:', err);
      alert('Failed to save class.');
      setLoading(false);
    }
  };

  if (loading && classes.length === 0 && !isEditing) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <>
      {pendingImport && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-slate-800 mb-2">{lang === 'fr' ? 'Écraser l\'emploi du temps ?' : 'Overwrite Schedule?'}</h3>
            <p className="text-slate-600 mb-6">
              {lang === 'fr' ? 'Les cours de ce CSV ont déjà des classes programmées. L\'importation de ce CSV écrasera leur emploi du temps existant. Voulez-vous continuer ?' : 'The courses in this CSV already have classes scheduled. Importing this CSV will overwrite their existing schedule. Do you want to proceed?'}
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setPendingImport(null)}
                className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-medium"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button 
                onClick={() => executeImport(pendingImport)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium"
              >
                Yes, Overwrite
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-red-500" />
          {lang === 'fr' ? 'Planificateur de cours' : 'Class Scheduler'}
        </h2>
        <div className="flex items-center gap-3">
          <input 
            type="file" 
            accept=".csv" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
          />
          {!isEditing && (
            <>
              <button 
                onClick={() => {
                  const firstCourseId = autoCourseId || courses[0]?.id || '';
                  setAutoCourseId(firstCourseId);
                  if (firstCourseId) fetchLessonsForAuto(firstCourseId);
                  setIsAutoScheduleOpen(true);
                }}
                disabled={courses.length === 0}
                className="bg-purple-50 border border-purple-200 hover:bg-purple-100 text-purple-700 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 shadow-xs cursor-pointer"
                title={lang === 'fr' ? 'Générer automatiquement toutes les classes pour un cours' : 'Automatically generate all classes for a course'}
              >
                <Sparkles className="h-4 w-4 text-purple-600" />
                <span>{lang === 'fr' ? 'Générateur auto' : 'Auto-Generate'}</span>
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isImporting}
                className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {isImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} 
                {isImporting ? (lang === 'fr' ? 'Importation...' : 'Importing...') : (lang === 'fr' ? 'Importer CSV' : 'Import CSV')}
              </button>
              <button 
                onClick={handleAddNew}
                disabled={courses.length === 0}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
              >
                <Plus className="h-4 w-4" />
                {lang === 'fr' ? 'Ajouter un cours' : 'Add Class'}
              </button>
            </>
          )}
        </div>
      </div>
      
      <div className="p-6">
        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-lg mb-6 text-sm font-medium flex justify-between items-center">
            <span className="whitespace-pre-line">{error}</span>
            <button onClick={() => setError('')}><X className="h-4 w-4" /></button>
          </div>
        )}
        {successMessage && (
          <div className="p-4 bg-emerald-50 text-emerald-700 rounded-lg mb-6 text-sm font-medium flex justify-between items-center">
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage('')}><X className="h-4 w-4" /></button>
          </div>
        )}
        
        {courses.length === 0 && !loading && (
          <div className="p-4 bg-amber-50 text-amber-700 rounded-lg mb-6 text-sm font-medium">
            {lang === 'fr' ? 'Vous devez créer au moins un cours avant de pouvoir programmer une classe. Veuillez d\'abord vous rendre dans l\'onglet Mes Cours.' : 'You need to create at least one course before you can schedule a class. Please go to the Courses tab first.'}
          </div>
        )}

        {isEditing ? (
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
            <h3 className="font-bold text-lg text-slate-900 mb-4">
              {editingId ? (lang === 'fr' ? 'Modifier le cours' : 'Edit Class') : (lang === 'fr' ? 'Programmer un nouveau cours' : 'Schedule New Class')}
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Cours *' : 'Course *'}</label>
                <select 
                  value={formData.course_id}
                  onChange={(e) => setFormData({...formData, course_id: e.target.value})}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                >
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.title} ({course.level})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Leçon' : 'Lesson'}</label>
                <select 
                  value={formData.lesson_id}
                  onChange={(e) => setFormData({...formData, lesson_id: e.target.value})}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                >
                  <option value="">{lang === 'fr' ? 'Sélectionner une leçon (Optionnel)' : 'Select a lesson (Optional)'}</option>
                  {lessons.map(lesson => (
                    <option key={lesson.id} value={lesson.id}>
                      {lesson.module_title} - {lesson.title}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Date *' : 'Date *'}</label>
                <input 
                  type="date"
                  value={formData.schedule_date}
                  onChange={(e) => setFormData({...formData, schedule_date: e.target.value})}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                />
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Heure *' : 'Time *'}</label>
                <input 
                  type="time"
                  value={formData.schedule_time}
                  onChange={(e) => setFormData({...formData, schedule_time: e.target.value})}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                />
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Lien Zoom (Optionnel)' : 'Zoom Link (Optional)'}</label>
                <input 
                  type="url"
                  value={formData.zoom_link}
                  onChange={(e) => setFormData({...formData, zoom_link: e.target.value})}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                  placeholder="https://zoom.us/j/..."
                />
                <p className="text-xs text-slate-500">{lang === 'fr' ? 'Laisser ce champ vide marque le cours comme en présentiel.' : 'Leaving this blank marks the class as In-person.'}</p>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <button 
                onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                disabled={loading}
              >
                Cancel
              </button>
              <button 
                onClick={handleSave}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
                disabled={loading}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {lang === 'fr' ? 'Enregistrer le cours' : 'Save Class'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            {classes.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200 border-dashed">
                <p className="text-slate-500 font-medium">{lang === 'fr' ? 'Aucun cours programmé pour le moment.' : 'No classes scheduled yet.'}</p>
              </div>
            ) : (
              Object.entries(
                classes.reduce((acc, cls) => {
                  const key = `${cls.title} (${cls.level})`;
                  if (!acc[key]) acc[key] = [];
                  acc[key].push(cls);
                  return acc;
                }, {} as Record<string, any[]>)
              ).map(([courseName, courseClasses]) => (
                <div key={courseName} className="mb-4 last:mb-0 border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                  <button 
                    onClick={() => toggleCourse(courseName)}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-lg text-slate-900">{courseName}</span>
                      <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">{(courseClasses as any[]).length} {(courseClasses as any[]).length === 1 ? (lang === 'fr' ? 'Cours' : 'Class') : (lang === 'fr' ? 'Cours' : 'Classes')}</span>
                    </div>
                    {expandedCourses[courseName] ? (
                      <ChevronUp className="h-5 w-5 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-500" />
                    )}
                  </button>
                  {expandedCourses[courseName] && (
                    <div className="p-4 bg-white border-t border-slate-200">
                      <div className="grid gap-4">
                        {(courseClasses as any[]).map(cls => (
                          <div key={cls.id} className="border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-blue-300 transition-colors bg-slate-50 hover:bg-white group">
                        <div className="flex flex-col gap-1.5 w-full">
                          {cls.lesson_title && (
                            <p className="text-base font-semibold text-slate-900 flex flex-wrap items-center gap-2">
                              {cls.lesson_title}
                              {cls.is1on1 && cls.student_name && (
                                <span className="font-normal text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md text-sm border border-blue-100">
                                  {lang === 'fr' ? 'avec' : 'with'} {cls.student_name}
                                </span>
                              )}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 text-base text-slate-500 mt-1">
                            <span className="flex items-center gap-1.5 font-medium text-slate-700 bg-white px-2.5 py-1 rounded border border-slate-200 shadow-sm">
                              <CalendarClock className="h-4 w-4 text-slate-400" />
                              {cls.date} {lang === 'fr' ? 'à' : 'at'} {cls.time} {cls.endTime ? ` - ${cls.endTime}` : ''}
                            </span>
                            {cls.type === 'online' ? (
                              <span className="flex items-center gap-1.5 text-blue-700 bg-blue-100 px-2.5 py-1 rounded border border-blue-200 text-sm font-bold uppercase tracking-wider">
                                <Video className="h-3.5 w-3.5" /> {lang === 'fr' ? 'En ligne' : 'Online'}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded border border-emerald-200 text-sm font-bold uppercase tracking-wider">
                                <MapPin className="h-3.5 w-3.5" /> {lang === 'fr' ? 'Présentiel' : 'Offline'}
                              </span>
                            )}
                          </div>
                          <div className="mt-2 flex flex-col gap-1.5 w-full">
                            {cls.link && <a href={cls.link} target="_blank" rel="noopener noreferrer" className="text-base font-medium text-blue-600 hover:text-blue-800 hover:underline break-all">{cls.link}</a>}
                            {!cls.link && cls.is1on1 && <span className="text-sm text-slate-500 italic">{lang === 'fr' ? 'Aucun lien Zoom ajouté. Modifiez pour en ajouter un.' : 'No Zoom link added yet. Edit to add one.'}</span>}
                            {cls.location && <span className="text-base font-medium text-slate-600">{cls.location}</span>}
                            {cls.notes && (
                              <div className="text-sm text-slate-700 mt-2 bg-slate-100/50 p-3 rounded-lg border border-slate-200 w-full">
                                <strong className="text-slate-900 block mb-1 text-xs uppercase tracking-wider">{lang === 'fr' ? 'Notes de l\'étudiant :' : 'Student Notes:'}</strong> 
                                {cls.notes}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleEdit(cls)}
                            className="p-2.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-slate-200 hover:border-blue-200 bg-white shadow-sm"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(cls.id)}
                            className="p-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-slate-200 hover:border-red-200 bg-white shadow-sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>

    {/* Auto-Generate Schedule Modal */}
    {isAutoScheduleOpen && (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
          
          {/* Modal Header */}
          <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-purple-50 via-indigo-50/50 to-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {lang === 'fr' ? 'Générateur automatique d\'emploi du temps' : 'Auto-Generate Class Schedule'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'fr' 
                    ? 'Planifiez les leçons du programme séquentiellement sur des créneaux récurrents.' 
                    : 'Sequentially schedule curriculum lessons onto recurring weekly slots.'}
                </p>
              </div>
            </div>
            <button 
              onClick={() => setIsAutoScheduleOpen(false)}
              className="text-slate-400 hover:text-slate-600 p-2 rounded-lg hover:bg-white/80 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
            
            {/* Course Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                {lang === 'fr' ? '1. Choisissez le cours' : '1. Select Course'}
              </label>
              <select
                value={autoCourseId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setAutoCourseId(newId);
                  fetchLessonsForAuto(newId);
                }}
                className="w-full p-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 text-sm font-medium outline-none"
              >
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.level ? `[${c.level}] ` : ''}{c.title}
                  </option>
                ))}
              </select>

              {/* Lesson count badge */}
              <div className="flex items-center gap-2 pt-1 text-xs">
                {loadingAutoLessons ? (
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {lang === 'fr' ? 'Chargement du programme...' : 'Loading curriculum lessons...'}
                  </span>
                ) : autoLessons.length > 0 ? (
                  <span className="flex items-center gap-1.5 text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {lang === 'fr' 
                      ? `${autoLessons.length} leçons trouvées dans le programme (assignées dans l'ordre)` 
                      : `${autoLessons.length} curriculum lessons found (assigned in sequential order)`}
                  </span>
                ) : (
                  <div className="flex items-center gap-2 bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-amber-800 w-full">
                    <BookOpen className="h-4 w-4 shrink-0 text-amber-600" />
                    <div className="flex-1">
                      <span className="font-semibold block">
                        {lang === 'fr' ? 'Aucune leçon enregistrée dans le programme de ce cours.' : 'No lessons entered in this course curriculum yet.'}
                      </span>
                      <span className="text-[11px] text-amber-700">
                        {lang === 'fr' ? 'Nombre de sessions générales à créer :' : 'Number of sessions to generate:'}
                      </span>
                    </div>
                    <input 
                      type="number"
                      min={1}
                      max={50}
                      value={customSessionCount}
                      onChange={(e) => setCustomSessionCount(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-16 px-2 py-1 text-xs bg-white border border-amber-300 rounded font-bold text-center"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Start Date & Class Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-purple-600" />
                  {lang === 'fr' ? '2. Date de début *' : '2. Start Date *'}
                </label>
                <input 
                  type="date"
                  value={autoStartDate}
                  onChange={(e) => setAutoStartDate(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 text-sm outline-none bg-white font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-purple-600" />
                  {lang === 'fr' ? '3. Heure du cours *' : '3. Class Time *'}
                </label>
                <input 
                  type="time"
                  value={autoTime}
                  onChange={(e) => setAutoTime(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 text-sm outline-none bg-white font-medium"
                />
              </div>
            </div>

            {/* Recurring Days of the Week */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {lang === 'fr' ? '4. Jours de cours récurrents *' : '4. Recurring Class Days *'}
              </label>
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {[
                  { val: 1, label: lang === 'fr' ? 'Lun' : 'Mon', full: lang === 'fr' ? 'Lundi' : 'Monday' },
                  { val: 2, label: lang === 'fr' ? 'Mar' : 'Tue', full: lang === 'fr' ? 'Mardi' : 'Tuesday' },
                  { val: 3, label: lang === 'fr' ? 'Mer' : 'Wed', full: lang === 'fr' ? 'Mercredi' : 'Wednesday' },
                  { val: 4, label: lang === 'fr' ? 'Jeu' : 'Thu', full: lang === 'fr' ? 'Jeudi' : 'Thursday' },
                  { val: 5, label: lang === 'fr' ? 'Ven' : 'Fri', full: lang === 'fr' ? 'Vendredi' : 'Friday' },
                  { val: 6, label: lang === 'fr' ? 'Sam' : 'Sat', full: lang === 'fr' ? 'Samedi' : 'Saturday' },
                  { val: 0, label: lang === 'fr' ? 'Dim' : 'Sun', full: lang === 'fr' ? 'Dimanche' : 'Sunday' },
                ].map((d) => {
                  const isSelected = autoSelectedDays.includes(d.val);
                  return (
                    <button
                      key={d.val}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          if (autoSelectedDays.length > 1) {
                            setAutoSelectedDays(autoSelectedDays.filter(day => day !== d.val));
                          }
                        } else {
                          setAutoSelectedDays([...autoSelectedDays, d.val].sort());
                        }
                      }}
                      className={`py-2 px-1 text-center rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-purple-600 border-purple-600 text-white shadow-xs scale-102' 
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                      title={d.full}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Zoom / Class Link */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Video className="h-3.5 w-3.5 text-purple-600" />
                {lang === 'fr' ? '5. Lien Zoom / Classe (optionnel)' : '5. Zoom / Class Link (optional)'}
              </label>
              <input 
                type="text"
                placeholder="https://zoom.us/j/... (or in-person classroom)"
                value={autoZoomLink}
                onChange={(e) => setAutoZoomLink(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 text-xs text-slate-700 outline-none bg-white font-mono"
              />
            </div>

            {/* Overwrite Toggle */}
            <div className="pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={autoOverwrite}
                  onChange={(e) => setAutoOverwrite(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                />
                <span className="text-xs font-medium text-slate-700">
                  {lang === 'fr' 
                    ? 'Remplacer / écraser les cours déjà programmés pour ce cours' 
                    : 'Replace / overwrite previously scheduled classes for this course'}
                </span>
              </label>
            </div>

            {/* Generated Preview Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-purple-600" />
                  {lang === 'fr' ? 'Aperçu des dates générées' : 'Generated Sessions Preview'}
                </span>
                <span className="text-xs font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                  {calculateGeneratedSchedule().length} {lang === 'fr' ? 'sessions prévues' : 'sessions planned'}
                </span>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100 text-xs">
                {calculateGeneratedSchedule().slice(0, 10).map((session, sIdx) => (
                  <div key={sIdx} className="pt-1.5 first:pt-0 flex items-center justify-between text-slate-700">
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-bold text-purple-700 w-5 text-right">{sIdx + 1}.</span>
                      <span className="font-semibold text-slate-900">{session.date_formatted} @ {session.time_formatted}</span>
                    </div>
                    <span className="text-slate-500 truncate max-w-[200px] text-right font-medium">
                      {session.lesson_title}
                    </span>
                  </div>
                ))}
                {calculateGeneratedSchedule().length > 10 && (
                  <div className="pt-2 text-center text-slate-400 italic">
                    +{calculateGeneratedSchedule().length - 10} {lang === 'fr' ? 'autres sessions...' : 'more sessions...'}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Modal Footer */}
          <div className="p-4 sm:p-6 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAutoScheduleOpen(false)}
              disabled={isGenerating}
              className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-white transition-colors"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleRunAutoSchedule}
              disabled={isGenerating || calculateGeneratedSchedule().length === 0}
              className="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {isGenerating 
                ? (lang === 'fr' ? 'Génération en cours...' : 'Generating...') 
                : (lang === 'fr' 
                    ? `Créer les ${calculateGeneratedSchedule().length} cours` 
                    : `Create ${calculateGeneratedSchedule().length} Classes`)}
            </button>
          </div>

        </div>
      </div>
    )}
    </>
  );
}
