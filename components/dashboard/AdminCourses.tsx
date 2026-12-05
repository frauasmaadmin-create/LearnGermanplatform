'use client';

import React, { useState, useEffect, useRef } from 'react';
import { translations, Language } from '@/lib/translations';
import { BookOpen, Plus, Edit2, Trash2, Loader2, Save, X, List, Globe, Download, Upload, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '@/lib/supabase';
import AdminCurriculumManager from './AdminCurriculumManager';

interface AdminCoursesProps {
  lang: Language;
}

export default function AdminCourses({ lang }: AdminCoursesProps) {
  const t = translations[lang].dashboard;
  
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [managingCurriculumFor, setManagingCurriculumFor] = useState<{id: string, title: string} | null>(null);
  const [editLang, setEditLang] = useState<'en' | 'fr'>('en');
  
  const [formData, setFormData] = useState({
    title: '',
    level: 'A1',
    exam_prep_type: '',
    description: '',
    marketing_details: {
      hours: '',
      duration: '',
      classesPerWeek: '',
      classDuration: '',
      scheduleInfo: '',
      capacity: '',
      nextStartingDate: '',
      material: '',
      remarks: '',
      goodToKnow: '',
      translations: {
        fr: {
          title: '',
          description: '',
          hours: '',
          duration: '',
          classesPerWeek: '',
          classDuration: '',
          scheduleInfo: '',
          capacity: '',
          nextStartingDate: '',
          material: '',
          remarks: '',
          goodToKnow: ''
        }
      }
    }
  });

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('courses')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (fetchError) throw fetchError;
      setCourses(data || []);
    } catch (err: any) {
      console.error('Error fetching courses:', err);
      setError('Failed to load courses.');
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    void fetchCourses();
  }, []);


  const getInputValue = (field: string, isMarketing = true) => {
    if (editLang === 'en') {
      if (!isMarketing) return (formData as any)[field];
      return (formData.marketing_details as any)[field] || '';
    } else {
      const frTrans = (formData.marketing_details.translations as any)?.fr || {};
      return frTrans[field] || '';
    }
  };

  const handleInputChange = (field: string, value: string, isMarketing = true) => {
    if (editLang === 'en') {
      if (!isMarketing) {
        setFormData(prev => ({ ...prev, [field]: value }));
      } else {
        setFormData(prev => ({ ...prev, marketing_details: { ...prev.marketing_details, [field]: value } }));
      }
    } else {
      setFormData(prev => {
        const frTrans = prev.marketing_details.translations?.fr || {};
        return {
          ...prev,
          marketing_details: {
            ...prev.marketing_details,
            translations: {
              ...(prev.marketing_details.translations || {}),
              fr: { ...frTrans, [field]: value }
            }
          }
        };
      });
    }
  };

  const handleAddNew = () => {
    setFormData({
      title: '',
      level: 'A1',
      exam_prep_type: '',
      description: '',
      marketing_details: {
        hours: '', duration: '', classesPerWeek: '', classDuration: '', scheduleInfo: '', capacity: '', nextStartingDate: '', material: '', remarks: '', goodToKnow: '', translations: { fr: { title: '', description: '', hours: '', duration: '', classesPerWeek: '', classDuration: '', scheduleInfo: '', capacity: '', nextStartingDate: '', material: '', remarks: '', goodToKnow: '' } }
      }
    });
    setEditingId(null);
    setIsEditing(true);
  };

  const handleEdit = (course: any) => {
    const md = course.marketing_details || {};
    const frMd = md.translations?.fr || {};
    setFormData({
      title: course.title || '',
      level: course.level || 'A1',
      exam_prep_type: course.exam_prep_type || '',
      description: course.description || '',
      marketing_details: {
        hours: md.hours || '',
        duration: md.duration || '',
        classesPerWeek: md.classesPerWeek || '',
        classDuration: md.classDuration || '',
        scheduleInfo: md.scheduleInfo || '',
        capacity: md.capacity || '',
        nextStartingDate: md.nextStartingDate || '',
        material: md.material || '',
        remarks: md.remarks || '',
        goodToKnow: md.goodToKnow || '',
        translations: {
          fr: {
            title: frMd.title || '',
            description: frMd.description || '',
            hours: frMd.hours || '',
            duration: frMd.duration || '',
            classesPerWeek: frMd.classesPerWeek || '',
            classDuration: frMd.classDuration || '',
            scheduleInfo: frMd.scheduleInfo || '',
            capacity: frMd.capacity || '',
            nextStartingDate: frMd.nextStartingDate || '',
            material: frMd.material || '',
            remarks: frMd.remarks || '',
            goodToKnow: frMd.goodToKnow || ''
          }
        }
      }
    });
    setEditingId(course.id);
    setIsEditing(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('courses')
        .delete()
        .eq('id', id);
        
      if (deleteError) throw deleteError;
      setCourses(courses.filter(c => c.id !== id));
    } catch (err: any) {
      console.error('Error deleting course:', err);
      alert('Failed to delete course.');
    }
  };

  const handleSave = async () => {
    if (!formData.title) {
      alert('Title is required');
      return;
    }
    
    try {
      setLoading(true);
      
      const payload = {
        title: formData.title,
        level: formData.level,
        exam_prep_type: formData.exam_prep_type || null,
        description: formData.description || null,
        marketing_details: formData.marketing_details
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from('courses')
          .update(payload)
          .eq('id', editingId);
          
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('courses')
          .insert([payload]);
          
        if (insertError) throw insertError;
      }
      
      setIsEditing(false);
      void fetchCourses();
    } catch (err: any) {
      console.error('Error saving course:', err);
      alert('Failed to save course: ' + (err.message || err.details || 'Unknown error'));
      setLoading(false);
    }
  };

  const downloadExcelTemplate = () => {
    const sampleData = [
      {
        'Title': 'General English A1 - Beginners',
        'Level': 'A1',
        'Exam Prep Type': '',
        'Description': 'Comprehensive beginner English covering essential vocabulary, pronunciation, grammar basics, and real-life speaking skills.',
        'Hours': '40 hours',
        'Duration': '8 weeks',
        'Classes Per Week': '2 classes / week',
        'Class Duration': '90 minutes',
        'Schedule Info': 'Mon & Wed 18:00 - 19:30',
        'Capacity': 'Max 10 students',
        'Next Starting Date': '2026-11-15',
        'Materials': 'Cambridge English Starter Book + Audio files',
        'Good To Know': 'Includes certificate of completion and online practice portal',
        'Remarks': 'Suitable for total beginners with no prior English knowledge',
        'Title (FR)': 'Anglais Général A1 - Débutants',
        'Description (FR)': 'Cours complet pour débutants couvrant le vocabulaire essentiel, la prononciation et l\'expression orale.',
        'Schedule Info (FR)': 'Lun & Mer 18h00 - 19h30'
      },
      {
        'Title': 'IELTS Intensive Exam Preparation (B2-C1)',
        'Level': 'B2',
        'Exam Prep Type': 'IELTS',
        'Description': 'Targeted preparation for IELTS Academic & General Training: Listening, Reading, Writing Task 1 & 2, and full Speaking practice.',
        'Hours': '60 hours',
        'Duration': '6 weeks',
        'Classes Per Week': '3 classes / week',
        'Class Duration': '120 minutes',
        'Schedule Info': 'Sun, Tue & Thu 19:00 - 21:00',
        'Capacity': 'Max 8 students',
        'Next Starting Date': '2026-12-01',
        'Materials': 'Official Cambridge IELTS Prep Guides + Exam Practice Tests',
        'Good To Know': 'Includes 4 full timed simulated exams with personalized scoring & feedback',
        'Remarks': 'Placement test required prior to enrollment',
        'Title (FR)': 'Préparation Intensive à l\'examen IELTS (B2-C1)',
        'Description (FR)': 'Préparation ciblée pour IELTS Academic & General Training avec examens blancs chronométrés.',
        'Schedule Info (FR)': 'Dim, Mar & Jeu 19h00 - 21h00'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    
    // Set column widths for easy viewing
    worksheet['!cols'] = [
      { wch: 35 }, // Title
      { wch: 8 },  // Level
      { wch: 16 }, // Exam Prep Type
      { wch: 45 }, // Description
      { wch: 12 }, // Hours
      { wch: 12 }, // Duration
      { wch: 18 }, // Classes Per Week
      { wch: 16 }, // Class Duration
      { wch: 25 }, // Schedule Info
      { wch: 18 }, // Capacity
      { wch: 18 }, // Next Starting Date
      { wch: 35 }, // Materials
      { wch: 40 }, // Good To Know
      { wch: 35 }, // Remarks
      { wch: 35 }, // Title (FR)
      { wch: 45 }, // Description (FR)
      { wch: 25 }  // Schedule Info (FR)
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Courses');
    XLSX.writeFile(workbook, 'CALL_Courses_Template.xlsx');
  };

  const handleExcelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      setUploadStatus(null);

      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        throw new Error(lang === 'fr' ? 'Le fichier Excel est vide.' : 'The Excel file is empty.');
      }

      const worksheet = workbook.Sheets[sheetName];
      const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (!rawRows || rawRows.length === 0) {
        throw new Error(lang === 'fr' ? 'Aucune ligne de données trouvée dans le fichier.' : 'No data rows found in spreadsheet.');
      }

      // Helper to find value from row regardless of header case or punctuation
      const getVal = (row: any, ...keys: string[]) => {
        const rowKeys = Object.keys(row);
        for (const target of keys) {
          const cleanTarget = target.toLowerCase().replace(/[^a-z0-9]/g, '');
          const match = rowKeys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanTarget);
          if (match && row[match] !== undefined && row[match] !== null && String(row[match]).trim() !== '') {
            return String(row[match]).trim();
          }
        }
        return '';
      };

      const parsedCourses = [];

      for (let i = 0; i < rawRows.length; i++) {
        const row = rawRows[i];
        const title = getVal(row, 'Title', 'Course Title', 'Course', 'Titre', 'Nom');
        
        // Skip completely blank rows
        if (!title && Object.values(row).every(v => !v || String(v).trim() === '')) {
          continue;
        }

        if (!title) {
          throw new Error(
            lang === 'fr' 
              ? `La ligne ${i + 2} n'a pas de titre de cours valide.` 
              : `Row ${i + 2} is missing a valid Course Title.`
          );
        }

        const rawLevel = getVal(row, 'Level', 'Niveau', 'Course Level') || 'A1';
        const upperLevel = rawLevel.toUpperCase();
        const validLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
        const level = validLevels.includes(upperLevel) ? upperLevel : 'A1';

        const examPrepType = getVal(row, 'Exam Prep Type', 'Exam Prep', 'Exam', 'Examen', 'Prep Type') || null;
        const description = getVal(row, 'Description', 'Desc') || null;

        const hours = getVal(row, 'Hours', 'Total Hours', 'Heures');
        const duration = getVal(row, 'Duration', 'Duree', 'Length');
        const classesPerWeek = getVal(row, 'Classes Per Week', 'Classes/Week', 'Cours par semaine');
        const classDuration = getVal(row, 'Class Duration', 'Duree du cours', 'Session Duration');
        const scheduleInfo = getVal(row, 'Schedule Info', 'Schedule', 'Horaires', 'Horaire');
        const capacity = getVal(row, 'Capacity', 'Capacite', 'Max Students');
        const nextStartingDate = getVal(row, 'Next Starting Date', 'Start Date', 'Starting Date', 'Date de debut');
        const material = getVal(row, 'Materials', 'Material', 'Materiel', 'Books');
        const remarks = getVal(row, 'Remarks', 'Remarques', 'Notes');
        const goodToKnow = getVal(row, 'Good To Know', 'Bon a savoir', 'Highlight');

        // Optional French fields
        const titleFr = getVal(row, 'Title (FR)', 'Titre (FR)', 'Title FR', 'Titre FR');
        const descFr = getVal(row, 'Description (FR)', 'Desc (FR)', 'Description FR');
        const hoursFr = getVal(row, 'Hours (FR)', 'Heures (FR)', 'Hours FR');
        const durationFr = getVal(row, 'Duration (FR)', 'Duree (FR)');
        const cpwFr = getVal(row, 'Classes Per Week (FR)', 'Cours par semaine (FR)');
        const cdFr = getVal(row, 'Class Duration (FR)', 'Duree du cours (FR)');
        const schedFr = getVal(row, 'Schedule Info (FR)', 'Horaires (FR)');
        const capFr = getVal(row, 'Capacity (FR)', 'Capacite (FR)');
        const nsdFr = getVal(row, 'Next Starting Date (FR)', 'Date de debut (FR)');
        const matFr = getVal(row, 'Materials (FR)', 'Materiel (FR)');
        const remFr = getVal(row, 'Remarks (FR)', 'Remarques (FR)');
        const gtkFr = getVal(row, 'Good To Know (FR)', 'Bon a savoir (FR)');

        parsedCourses.push({
          title,
          level,
          exam_prep_type: examPrepType,
          description,
          marketing_details: {
            hours,
            duration,
            classesPerWeek,
            classDuration,
            scheduleInfo,
            capacity,
            nextStartingDate,
            material,
            remarks,
            goodToKnow,
            translations: {
              fr: {
                title: titleFr || title,
                description: descFr || description,
                hours: hoursFr || hours,
                duration: durationFr || duration,
                classesPerWeek: cpwFr || classesPerWeek,
                classDuration: cdFr || classDuration,
                scheduleInfo: schedFr || scheduleInfo,
                capacity: capFr || capacity,
                nextStartingDate: nsdFr || nextStartingDate,
                material: matFr || material,
                remarks: remFr || remarks,
                goodToKnow: gtkFr || goodToKnow
              }
            }
          }
        });
      }

      if (parsedCourses.length === 0) {
        throw new Error(lang === 'fr' ? 'Aucun cours valide trouvé dans le fichier.' : 'No valid course rows found in the file.');
      }

      // Save directly to the Supabase database
      const { error: insertError } = await supabase
        .from('courses')
        .insert(parsedCourses);

      if (insertError) {
        throw insertError;
      }

      setUploadStatus({
        type: 'success',
        message: lang === 'fr' 
          ? `🎉 Félicitations ! ${parsedCourses.length} cours ont été importés et enregistrés avec succès.`
          : `🎉 Success! ${parsedCourses.length} course(s) imported and saved to database successfully.`
      });

      // Refresh list immediately
      await fetchCourses();

    } catch (err: any) {
      console.error('Error importing Excel:', err);
      setUploadStatus({
        type: 'error',
        message: err.message || (lang === 'fr' ? 'Erreur lors de l\'importation du fichier Excel.' : 'Failed to import Excel file.')
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (loading && courses.length === 0 && !isEditing) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (managingCurriculumFor) {
    return (
      <AdminCurriculumManager
        courseId={managingCurriculumFor.id}
        courseTitle={managingCurriculumFor.title}
        onBack={() => setManagingCurriculumFor(null)}
        lang={lang}
      />
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-600" />
          {lang === 'fr' ? 'Gérer les cours' : 'Manage Courses'}
        </h2>
        {!isEditing && (
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Download sample Excel template */}
            <button
              onClick={downloadExcelTemplate}
              type="button"
              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all shadow-sm hover:border-slate-400"
              title={lang === 'fr' ? 'Télécharger un modèle Excel prêt à l\'emploi' : 'Download sample Excel template'}
            >
              <Download className="h-4 w-4 text-emerald-600" />
              <span>{lang === 'fr' ? 'Modèle Excel' : 'Excel Template'}</span>
            </button>

            {/* Upload Excel file */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
              title={lang === 'fr' ? 'Importer des cours depuis un fichier Excel' : 'Import courses from Excel'}
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>{isUploading ? (lang === 'fr' ? 'Importation...' : 'Importing...') : (lang === 'fr' ? 'Importer Excel' : 'Upload Excel')}</span>
            </button>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleExcelUpload}
              accept=".xlsx, .xls, .csv"
              className="hidden"
            />

            {/* Standard manual Add Course */}
            <button 
              onClick={handleAddNew}
              type="button"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm ml-auto sm:ml-0"
            >
              <Plus className="h-4 w-4" />
              <span>{lang === 'fr' ? 'Ajouter un cours' : 'Add Course'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="p-6">
        {/* Upload feedback banner */}
        {uploadStatus && (
          <div className={`p-4 rounded-xl mb-6 flex items-start justify-between gap-3 border ${
            uploadStatus.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <div className="flex items-center gap-2.5">
              {uploadStatus.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
              )}
              <span className="text-sm font-medium">{uploadStatus.message}</span>
            </div>
            <button
              onClick={() => setUploadStatus(null)}
              className="text-slate-400 hover:text-slate-600 p-1"
              type="button"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-lg mb-6 text-sm font-medium">
            {error}
          </div>
        )}

        {isEditing ? (
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
            
            <h3 className="font-bold text-lg text-slate-900 mb-4">
              {editingId ? (lang === 'fr' ? 'Modifier le cours' : 'Edit Course') : (lang === 'fr' ? 'Créer un nouveau cours' : 'Create New Course')}
            </h3>
            
            <div className="flex border-b border-slate-200 mb-6">
              <button
                onClick={() => setEditLang('en')}
                className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${editLang === 'en' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                English Details
              </button>
              <button
                onClick={() => setEditLang('fr')}
                className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${editLang === 'fr' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                French Details
              </button>
            </div>

            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Titre du cours *' : 'Course Title *'}</label>
                <input 
                  type="text"
                  value={getInputValue('title', false)}
                  onChange={(e) => handleInputChange('title', e.target.value, false)}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                  placeholder="e.g. Intensive German A1"
                />
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Niveau *' : 'Level *'}</label>
                <select 
                  value={formData.level}
                  onChange={(e) => setFormData({...formData, level: e.target.value})}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                  <option value="C2">C2</option>
                  <option value="none">None / General</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Cours particuliers (Optionnel)' : 'One-on-one classes (Optional)'}</label>
                <input 
                  type="text"
                  value={formData.exam_prep_type}
                  onChange={(e) => setFormData({...formData, exam_prep_type: e.target.value})}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
                  placeholder="e.g. 1-on-1 Focus"
                />
              </div>
              
              <div className="space-y-2 md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Description' : 'Description'}</label>
                <textarea 
                  value={getInputValue('description', false)}
                  onChange={(e) => handleInputChange('description', e.target.value, false)}
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none min-h-[100px]"
                  placeholder="Describe what students will learn..."
                />

              </div>

              {/* Marketing & Landing Page Details */}
              <div className="col-span-1 md:col-span-2 pt-6 mt-2 border-t border-slate-100">
                <h4 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <Globe className="h-5 w-5 text-blue-600" /> {lang === 'fr' ? 'Détails de la page de destination publique' : 'Public Landing Page Details'}
                </h4>
                <p className="text-sm text-slate-500 mb-6">{lang === 'fr' ? 'Ces détails seront affichés publiquement sur votre page d\'accueil lorsqu\'un étudiant cliquera sur ce cours.' : 'These details will be displayed publicly on your homepage when a student clicks on this course.'}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Prochaine date de début' : 'Next Starting Date'}</label>
                    <input type="text" value={getInputValue('nextStartingDate')} onChange={(e) => handleInputChange('nextStartingDate', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. October 15, 2026" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Heures totales' : 'Total Hours'}</label>
                    <input type="text" value={getInputValue('hours')} onChange={(e) => handleInputChange('hours', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. 40 Hours" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Durée du cours' : 'Course Duration'}</label>
                    <input type="text" value={getInputValue('duration')} onChange={(e) => handleInputChange('duration', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. 8 Weeks" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Cours par semaine' : 'Classes per Week'}</label>
                    <input type="text" value={getInputValue('classesPerWeek')} onChange={(e) => handleInputChange('classesPerWeek', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. 2 classes" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Durée du cours' : 'Class Duration'}</label>
                    <input type="text" value={getInputValue('classDuration')} onChange={(e) => handleInputChange('classDuration', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. 1.5 hours" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Détails de l\'emploi du temps' : 'Schedule Details'}</label>
                    <input type="text" value={getInputValue('scheduleInfo')} onChange={(e) => handleInputChange('scheduleInfo', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. Mon/Wed 18:00 - 19:30" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Capacité de la classe' : 'Class Capacity'}</label>
                    <input type="text" value={getInputValue('capacity')} onChange={(e) => handleInputChange('capacity', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. Max 10 students" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Matériel requis' : 'Required Materials'}</label>
                    <input type="text" value={getInputValue('material')} onChange={(e) => handleInputChange('material', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. Menschen A1.1 Coursebook" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Bon à savoir' : 'Good to Know (Highlight)'}</label>
                    <input type="text" value={getInputValue('goodToKnow')} onChange={(e) => handleInputChange('goodToKnow', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. Certificate of completion included" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-700">{lang === 'fr' ? 'Remarques supplémentaires' : 'Additional Remarks'}</label>
                    <input type="text" value={getInputValue('remarks')} onChange={(e) => handleInputChange('remarks', e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none" placeholder="e.g. Ideal for absolute beginners" />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <button 
                onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                disabled={loading}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button 
                onClick={handleSave}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
                disabled={loading}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {lang === 'fr' ? 'Enregistrer le cours' : 'Save Course'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            {courses.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200 border-dashed">
                <p className="text-slate-500 font-medium">{lang === 'fr' ? 'Aucun cours trouvé. Créez votre premier cours !' : 'No courses found. Create your first course!'}</p>
              </div>
            ) : (
              courses.map(course => (
                <div key={course.id} className="border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-blue-300 transition-colors bg-slate-50 hover:bg-white group">
                  <div className="flex flex-col gap-2">
                    <h3 className="font-bold text-slate-900 text-lg">{lang === 'fr' ? (course.marketing_details?.translations?.fr?.title || course.title) : course.title}</h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded bg-blue-100 text-blue-800 text-sm font-bold tracking-wide">
                        {course.level}
                      </span>
                      {course.exam_prep_type && (
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded bg-amber-100 text-amber-800 text-sm font-bold tracking-wide">
                          {lang === 'fr' ? '1-à-1 : ' : '1-on-1: '}{course.exam_prep_type}
                        </span>
                      )}
                    </div>
                    {(lang === 'fr' ? (course.marketing_details?.translations?.fr?.description || course.description) : course.description) && (
                      <p className="text-slate-600 text-sm mt-1 max-w-2xl">{lang === 'fr' ? (course.marketing_details?.translations?.fr?.description || course.description) : course.description}</p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity mt-4 md:mt-0">
                    <button 
                      onClick={() => setManagingCurriculumFor({ id: course.id, title: course.title })}
                      className="p-2 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors flex items-center gap-2 text-sm font-semibold px-3"
                      title={lang === 'fr' ? 'Gérer le programme' : 'Manage Curriculum'}
                    >
                      <List className="h-5 w-5" />
                      <span className="hidden sm:inline">{lang === 'fr' ? 'Programme' : 'Curriculum'}</span>
                    </button>
                    <button 
                      onClick={() => handleEdit(course)}
                      className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title={lang === 'fr' ? 'Modifier' : 'Edit'}
                    >
                      <Edit2 className="h-5 w-5" />
                    </button>
                    <button 
                      onClick={() => handleDelete(course.id)}
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title={lang === 'fr' ? 'Supprimer' : 'Delete'}
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
