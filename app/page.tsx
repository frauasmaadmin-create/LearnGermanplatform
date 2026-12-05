'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { BookOpen, GraduationCap, Users, Video, Phone, Mail, ArrowRight, CheckCircle2, MapPin, MessageCircle, Instagram, X, Clock, Calendar, Users2, BookMarked, Info , ChevronLeft, ChevronRight, LineChart } from 'lucide-react';
import { translations, Language } from '@/lib/translations';
import { B2BModal } from '@/components/landing/B2BModal';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/lib/language-context';

export default function Home() {
  const { language, setLanguage } = useLanguage();
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [activeCourses, setActiveCourses] = useState<any[]>([]);
  const [isB2BModalOpen, setIsB2BModalOpen] = useState(false);
  const [cmsContent, setCmsContent] = useState<any>(null);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const handleOpenB2B = () => setIsB2BModalOpen(true);
    document.addEventListener('open-b2b-modal', handleOpenB2B);
    return () => document.removeEventListener('open-b2b-modal', handleOpenB2B);
  }, []);
  
  const baseT = translations[language].landing;
  
  // Merge CMS content with static translations if available
  const t = { ...baseT };
  if (cmsContent) {
    
    
    // We will handle courses and about directly from cmsContent in the JSX where needed,
    // or map them to t properties if they match.
  }
  
  
  const b2bSlide = {
    title: cmsContent?.b2bSlide?.title || t.b2bCarouselTitle,
    subtitle: cmsContent?.b2bSlide?.subtitle || t.b2bCarouselDesc,
    image: cmsContent?.b2bSlide?.image || "",
    isB2B: true
  };

  const showB2BSlide = cmsContent?.b2bSlide?.enabled !== false;

  const carouselSlides = cmsContent?.carousel && cmsContent.carousel.length > 0 
    ? (showB2BSlide ? [...cmsContent.carousel, b2bSlide] : cmsContent.carousel)
    : [
    {
      title: t.heroTitle1 + " " + t.heroTitle2,
      subtitle: t.heroDesc,
      image: "https://picsum.photos/seed/german1/1920/1080",
      ctaText: t.exploreCourses,
      ctaLink: "#programs"
    },
    b2bSlide
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [carouselSlides.length]);
  

  const getLevelTheme = (level: string, examType?: string | null) => {
    if (examType) {
      return {
        badgeBg: 'bg-indigo-600 text-white',
        headerBg: 'bg-indigo-50/80 border-indigo-100',
        hoverBorder: 'hover:border-indigo-500',
        titleHover: 'group-hover:text-indigo-600',
        ctaHover: 'group-hover:bg-indigo-50 group-hover:text-indigo-700',
        ctaIcon: 'text-indigo-600',
        levelLabel: examType,
        levelTagBg: 'bg-indigo-100 text-indigo-900',
      };
    }

    const norm = (level || '').toUpperCase().trim();
    switch (norm) {
      case 'A1': // Beginner -> Purple
        return {
          badgeBg: 'bg-purple-600 text-white shadow-sm shadow-purple-200',
          headerBg: 'bg-purple-50/80 border-purple-100',
          hoverBorder: 'hover:border-purple-500',
          titleHover: 'group-hover:text-purple-600',
          ctaHover: 'group-hover:bg-purple-50 group-hover:text-purple-700',
          ctaIcon: 'text-purple-600',
          levelLabel: language === 'fr' ? 'A1 • Débutant' : 'A1 • Beginner',
          levelTagBg: 'bg-purple-100 text-purple-900',
        };
      case 'A2': // Elementary -> Red
        return {
          badgeBg: 'bg-red-600 text-white shadow-sm shadow-red-200',
          headerBg: 'bg-red-50/80 border-red-100',
          hoverBorder: 'hover:border-red-500',
          titleHover: 'group-hover:text-red-600',
          ctaHover: 'group-hover:bg-red-50 group-hover:text-red-700',
          ctaIcon: 'text-red-600',
          levelLabel: language === 'fr' ? 'A2 • Élémentaire' : 'A2 • Elementary',
          levelTagBg: 'bg-red-100 text-red-900',
        };
      case 'B1': // Pre-intermediate -> Blue
        return {
          badgeBg: 'bg-blue-600 text-white shadow-sm shadow-blue-200',
          headerBg: 'bg-blue-50/80 border-blue-100',
          hoverBorder: 'hover:border-blue-500',
          titleHover: 'group-hover:text-blue-600',
          ctaHover: 'group-hover:bg-blue-50 group-hover:text-blue-700',
          ctaIcon: 'text-blue-600',
          levelLabel: language === 'fr' ? 'B1 • Pré-intermédiaire' : 'B1 • Pre-Intermediate',
          levelTagBg: 'bg-blue-100 text-blue-900',
        };
      case 'B2': // Intermediate / Upper-intermediate -> Emerald
        return {
          badgeBg: 'bg-emerald-600 text-white shadow-sm shadow-emerald-200',
          headerBg: 'bg-emerald-50/80 border-emerald-100',
          hoverBorder: 'hover:border-emerald-500',
          titleHover: 'group-hover:text-emerald-600',
          ctaHover: 'group-hover:bg-emerald-50 group-hover:text-emerald-700',
          ctaIcon: 'text-emerald-600',
          levelLabel: language === 'fr' ? 'B2 • Intermédiaire' : 'B2 • Intermediate',
          levelTagBg: 'bg-emerald-100 text-emerald-900',
        };
      case 'C1': // Advanced -> Amber / Orange
        return {
          badgeBg: 'bg-amber-600 text-white shadow-sm shadow-amber-200',
          headerBg: 'bg-amber-50/80 border-amber-100',
          hoverBorder: 'hover:border-amber-500',
          titleHover: 'group-hover:text-amber-600',
          ctaHover: 'group-hover:bg-amber-50 group-hover:text-amber-700',
          ctaIcon: 'text-amber-600',
          levelLabel: language === 'fr' ? 'C1 • Avancé' : 'C1 • Advanced',
          levelTagBg: 'bg-amber-100 text-amber-900',
        };
      case 'C2': // Mastery -> Rose
        return {
          badgeBg: 'bg-rose-600 text-white shadow-sm shadow-rose-200',
          headerBg: 'bg-rose-50/80 border-rose-100',
          hoverBorder: 'hover:border-rose-500',
          titleHover: 'group-hover:text-rose-600',
          ctaHover: 'group-hover:bg-rose-50 group-hover:text-rose-700',
          ctaIcon: 'text-rose-600',
          levelLabel: language === 'fr' ? 'C2 • Maîtrise' : 'C2 • Mastery',
          levelTagBg: 'bg-rose-100 text-rose-900',
        };
      default:
        return {
          badgeBg: 'bg-purple-600 text-white',
          headerBg: 'bg-yellow-50/80 border-yellow-100',
          hoverBorder: 'hover:border-purple-500',
          titleHover: 'group-hover:text-purple-600',
          ctaHover: 'group-hover:bg-purple-50 group-hover:text-purple-700',
          ctaIcon: 'text-purple-600',
          levelLabel: level || (language === 'fr' ? 'Cours' : 'Course'),
          levelTagBg: 'bg-slate-100 text-slate-800',
        };
    }
  };

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % carouselSlides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + carouselSlides.length) % carouselSlides.length);

  const router = useRouter();
  
  useEffect(() => {
    const fetchCms = async () => {
      try {
        const { data, error } = await supabase
          .from('landing_page_content')
          .select('content')
          .eq('language', language)
          .single();
        if (!error && data) {
          setCmsContent(data.content);
        } else {
          setCmsContent(null);
        }
        
        // Fetch active courses for the homepage
        const { data: coursesData } = await supabase
          .from('courses')
          .select('*')
          .order('created_at', { ascending: true });
        
        if (coursesData) {
          setActiveCourses(coursesData);
        }

      } catch (err) {
        console.error('Error fetching CMS content:', err);
      }
    };
    fetchCms();
  }, [language]);

  // Capture hash synchronously to avoid race condition with Supabase clearing it
  const initialHash = typeof window !== 'undefined' ? window.location.hash : '';

  useEffect(() => {
    // If Supabase authentication redirects here because of missing redirect URL configuration,
    // we catch the hash fragment OR query parameters and redirect to the correct auth page.
    
    // 1. Check hash fragment (Implicit Flow)
    const hashToUse = window.location.hash || initialHash;
    if (hashToUse) {
      const hash = hashToUse.startsWith('#') ? hashToUse.substring(1) : hashToUse;
      const params = new URLSearchParams(hash);
      const type = params.get('type');
      const hasToken = params.has('access_token');
      if (type === 'invite' || type === 'recovery' || hasToken) {
        window.location.href = `/auth/update-password#${hash}`;
        return;
      }
    }
    
    // 2. Check query parameters (PKCE Flow)
    if (typeof window !== 'undefined' && window.location.search) {
      const search = window.location.search;
      const params = new URLSearchParams(search);
      const type = params.get('type');
      const tokenHash = params.get('token_hash');
      const code = params.get('code');
      if (type === 'invite' || type === 'recovery' || tokenHash || code) {
        window.location.href = `/auth/update-password${search}`;
        return;
      }
    }
  }, [router, initialHash]);

  const getLocalizedCourse = (course: any) => {
    if (!course) return null;
    const md = course.marketing_details || {};
    const frTrans = md.translations?.fr || {};

    if (language === 'fr') {
      return {
        ...course,
        title: frTrans.title || course.title,
        description: frTrans.description || course.description,
        marketing_details: {
          ...md,
          hours: frTrans.hours || md.hours || '',
          duration: frTrans.duration || md.duration || '',
          capacity: frTrans.capacity || md.capacity || '',
          material: frTrans.material || md.material || '',
          remarks: frTrans.remarks || md.remarks || '',
          goodToKnow: frTrans.goodToKnow || md.goodToKnow || '',
          classesPerWeek: frTrans.classesPerWeek || md.classesPerWeek || '',
          classDuration: frTrans.classDuration || md.classDuration || '',
          scheduleInfo: frTrans.scheduleInfo || md.scheduleInfo || '',
          nextStartingDate: frTrans.nextStartingDate || md.nextStartingDate || ''
        }
      };
    }

    // Default English: use English fields, fallback to French translation if English is empty
    return {
      ...course,
      title: course.title || frTrans.title,
      description: course.description || frTrans.description,
      marketing_details: {
        ...md,
        hours: md.hours || frTrans.hours || '',
        duration: md.duration || frTrans.duration || '',
        capacity: md.capacity || frTrans.capacity || '',
        material: md.material || frTrans.material || '',
        remarks: md.remarks || frTrans.remarks || '',
        goodToKnow: md.goodToKnow || frTrans.goodToKnow || '',
        classesPerWeek: md.classesPerWeek || frTrans.classesPerWeek || '',
        classDuration: md.classDuration || frTrans.classDuration || '',
        scheduleInfo: md.scheduleInfo || frTrans.scheduleInfo || '',
        nextStartingDate: md.nextStartingDate || frTrans.nextStartingDate || ''
      }
    };
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-800">
      {/* HEADER */}
      <header className="sticky top-0 z-50 w-full bg-yellow-50 border-b border-yellow-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 mr-2 sm:mr-4">
            <Image src="/Logo.png" alt="Learn German With Frau Asma Logo" width={48} height={48} className="object-contain rounded-full shadow-sm w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0" referrerPolicy="no-referrer" />
            <div className="flex flex-col">
              <span className="font-bold text-[11px] sm:text-base lg:text-xl leading-tight tracking-tight text-black uppercase drop-shadow-sm whitespace-nowrap">
                LEARN GERMAN
              </span>
              <span className="text-[9px] sm:text-xs lg:text-sm text-slate-600 font-medium tracking-wide whitespace-nowrap">
                With Frau Asma
              </span>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center gap-4 lg:gap-6 font-medium text-slate-600 text-sm lg:text-base flex-shrink mx-auto overflow-hidden">
            <a href="#" className="hover:text-blue-600 transition-colors">{t.navHome}</a>
            <a href="#programs" className="hover:text-blue-600 transition-colors">{t.exploreCourses}</a>
            <a href="#about" className="hover:text-blue-600 transition-colors">{t.navAbout}</a>
            <a href="#contact" className="hover:text-blue-600 transition-colors">{t.contactUs}</a>
            <button 
              onClick={() => setIsB2BModalOpen(true)}
              className="text-[#DD0000] font-bold border border-[#DD0000] px-4 py-1.5 rounded-full hover:bg-[#DD0000] hover:text-white transition-colors"
            >
              {t.schoolPartnerships}
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            {/* Language Selector Flags */}
            <div className="flex items-center gap-2 mr-1 sm:mr-2">
              <button 
                onClick={() => setLanguage('en')}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border-2 transition-all flex items-center justify-center bg-slate-200 flex-shrink-0 ${language === 'en' ? 'border-blue-600 shadow-md scale-110' : 'border-transparent opacity-70 hover:opacity-100'}`}
                title="English"
              >
                <Image src="/flags/GB.png" alt="English" width={32} height={32} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
              </button>
              <button 
                onClick={() => setLanguage('fr')}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border-2 transition-all flex items-center justify-center bg-slate-200 flex-shrink-0 ${language === 'fr' ? 'border-blue-600 shadow-md scale-110' : 'border-transparent opacity-70 hover:opacity-100'}`}
                title="Français"
              >
                <Image src="/flags/FR.png" alt="Français" width={32} height={32} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
              </button>
            </div>

            <a href="/auth" className="hidden sm:inline-flex px-3 sm:px-4 py-2 text-sm lg:text-lg font-semibold text-blue-700 hover:text-blue-800 transition-colors">
              {t.login}
            </a>
            <a href="/register" className="inline-flex items-center justify-center rounded-md bg-red-600 px-3 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm lg:text-lg font-semibold text-white shadow-sm hover:bg-red-500 transition-colors whitespace-nowrap">
              {t.signup}
            </a>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-grow">
        
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-slate-50 h-[600px] flex items-center justify-center group">
          {carouselSlides.map((slide: any, index: number) => {
            const bgClass = index % 2 === 0 
              ? 'bg-gradient-to-br from-blue-50 to-indigo-100' 
              : 'bg-gradient-to-br from-rose-50 to-orange-100';
              
            return (
              <div 
                key={index} 
                className={`absolute inset-0 transition-opacity duration-1000 ${index === currentSlide ? 'opacity-100' : 'opacity-0 z-0'} ${bgClass}`}
              >
                {/* Background image if provided */}
                {slide.image && (
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <img 
                      src={slide.image} 
                      alt="" 
                      className="w-full h-full object-cover opacity-20 filter saturate-120 scale-105 transition-transform duration-1000 ease-out" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-white/70 via-white/30 to-white/60"></div>
                  </div>
                )}

                {/* Decorative background shapes */}
                <div className="absolute inset-0 opacity-30 pointer-events-none">
                  <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-white blur-3xl mix-blend-overlay animate-pulse"></div>
                  <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-white blur-3xl mix-blend-overlay"></div>
                </div>
                
                <div className={`absolute inset-0 flex flex-col items-center justify-center text-center px-4 transition-transform duration-1000 ${index === currentSlide ? 'translate-y-0 scale-100' : 'translate-y-8 scale-95'}`}>
                  <div className="max-w-4xl mx-auto z-10">
                    <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight text-slate-900 mb-6 leading-[1.1] drop-shadow-xs">
                      {slide.title}
                    </h1>
                    <p className="text-lg sm:text-xl lg:text-3xl text-slate-700 mb-10 max-w-2xl leading-relaxed mx-auto font-medium">
                      {slide.subtitle}
                    </p>
                    {(slide as any).isB2B ? (
                      <button 
                        onClick={() => setIsB2BModalOpen(true)}
                        className="bg-[#1A365D] hover:bg-[#2a4a7f] text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 cursor-pointer"
                      >
                        {slide.ctaText || (t as any).b2bRequestBtn}
                      </button>
                    ) : (
                      <button 
                        onClick={() => {
                          const target = slide.ctaLink || '#programs';
                          if (target.startsWith('#')) {
                            const el = document.querySelector(target);
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth' });
                            } else {
                              window.location.hash = target;
                            }
                          } else {
                            router.push(target);
                          }
                        }} 
                        className="bg-[#DD0000] hover:bg-red-700 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 cursor-pointer"
                      >
                        {slide.ctaText || t.exploreCourses}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          
          {/* Carousel Controls */}
          {carouselSlides.length > 1 && (
            <>
              <button 
                onClick={prevSlide}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/5 hover:bg-black/10 backdrop-blur-md rounded-full flex items-center justify-center text-slate-700 opacity-0 group-hover:opacity-100 transition-all z-20"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button 
                onClick={nextSlide}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/5 hover:bg-black/10 backdrop-blur-md rounded-full flex items-center justify-center text-slate-700 opacity-0 group-hover:opacity-100 transition-all z-20"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
              
              <div className="absolute bottom-8 left-1/2 -translate-y-1/2 flex items-center gap-3 z-20">
                {carouselSlides.map((_: any, index: number) => (
                  <button
                    key={index}
                    onClick={() => setCurrentSlide(index)}
                    className={`w-3 h-3 rounded-full transition-all ${index === currentSlide ? 'bg-slate-800 scale-125' : 'bg-slate-400/50 hover:bg-slate-600/70'}`}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {/* PROGRAMS SECTION */}
        <section id="programs" className="py-24 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-black mb-4">{t.programsTitle}</h2>
              <p className="text-lg lg:text-xl text-slate-600 max-w-2xl mx-auto">{t.programsDesc}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {activeCourses.length > 0 ? activeCourses.map((rawCourse) => {
                const course = getLocalizedCourse(rawCourse);
                const md = course.marketing_details || {};
                const theme = getLevelTheme(course.level, course.exam_prep_type);
                return (
                  <div 
                    key={course.id} 
                    onClick={() => setSelectedCourse(course)}
                    className={`relative rounded-2xl shadow-sm border border-slate-200 ${theme.hoverBorder} hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col group cursor-pointer bg-white`}
                  >
                    {/* Top Header Banner with Level & Starting Date */}
                    <div className={`${theme.headerBg} p-5 border-b flex items-center justify-between gap-2 transition-colors`}>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${theme.badgeBg}`}>
                          {language === 'fr' ? theme.levelLabel : theme.levelLabel}
                        </span>
                        {course.exam_prep_type && course.level && course.level !== 'none' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-white/80 text-slate-800 shadow-xs">
                            {course.level}
                          </span>
                        )}
                      </div>
                      {md.nextStartingDate && (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white/90 px-2.5 py-1 rounded-full border border-slate-200/80 shadow-xs">
                          <Calendar className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                          <span>{language === 'fr' ? 'Début :' : 'Starts:'} {md.nextStartingDate}</span>
                        </div>
                      )}
                    </div>

                    {/* Main Content */}
                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className={`text-xl font-bold mb-2 text-slate-900 ${theme.titleHover} transition-colors`}>
                        {course.title}
                      </h3>
                      {course.description && (
                        <p className="font-normal text-sm text-slate-600 mb-5 line-clamp-2 leading-relaxed">
                          {course.description}
                        </p>
                      )}

                      {/* Course Details Highlights from Admin */}
                      <div className="mt-auto space-y-2.5 pt-4 border-t border-slate-100 text-xs sm:text-sm text-slate-700">
                        {(md.duration || md.hours) && (
                          <div className="flex items-center gap-2 font-medium">
                            <Clock className={`h-4 w-4 ${theme.ctaIcon} shrink-0`} />
                            <span>
                              {[md.duration, md.hours].filter(Boolean).join(' • ')}
                            </span>
                          </div>
                        )}
                        {(md.classesPerWeek || md.scheduleInfo) && (
                          <div className="flex items-center gap-2 font-medium">
                            <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
                            <span className="line-clamp-1">
                              {md.scheduleInfo || md.classesPerWeek}
                            </span>
                          </div>
                        )}
                        {md.capacity && (
                          <div className="flex items-center gap-2 text-slate-600">
                            <Users2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>{md.capacity}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer CTA */}
                    <div className={`px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-700 ${theme.ctaHover} transition-colors`}>
                      <span>{language === 'fr' ? 'Voir tous les détails & programme' : 'View Details & Curriculum'}</span>
                      <ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 ${theme.ctaIcon}`} />
                    </div>
                  </div>
                );
              }) : (
                <div className="col-span-full p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p>{language === 'fr' ? 'Chargement des cours...' : 'Courses are being loaded...'}</p>
                </div>
              )}
            </div>
          </div>
        </section>


        {/* METHOD SECTION */}
        <section id="method" className="py-24 bg-yellow-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl lg:text-4xl font-bold text-black mb-6">{cmsContent?.learningMethod?.title || t.methodTitle}</h2>
              <p className="text-lg lg:text-xl text-slate-600 leading-relaxed mb-4">
                {cmsContent?.learningMethod?.intro1 || t.methodIntro1}
              </p>
              <p className="text-lg lg:text-xl text-slate-600 leading-relaxed">
                {cmsContent?.learningMethod?.intro2 || t.methodIntro2}
              </p>
            </div>
            
            <div className="bg-white rounded-3xl p-8 lg:p-12 border border-yellow-200 shadow-sm text-left">
              <h3 className="text-2xl font-bold text-black mb-8 text-center">
                {cmsContent?.learningMethod?.strengthsTitle || t.methodStrengthsTitle}
              </h3>
              <ul className="space-y-6 mb-10">
                <li className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="h-10 w-10 flex-shrink-0 rounded-full bg-blue-50 flex items-center justify-center mt-1">
                    <span className="text-blue-600 font-bold">1</span>
                  </div>
                  <div>
                    <span className="font-bold text-lg text-black block mb-1">
                      {cmsContent?.learningMethod?.strengths?.[0]?.title || t.methodStrength1Title}
                    </span>
                    <span className="text-slate-600 lg:text-lg">
                      {cmsContent?.learningMethod?.strengths?.[0]?.desc || t.methodStrength1Desc}
                    </span>
                  </div>
                </li>
                <li className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="h-10 w-10 flex-shrink-0 rounded-full bg-green-50 flex items-center justify-center mt-1">
                    <span className="text-green-600 font-bold">2</span>
                  </div>
                  <div>
                    <span className="font-bold text-lg text-black block mb-1">
                      {cmsContent?.learningMethod?.strengths?.[1]?.title || t.methodStrength2Title}
                    </span>
                    <span className="text-slate-600 lg:text-lg">
                      {cmsContent?.learningMethod?.strengths?.[1]?.desc || t.methodStrength2Desc}
                    </span>
                  </div>
                </li>
                <li className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="h-10 w-10 flex-shrink-0 rounded-full bg-yellow-50 flex items-center justify-center mt-1">
                    <span className="text-yellow-600 font-bold">3</span>
                  </div>
                  <div>
                    <span className="font-bold text-lg text-black block mb-1">
                      {cmsContent?.learningMethod?.strengths?.[2]?.title || t.methodStrength3Title}
                    </span>
                    <span className="text-slate-600 lg:text-lg">
                      {cmsContent?.learningMethod?.strengths?.[2]?.desc || t.methodStrength3Desc}
                    </span>
                  </div>
                </li>
                <li className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="h-10 w-10 flex-shrink-0 rounded-full bg-red-50 flex items-center justify-center mt-1">
                    <span className="text-red-600 font-bold">4</span>
                  </div>
                  <div>
                    <span className="font-bold text-lg text-black block mb-1">
                      {cmsContent?.learningMethod?.strengths?.[3]?.title || t.methodStrength4Title}
                    </span>
                    <span className="text-slate-600 lg:text-lg">
                      {cmsContent?.learningMethod?.strengths?.[3]?.desc || t.methodStrength4Desc}
                    </span>
                  </div>
                </li>
              </ul>
              
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <p className="text-sm lg:text-base text-slate-500 italic text-center">
                  {cmsContent?.learningMethod?.note || t.methodNote}
                </p>
              </div>
            </div>
          </div>
        </section>


        {/* ABOUT SECTION */}
        <section id="about" className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-center gap-12 lg:gap-20">
              <div className="w-full md:w-1/2 relative">
                <div className="absolute inset-0 bg-yellow-50 rounded-3xl transform -rotate-3 scale-105 -z-10"></div>
                <div className="relative h-[400px] w-full rounded-3xl overflow-hidden flex items-center justify-center">
                  <Image src="/Logo.png" alt="Learn German With Frau Asma Logo" fill className="object-contain p-8" referrerPolicy="no-referrer" />
                </div>
              </div>
              <div className="w-full md:w-1/2 flex flex-col items-start">
                <h2 className="text-3xl lg:text-4xl font-bold text-black mb-6">{cmsContent?.about?.title || t.aboutTitle}</h2>
                <p className="text-lg lg:text-xl text-slate-600 leading-relaxed mb-8">
                  {cmsContent?.about?.text || t.aboutDesc}
                </p>
                <div className="flex items-center gap-4 mb-8">
                  <div className="flex -space-x-4">
                    <div className="w-12 h-12 rounded-full bg-slate-200 border-2 border-white overflow-hidden relative">
                      <Image src="https://picsum.photos/seed/s1/100/100" alt="Student" fill className="object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="w-12 h-12 rounded-full bg-slate-200 border-2 border-white overflow-hidden relative">
                      <Image src="https://picsum.photos/seed/s2/100/100" alt="Student" fill className="object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="w-12 h-12 rounded-full bg-slate-200 border-2 border-white overflow-hidden relative">
                      <Image src="https://picsum.photos/seed/s3/100/100" alt="Student" fill className="object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="w-12 h-12 rounded-full bg-blue-100 border-2 border-white flex items-center justify-center text-xs font-bold text-blue-700 relative z-10">
                      100+
                    </div>
                  </div>
                  <p className="text-sm lg:text-base font-medium text-slate-700">{t.successfulStudents}</p>
                </div>
                
                <a href="https://wa.me/213775608204" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-lg bg-[#25D366] px-6 py-3 lg:px-8 lg:py-4 text-base lg:text-lg font-bold text-white shadow-md hover:bg-[#128C7E] transition-colors group w-full sm:w-auto">
                  <svg className="w-6 h-6 mr-3 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                  </svg>
                  {t.contactWhatsApp}
                </a>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}

      <footer id="contact" className="bg-yellow-50 text-slate-800 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 border-b border-yellow-200 pb-12 mb-8">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <Image src="/Logo.png" alt="Learn German With Frau Asma Logo" width={48} height={48} className="object-contain rounded-full shadow-sm" referrerPolicy="no-referrer" />
                <div className="flex flex-col">
                  <span className="font-bold text-[11px] sm:text-base lg:text-2xl leading-tight tracking-tight text-black uppercase drop-shadow-sm whitespace-nowrap">
                LEARN GERMAN
              </span>
              <span className="text-[9px] sm:text-xs lg:text-sm text-slate-600 font-medium tracking-wide whitespace-nowrap">
                With Frau Asma
              </span>
                </div>
              </div>
              <p className="text-slate-600 text-sm lg:text-lg max-w-sm">
                {t.footerDesc}
              </p>
              <div className="flex flex-col gap-3 mt-4">
                <div className="flex items-center gap-3 text-slate-600 lg:text-xl">
                  <Phone className="h-5 w-5 text-slate-400" />
                  <a href="tel:+213775608204" className="hover:text-black transition-colors">+213 7 75 60 82 04</a>
                </div>
                <div className="flex items-center gap-3 text-slate-600 lg:text-xl">
                  <MessageCircle className="h-5 w-5 text-green-500" />
                  <a href="https://wa.me/213775608204" target="_blank" rel="noopener noreferrer" className="hover:text-black transition-colors">WhatsApp: +213 7 75 60 82 04</a>
                </div>
                <div className="flex items-center gap-3 text-slate-600 lg:text-xl">
                  <Mail className="h-5 w-5 text-slate-400" />
                  <a href="mailto:learngermanonline25@gmail.com" className="hover:text-black transition-colors">learngermanonline25@gmail.com</a>
                </div>
                <div className="flex items-center gap-3 text-slate-600 lg:text-xl">
                  <Instagram className="h-5 w-5 text-[#E1306C]" />
                  <a href="https://www.instagram.com/frauchaabane/" target="_blank" rel="noopener noreferrer" className="hover:text-black transition-colors">Instagram: @frauchaabane</a>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col md:items-end justify-start pt-2">
              <h4 className="text-lg lg:text-2xl font-semibold mb-6 text-black">{t.quickLinks}</h4>
              <nav className="flex flex-col gap-3 md:items-end text-slate-600 lg:text-xl">
                <a href="#" className="hover:text-[#DD0000] transition-colors">{t.studentLogin}</a>
                <a href="#" className="hover:text-[#DD0000] transition-colors">{t.teacherPortal}</a>
                <a href="#" className="hover:text-[#DD0000] transition-colors">{t.schoolPartnerships}</a>
                <a href="#" className="hover:text-[#DD0000] transition-colors">{t.examPrep}</a>
              </nav>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs lg:text-base text-slate-500">
            <div className="flex flex-col gap-1 text-center md:text-left">
              <p>© {new Date().getFullYear()} Learn German With Frau Asma. {t.rights}</p>
              <p>{t.lastUpdate}</p>
            </div>
            <div className="flex gap-4">
              <a href="#" className="hover:text-slate-700 transition-colors">{t.privacyPolicy}</a>
              <a href="#" className="hover:text-slate-700 transition-colors">{t.termsOfService}</a>
            </div>
          </div>
        </div>
      </footer>

      {/* COURSE DETAILS MODAL */}
      {selectedCourse && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedCourse(null)}></div>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10 flex flex-col">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-4 sm:p-6 flex justify-between items-center z-20">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800 pr-8">
                {selectedCourse?.title}
              </h3>
              <button 
                onClick={() => setSelectedCourse(null)}
                className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors shrink-0"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="p-4 sm:p-6 space-y-6">
              {selectedCourse?.marketing_details?.nextStartingDate && (
                <div className="text-center bg-blue-50 border border-blue-100 rounded-xl p-5 mb-2">
                  <p className="text-sm text-blue-600 font-bold mb-1 uppercase tracking-wider">
                    {language === 'fr' ? 'Prochaine session' : 'Next Starting Date'}
                  </p>
                  <p className="text-2xl sm:text-3xl font-black text-blue-900">
                    {selectedCourse.marketing_details.nextStartingDate}
                  </p>
                </div>
              )}
              <p className="text-slate-700 text-base sm:text-lg leading-relaxed whitespace-pre-line">
                {selectedCourse?.description}
              </p>
              
              <div className="bg-slate-50 rounded-xl p-5 space-y-4">
                {selectedCourse?.marketing_details?.hours && (
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                    <span className="text-slate-700 font-medium">{selectedCourse.marketing_details.hours}</span>
                  </div>
                )}
                {selectedCourse?.marketing_details?.duration && (
                  <div className="flex items-start gap-3">
                    <Calendar className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                    <span className="text-slate-700 font-medium">{selectedCourse.marketing_details.duration}</span>
                  </div>
                )}
                {selectedCourse?.marketing_details?.capacity && (
                  <div className="flex items-start gap-3">
                    <Users2 className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                    <span className="text-slate-700 font-medium">{selectedCourse.marketing_details.capacity}</span>
                  </div>
                )}
                {selectedCourse?.marketing_details?.material && (
                  <div className="flex items-start gap-3">
                    <BookMarked className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                    <span className="text-slate-700 font-medium">{selectedCourse.marketing_details.material}</span>
                  </div>
                )}
              </div>
              
              {(selectedCourse?.marketing_details?.classesPerWeek || selectedCourse?.marketing_details?.classDuration || selectedCourse?.marketing_details?.scheduleInfo) && (
                <div className="bg-indigo-50/50 rounded-xl p-5 space-y-4 border border-indigo-100">
                  <h4 className="font-semibold text-indigo-900 mb-2">
                    {language === 'fr' ? 'Horaires & Planning des cours' : 'Class Schedule'}
                  </h4>
                  {selectedCourse?.marketing_details?.classesPerWeek && (
                    <div className="flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                      <span className="text-slate-700"><strong>{language === 'fr' ? 'Séances par semaine :' : 'Classes per week:'}</strong> {selectedCourse.marketing_details.classesPerWeek}</span>
                    </div>
                  )}
                  {selectedCourse?.marketing_details?.classDuration && (
                    <div className="flex items-start gap-3">
                      <Clock className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                      <span className="text-slate-700"><strong>{language === 'fr' ? 'Durée de la séance :' : 'Class duration:'}</strong> {selectedCourse.marketing_details.classDuration}</span>
                    </div>
                  )}
                  {selectedCourse?.marketing_details?.scheduleInfo && (
                    <div className="flex items-start gap-3">
                      <Info className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                      <span className="text-slate-700"><strong>{language === 'fr' ? 'Horaires :' : 'Schedule:'}</strong> {selectedCourse.marketing_details.scheduleInfo}</span>
                    </div>
                  )}
                </div>
              )}
              
              {selectedCourse?.marketing_details?.remarks && (
                <div className="flex items-start gap-3 bg-yellow-50/50 p-4 rounded-lg border border-yellow-100">
                  <Info className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-700">{selectedCourse.marketing_details.remarks}</p>
                </div>
              )}
              {selectedCourse?.marketing_details?.goodToKnow && (
                <div className="flex items-start gap-3 bg-green-50/50 p-4 rounded-lg border border-green-100">
                  <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-700 font-medium">{selectedCourse.marketing_details.goodToKnow}</p>
                </div>
              )}
            </div>
            
            <div className="sticky bottom-0 bg-white border-t border-slate-100 p-4 sm:p-6 mt-auto">
              <button 
                onClick={() => {
                  setSelectedCourse(null);
                  router.push('/register');
                }}
                className="w-full inline-flex items-center justify-center rounded-xl bg-red-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-red-500 transition-colors"
              >
                {t.signup}
                <ArrowRight className="ml-2 h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
      <B2BModal isOpen={isB2BModalOpen} onClose={() => setIsB2BModalOpen(false)} t={t as any} />
    </div>
  );
}
