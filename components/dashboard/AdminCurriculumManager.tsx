'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Language } from '@/lib/translations';
import { ChevronLeft, Plus, Trash2, GripVertical, FileText, Video, Mic, BookOpen, Loader2, ChevronDown, ChevronRight, CheckSquare, X, Check, Upload, Download, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';

interface AdminCurriculumManagerProps {
  courseId: string;
  courseTitle: string;
  onBack: () => void;
  lang: Language;
}

export default function AdminCurriculumManager({ courseId, courseTitle, onBack, lang }: AdminCurriculumManagerProps) {
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});

  // Inline Add States
  const [addingUnit, setAddingUnit] = useState(false);
  const [addingLessonTo, setAddingLessonTo] = useState<string | null>(null);
  const [addingActivityTo, setAddingActivityTo] = useState<string | null>(null);
  
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newActivityType, setNewActivityType] = useState('video');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<Record<string, any[]> | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // 1. Download realistic German curriculum Excel template
  const downloadExcelTemplate = () => {
    const sampleCurriculum = [
      {
        'Course Name': courseTitle || 'Deutsch A1 - Anfänger (Frau Asma)',
        'Module': 'Modul 1: Erste Kontakte & Begrüßung',
        'Lesson': 'Lektion 1',
        'Date': '2026-11-15',
        'Time': '18:00 - 19:30',
        'Duration (min)': 90,
        'Zoom Link (Optional)': 'https://zoom.us/j/123456789',
        'Topic': 'Guten Tag! Erste Kontakte & Begrüßung',
        'Skills/Content': 'Sich und andere vorstellen, buchstabieren, nach dem Befinden und Herkunft fragen (Hören & Sprechen)',
        'Word Fields': 'Begrüßungsformeln, Zahlen 0-20, Länder, Sprachen, Alphabet',
        'Grammar': 'Verben im Präsens (sein, heißen, kommen), W-Fragen (Wer? Wie? Woher?), Personalpronomen (ich, du, Sie)'
      },
      {
        'Course Name': courseTitle || 'Deutsch A1 - Anfänger (Frau Asma)',
        'Module': 'Modul 1: Erste Kontakte & Begrüßung',
        'Lesson': 'Lektion 2',
        'Date': '2026-11-17',
        'Time': '18:00 - 19:30',
        'Duration (min)': 90,
        'Zoom Link (Optional)': 'https://zoom.us/j/123456789',
        'Topic': 'Freunde, Familie & Berufe',
        'Skills/Content': 'Über die Familie sprechen, Berufe vorstellen, Visitenkarten verstehen (Lesen & Schreiben)',
        'Word Fields': 'Familienmitglieder, Berufsbezeichnungen (m/f mit -in), Adressen, Telefonnummern',
        'Grammar': 'Bestimmter & unbestimmter Artikel (der/die/das, ein/eine), Possessivpronomen (mein/dein), Negation mit nicht & kein'
      },
      {
        'Course Name': courseTitle || 'Deutsch A1 - Anfänger (Frau Asma)',
        'Module': 'Modul 2: Alltag, Einkaufen & Wohnen',
        'Lesson': 'Lektion 1',
        'Date': '2026-11-22',
        'Time': '18:00 - 19:30',
        'Duration (min)': 90,
        'Zoom Link (Optional)': 'https://zoom.us/j/123456789',
        'Topic': 'Im Restaurant & Einkaufen',
        'Skills/Content': 'Speisen und Getränke bestellen, Preise erfragen und bezahlen, Vorlieben äußern',
        'Word Fields': 'Lebensmittel, Mahlzeiten, Getränke, Preise (Euro & Cent), Maßeinheiten (Kilo, Gramm, Flasche)',
        'Grammar': 'Akkusativ mit unbestimmtem Artikel (einen Apfel, ein Brot, eine Banane), Höfliche Bitte mit möchte/möchten'
      },
      {
        'Course Name': courseTitle || 'Deutsch A1 - Anfänger (Frau Asma)',
        'Module': 'Modul 2: Alltag, Einkaufen & Wohnen',
        'Lesson': 'Lektion 2',
        'Date': '2026-11-24',
        'Time': '18:00 - 19:30',
        'Duration (min)': 90,
        'Zoom Link (Optional)': 'https://zoom.us/j/123456789',
        'Topic': 'Tagesablauf, Termine & Freizeit',
        'Skills/Content': 'Uhrzeiten verstehen und nennen, Verabredungen treffen, über Tagesroutine und Hobbys berichten',
        'Word Fields': 'Uhrzeiten (offiziell/umgangssprachlich), Tageszeiten, Wochentage, Sport & Hobbys',
        'Grammar': 'Trennbare Verben (aufstehen, einkaufen, anrufen), Zeitangaben im Satz (am Montag, um 18 Uhr), Modalverb können'
      },
      {
        'Course Name': courseTitle || 'Deutsch A1 - Anfänger (Frau Asma)',
        'Module': 'Modul 3: Stadtleben & Mobilität',
        'Lesson': 'Lektion 1',
        'Date': '2026-12-01',
        'Time': '18:00 - 19:30',
        'Duration (min)': 90,
        'Zoom Link (Optional)': 'https://zoom.us/j/123456789',
        'Topic': 'In der Stadt unterwegs & Wegbeschreibung',
        'Skills/Content': 'Nach dem Weg fragen, Richtungen beschreiben, Verkehrsmittel nutzen und Fahrkarten kaufen',
        'Word Fields': 'Verkehrsmittel (Bus, Zug, Bahn), Gebäude & Plätze, Wegbeschreibungen (geradeaus, rechts, links)',
        'Grammar': 'Präpositionen mit Dativ (mit dem Bus, zum Bahnhof, bei der Post), Imperativ (Gehen Sie...)'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleCurriculum);
    
    // Auto-fit column widths
    worksheet['!cols'] = [
      { wch: 32 }, // Course Name
      { wch: 34 }, // Module
      { wch: 14 }, // Lesson
      { wch: 14 }, // Date
      { wch: 16 }, // Time
      { wch: 14 }, // Duration (min)
      { wch: 28 }, // Zoom Link
      { wch: 36 }, // Topic
      { wch: 60 }, // Skills/Content
      { wch: 55 }, // Word Fields
      { wch: 65 }  // Grammar
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Curriculum');
    const safeTitle = (courseTitle || 'German_Course').replace(/[^a-zA-Z0-9]/g, '_');
    XLSX.writeFile(workbook, `curriculum_template_${safeTitle}.xlsx`);
  };

  // 2. Upload and parse Excel (.xlsx, .xls) and CSV
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccessMessage('');
    setIsImporting(true);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        throw new Error(lang === 'fr' ? 'Le fichier Excel ne contient aucune feuille.' : 'The Excel file contains no worksheets.');
      }

      const worksheet = workbook.Sheets[sheetName];
      const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (!rawRows || rawRows.length === 0) {
        throw new Error(lang === 'fr' ? 'Le fichier est vide. Veuillez utiliser le modèle fourni.' : 'The file contains no data rows. Please use the provided template.');
      }

      // Helper to match column names case-insensitively and flexibly
      const getVal = (row: any, keywords: string[]): string => {
        const keys = Object.keys(row);
        for (const kw of keywords) {
          const match = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(kw.toLowerCase().replace(/[^a-z0-9]/g, '')));
          if (match && row[match] !== undefined && row[match] !== null) {
            return String(row[match]).trim();
          }
        }
        return '';
      };

      const rows: any[] = [];
      for (const r of rawRows) {
        const moduleVal = getVal(r, ['module', 'modul', 'unit', 'unite']);
        const lessonVal = getVal(r, ['lesson', 'lektion', 'lecon']);
        const topicVal = getVal(r, ['topic', 'thema', 'sujet', 'title', 'titre']);
        const skillsVal = getVal(r, ['skills', 'content', 'fertigkeiten', 'inhalt', 'competences']);
        const wordsVal = getVal(r, ['wordfields', 'words', 'wortschatz', 'vocabulary', 'vocabulaire']);
        const grammarVal = getVal(r, ['grammar', 'grammatik', 'grammaire']);
        const durationVal = getVal(r, ['duration', 'dauer', 'duree', 'min']);
        const dateVal = getVal(r, ['date', 'datum']);
        const timeVal = getVal(r, ['time', 'zeit', 'heure']);
        const zoomVal = getVal(r, ['zoom', 'link', 'lien']);

        if (moduleVal) {
          rows.push({
            module: moduleVal,
            lesson: lessonVal,
            topic: topicVal,
            skills: skillsVal,
            words: wordsVal,
            grammar: grammarVal,
            duration: durationVal,
            date: dateVal,
            time: timeVal,
            zoom: zoomVal
          });
        }
      }

      if (rows.length === 0) {
        throw new Error(
          lang === 'fr' 
            ? 'Impossible de trouver des colonnes de modules valides. Assurez-vous d\'inclure les colonnes : Module, Lesson, Topic, Skills/Content, Word Fields, Grammar.' 
            : 'Could not detect valid module rows. Please ensure your file includes: Module, Lesson, Topic, Skills/Content, Word Fields, Grammar.'
        );
      }

      // Group by Module
      const parsedModules: Record<string, any[]> = {};
      rows.forEach(r => {
        if (!parsedModules[r.module]) parsedModules[r.module] = [];
        parsedModules[r.module].push(r);
      });

      if (modules && modules.length > 0) {
        setPendingImport(parsedModules);
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      
      await executeImport(parsedModules);
    } catch (err: any) {
      console.error('Import error:', err);
      setError((lang === 'fr' ? 'Échec de l\'importation : ' : 'Failed to import curriculum: ') + (err.message || 'Error parsing file'));
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const executeImport = async (parsedModules: Record<string, any[]>) => {
    setIsImporting(true);
    setPendingImport(null);
    try {
      // Clear existing modules
      await supabase.from('course_modules').delete().eq('course_id', courseId);

      // Insert new modules
      let modIndex = 0;
      for (const modName of Object.keys(parsedModules)) {
        let modTitle = modName.trim();
        if (/^(\d+)$/.test(modTitle)) {
          modTitle = `Modul ${modTitle}`;
        }
        
        const { data: insertedMod, error: modErr } = await supabase.from('course_modules')
          .insert({ course_id: courseId, title: modTitle, order_index: modIndex })
          .select().single();
          
        if (modErr || !insertedMod) continue;

        const lessons = parsedModules[modName];
        const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
        
        for (let i = 0; i < lessons.length; i++) {
          const lData = lessons[i];
          const lessonPrefix = lData.lesson ? lData.lesson : `Lektion ${i + 1}${letters[i] ? ` (${letters[i]})` : ''}`;
          const lessonTitle = lData.topic ? `${lessonPrefix}: ${lData.topic}` : lessonPrefix;
          
          const { data: insertedLesson, error: lessErr } = await supabase.from('course_lessons')
            .insert({ module_id: insertedMod.id, title: lessonTitle, type: 'folder', order_index: i })
            .select().single();
            
          if (!lessErr && insertedLesson) {
            const acts: any[] = [];
            const durationLabel = lData.duration ? `${lData.duration} min` : '15 min';

            if (lData.topic) acts.push({ title: `Thema: ${lData.topic}`, type: 'video', duration: durationLabel });
            if (lData.skills) acts.push({ title: `Fertigkeiten & Sprechen: ${lData.skills}`, type: 'document', duration: '20 min' });
            if (lData.words) acts.push({ title: `Wortschatz: ${lData.words}`, type: 'document', duration: '15 min' });
            if (lData.grammar) acts.push({ title: `Grammatik: ${lData.grammar}`, type: 'document', duration: '20 min' });
            
            acts.push({ title: 'Hörverstehen (Audio & Listening)', type: 'audio', duration: '15 min' });
            acts.push({ title: 'Sprechtraining mit Frau Asma (Speaking)', type: 'video', duration: '20 min' });
            acts.push({ title: 'Wissens-Check & Hausaufgabe (Quiz)', type: 'quiz', duration: '15 min' });
            
            const actsToInsert = acts.map((a, actIdx) => ({
              lesson_id: insertedLesson.id,
              title: a.title,
              type: a.type,
              duration: a.duration,
              order_index: actIdx
            }));
            
            await supabase.from('course_activities').insert(actsToInsert);
          }
        }
        
        const isOdd = (modIndex + 1) % 2 !== 0;
        const finalLessonTitle = isOdd ? 'Praktische Konversation mit Frau Asma' : `Wiederholung & Zertifikatstest (Modul ${modIndex + 1})`;
        const { data: finalLesson } = await supabase.from('course_lessons')
          .insert({ module_id: insertedMod.id, title: finalLessonTitle, type: 'folder', order_index: lessons.length })
          .select().single();
          
        if (finalLesson) {
          await supabase.from('course_activities').insert([
            { lesson_id: finalLesson.id, title: 'Zusammenfassendes Lernvideo (Review)', type: 'video', duration: '20 min', order_index: 0 },
            { lesson_id: finalLesson.id, title: 'Modultest & Selbstevaluation (Quiz)', type: 'quiz', duration: '20 min', order_index: 1 }
          ]);
        }
        
        modIndex++;
      }
      
      await fetchCurriculum();
      setSuccessMessage(lang === 'fr' ? 'Programme de cours importé avec succès !' : 'German curriculum imported successfully!');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err: any) {
      console.error('Import error:', err);
      setError((lang === 'fr' ? 'Erreur lors de l\'importation : ' : 'Failed to import curriculum: ') + err.message);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    fetchCurriculum();
  }, [courseId]);

  async function fetchCurriculum() {
    try {
      setLoading(true);
      const { data: mods, error: modsErr } = await supabase
        .from('course_modules')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index', { ascending: true });
        
      if (modsErr) throw modsErr;

      if (mods && mods.length > 0) {
        const { data: lessons, error: lessErr } = await supabase
          .from('course_lessons')
          .select('*')
          .in('module_id', mods.map(m => m.id))
          .order('order_index', { ascending: true });
          
        if (lessErr) throw lessErr;

        let activities: any[] = [];
        try {
          const { data: acts, error: actsErr } = await supabase
            .from('course_activities')
            .select('*')
            .in('lesson_id', (lessons || []).map(l => l.id))
            .order('order_index', { ascending: true });
          if (!actsErr && acts) {
            activities = acts;
          }
        } catch (e) {
          console.warn("course_activities table might not exist yet.");
        }

        const modulesWithLessons = mods.map(m => ({
          ...m,
          lessons: (lessons || []).filter(l => l.module_id === m.id).map(l => ({
            ...l,
            activities: activities.filter(a => a.lesson_id === l.id)
          }))
        }));
        
        if (mods.length > 0 && Object.keys(expandedModules).length === 0) {
          setExpandedModules({ [mods[0].id]: true });
        }
        
        setModules(modulesWithLessons);
      } else {
        setModules([]);
      }
    } catch (err: any) {
      console.error('Error fetching curriculum:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleModule = (id: string) => {
    setExpandedModules(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleLesson = (id: string) => {
    setExpandedLessons(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddModuleSubmit = async () => {
    if (!newItemTitle.trim()) {
      setAddingUnit(false);
      return;
    }
    
    try {
      const { error } = await supabase.from('course_modules').insert([{
        course_id: courseId,
        title: newItemTitle,
        order_index: modules.length
      }]);
      if (error) throw error;
      setNewItemTitle('');
      setAddingUnit(false);
      fetchCurriculum();
    } catch (err) {
      console.error('Failed to add module', err);
    }
  };

  const handleDeleteModule = async (id: string) => {
    try {
      const { error } = await supabase.from('course_modules').delete().eq('id', id);
      if (error) throw error;
      fetchCurriculum();
    } catch (err) {
      console.error('Failed to delete module', err);
    }
  };

  const handleAddLessonSubmit = async (moduleId: string, lessonCount: number) => {
    if (!newItemTitle.trim()) {
      setAddingLessonTo(null);
      return;
    }
    
    try {
      const { error } = await supabase.from('course_lessons').insert([{
        module_id: moduleId,
        title: newItemTitle,
        type: 'folder',
        duration: '',
        order_index: lessonCount
      }]);
      if (error) throw error;
      setNewItemTitle('');
      setAddingLessonTo(null);
      
      // Auto expand the module
      setExpandedModules(prev => ({ ...prev, [moduleId]: true }));
      fetchCurriculum();
    } catch (err) {
      console.error('Failed to add lesson', err);
    }
  };

  const handleDeleteLesson = async (id: string) => {
    try {
      const { error } = await supabase.from('course_lessons').delete().eq('id', id);
      if (error) throw error;
      fetchCurriculum();
    } catch (err) {
      console.error('Failed to delete lesson', err);
    }
  };

  const handleAddActivitySubmit = async (lessonId: string, actCount: number) => {
    if (!newItemTitle.trim()) {
      setAddingActivityTo(null);
      return;
    }
    
    try {
      const { error } = await supabase.from('course_activities').insert([{
        lesson_id: lessonId,
        title: newItemTitle,
        type: newActivityType,
        duration: '10 min',
        order_index: actCount
      }]);
      if (error) throw error;
      
      setNewItemTitle('');
      setNewActivityType('video');
      setAddingActivityTo(null);
      
      // Auto expand lesson
      setExpandedLessons(prev => ({ ...prev, [lessonId]: true }));
      fetchCurriculum();
    } catch (err) {
      console.error('Failed to add activity', err);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      const { error } = await supabase.from('course_activities').delete().eq('id', id);
      if (error) throw error;
      fetchCurriculum();
    } catch (err) {
      console.error('Failed to delete activity', err);
    }
  };

  if (loading) {
    return <div className="p-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }

  return (
    <>
      {pendingImport && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {lang === 'fr' ? 'Écraser le programme existant ?' : 'Overwrite Curriculum?'}
            </h3>
            <p className="text-slate-600 mb-6">
              {lang === 'fr' 
                ? 'Ce cours contient déjà des modules. L\'importation de ce fichier remplacera le programme existant. Voulez-vous continuer ?' 
                : 'This course already has curriculum modules. Importing this file will overwrite the existing curriculum. Do you want to proceed?'}
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => { setPendingImport(null); setIsImporting(false); }}
                className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-medium"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button 
                onClick={() => executeImport(pendingImport)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium"
              >
                {lang === 'fr' ? 'Oui, remplacer' : 'Yes, Overwrite'}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {lang === 'fr' ? 'Gérer le programme' : 'Manage Curriculum'}
            </h2>
            <p className="text-sm text-slate-500">{courseTitle}</p>
          </div>
        </div>
        <div className="flex items-center flex-wrap gap-3">
          <input 
            type="file" 
            accept=".xlsx, .xls, .csv" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
          />
          <button
            onClick={downloadExcelTemplate}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm hover:border-slate-300"
            title={lang === 'fr' ? 'Télécharger le modèle Excel' : 'Download Excel Template'}
          >
            <Download className="h-4 w-4 text-emerald-600" />
            <span>{lang === 'fr' ? 'Modèle Excel' : 'Download Template'}</span>
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
            title={lang === 'fr' ? 'Importer le programme depuis Excel' : 'Import curriculum from Excel'}
          >
            {isImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} 
            <span>{isImporting ? (lang === 'fr' ? 'Importation...' : 'Importing...') : (lang === 'fr' ? 'Importer Excel' : 'Upload Excel')}</span>
          </button>
          {!addingUnit && (
            <button 
              onClick={() => { setAddingUnit(true); setNewItemTitle(''); }}
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" /> {lang === 'fr' ? 'Ajouter une unité' : 'Add Unit'}
            </button>
          )}
        </div>
      </div>

      
      <div className="p-6 flex flex-col gap-6">
        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm font-medium flex justify-between items-center">
            <span className="whitespace-pre-line">{error}</span>
            <button onClick={() => setError('')}><X className="h-4 w-4" /></button>
          </div>
        )}
        {successMessage && (
          <div className="p-4 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium flex justify-between items-center">
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage('')}><X className="h-4 w-4" /></button>
          </div>
        )}

        {addingUnit && (
          <div className="flex items-center gap-3 bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm">
            <input 
              type="text" 
              autoFocus
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              placeholder="Unit Title (e.g., Unit 1)"
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddModuleSubmit(); if (e.key === 'Escape') setAddingUnit(false); }}
            />
            <button onClick={handleAddModuleSubmit} className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700">
              <Check className="h-5 w-5" />
            </button>
            <button onClick={() => setAddingUnit(false)} className="bg-slate-200 text-slate-600 p-2 rounded-lg hover:bg-slate-300">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        {modules.length === 0 && !addingUnit ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl">
            <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No curriculum modules yet.</p>
            <button onClick={() => { setAddingUnit(true); setNewItemTitle(''); }} className="mt-4 text-blue-600 font-semibold text-sm hover:underline">
              Add your first Unit (e.g. Unit 1)
            </button>
          </div>
        ) : (
          modules.map((mod, idx) => (
            <div key={mod.id} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
              <div 
                className="p-4 border-b border-slate-200 flex items-center justify-between bg-white cursor-pointer hover:bg-slate-50"
                onClick={() => toggleModule(mod.id)}
              >
                <div className="flex items-center gap-3">
                  {expandedModules[mod.id] ? <ChevronDown className="h-5 w-5 text-slate-400" /> : <ChevronRight className="h-5 w-5 text-slate-400" />}
                  <h3 className="font-bold text-slate-800">{mod.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDeleteModule(mod.id); }} 
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              {expandedModules[mod.id] && (
                <div className="p-4 flex flex-col gap-4">
                  {mod.lessons.map((lesson: any, lIdx: number) => (
                    <div key={lesson.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
                      <div 
                        className="p-3 bg-slate-100/50 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100"
                        onClick={() => toggleLesson(lesson.id)}
                      >
                        <div className="flex items-center gap-2">
                          {expandedLessons[lesson.id] ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
                          <span className="font-semibold text-slate-700">{lesson.title}</span>
                          <span className="text-xs text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {lesson.activities?.length || 0} activities
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteLesson(lesson.id); }} 
                            className="text-slate-400 hover:text-red-600 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      
                      {expandedLessons[lesson.id] && (
                        <div className="p-3 flex flex-col gap-2">
                          {(lesson.activities || []).map((act: any) => (
                            <div key={act.id} className="flex items-center justify-between bg-white border border-slate-100 p-2.5 rounded-lg shadow-sm">
                              <div className="flex items-center gap-3">
                                <GripVertical className="h-4 w-4 text-slate-300 cursor-grab" />
                                <div className="p-1 bg-blue-50 text-blue-600 rounded">
                                  {act.type === 'video' ? <Video className="h-3.5 w-3.5" /> : 
                                   act.type === 'audio' ? <Mic className="h-3.5 w-3.5" /> : 
                                   act.type === 'quiz' ? <CheckSquare className="h-3.5 w-3.5" /> : 
                                   <FileText className="h-3.5 w-3.5" />}
                                </div>
                                <span className="font-medium text-slate-700 text-sm">{act.title}</span>
                                <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{act.type}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-xs font-medium text-slate-400">{act.duration}</span>
                                <button onClick={() => handleDeleteActivity(act.id)} className="text-slate-400 hover:text-red-600 transition-colors">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                          
                          {addingActivityTo === lesson.id ? (
                            <div className="flex items-center gap-2 mt-2 p-2 bg-slate-50 rounded-lg border border-slate-200">
                              <select 
                                value={newActivityType}
                                onChange={(e) => setNewActivityType(e.target.value)}
                                className="px-2 py-1.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                              >
                                <option value="video">Video</option>
                                <option value="audio">Audio</option>
                                <option value="document">Document</option>
                                <option value="quiz">Quiz</option>
                              </select>
                              <input 
                                type="text"
                                autoFocus
                                value={newItemTitle}
                                onChange={(e) => setNewItemTitle(e.target.value)}
                                placeholder="e.g. Grammar, Vocabulary"
                                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                                onKeyDown={(e) => { if (e.key === 'Enter') handleAddActivitySubmit(lesson.id, lesson.activities?.length || 0); if (e.key === 'Escape') setAddingActivityTo(null); }}
                              />
                              <button onClick={() => handleAddActivitySubmit(lesson.id, lesson.activities?.length || 0)} className="text-blue-600 hover:bg-blue-100 p-1.5 rounded">
                                <Check className="h-4 w-4" />
                              </button>
                              <button onClick={() => setAddingActivityTo(null)} className="text-slate-500 hover:bg-slate-200 p-1.5 rounded">
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => { setAddingActivityTo(lesson.id); setNewItemTitle(''); setNewActivityType('video'); }}
                              className="mt-1 flex items-center justify-center gap-2 w-full py-2 border-2 border-dashed border-slate-200 rounded-lg text-sm font-semibold text-slate-500 hover:text-slate-800 hover:border-slate-300 hover:bg-slate-50 transition-all"
                            >
                              <Plus className="h-4 w-4" /> Add Activity (Grammar, Vocab, etc.)
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {addingLessonTo === mod.id ? (
                     <div className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
                        <input 
                          type="text"
                          autoFocus
                          value={newItemTitle}
                          onChange={(e) => setNewItemTitle(e.target.value)}
                          placeholder="e.g. 1A, Practical German"
                          className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyDown={(e) => { if (e.key === 'Enter') handleAddLessonSubmit(mod.id, mod.lessons.length); if (e.key === 'Escape') setAddingLessonTo(null); }}
                        />
                        <button onClick={() => handleAddLessonSubmit(mod.id, mod.lessons.length)} className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700">
                          <Check className="h-4 w-4" />
                        </button>
                        <button onClick={() => setAddingLessonTo(null)} className="bg-slate-200 text-slate-600 p-2 rounded-lg hover:bg-slate-300">
                          <X className="h-4 w-4" />
                        </button>
                     </div>
                  ) : (
                    <button 
                      onClick={() => { setAddingLessonTo(mod.id); setNewItemTitle(''); }}
                      className="flex items-center justify-center gap-2 w-full py-3 border-2 border-dashed border-slate-200 rounded-lg text-sm font-semibold text-slate-500 hover:text-slate-800 hover:border-slate-300 hover:bg-white transition-all"
                    >
                      <Plus className="h-4 w-4" /> Add Lesson (e.g. 1A, Practical German)
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
    </>
  );
}
