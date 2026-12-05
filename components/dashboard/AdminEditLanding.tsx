import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2, Save, CheckCircle2, AlertCircle, Plus, Trash2, ArrowUp, ArrowDown, Image as ImageIcon, ExternalLink, Sparkles } from 'lucide-react';
import { Language, translations } from '@/lib/translations';

interface AdminEditLandingProps {
  lang: Language;
}

export default function AdminEditLanding({ lang }: AdminEditLandingProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [contentLang, setContentLang] = useState<Language>(lang);
  const [content, setContent] = useState<any>(null);
  const [activeEditTab, setActiveEditTab] = useState<'carousel' | 'about' | 'method' | 'register' | 'signin' | 'emails'>('carousel');

  const fetchContent = async (l: Language) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const { data, error } = await supabase
        .from('landing_page_content')
        .select('content')
        .eq('language', l)
        .maybeSingle();
      
      let loadedContent = data?.content || {};
      
      // Seed default carousel slides if not present
      if (!loadedContent.carousel || !Array.isArray(loadedContent.carousel) || loadedContent.carousel.length === 0) {
        if (l === 'fr') {
          loadedContent.carousel = [
            {
              title: "Maîtrisez l'allemand avec Frau Asma",
              subtitle: "Cours interactifs en ligne via Zoom et en présentiel pour adultes et adolescents. Du niveau A1 au B2.",
              image: "https://picsum.photos/seed/german1/1920/1080",
              ctaText: "Explorer les cours",
              ctaLink: "#programs"
            },
            {
              title: "Préparation officielle aux certifications",
              subtitle: "Réussissez vos examens Goethe, ÖSD, TELC et ECL avec des supports authentiques et un entraînement ciblé.",
              image: "https://picsum.photos/seed/german2/1920/1080",
              ctaText: "S'inscrire maintenant",
              ctaLink: "/register"
            }
          ];
        } else {
          loadedContent.carousel = [
            {
              title: "Master German with Frau Asma",
              subtitle: "Interactive online via Zoom and in-person classes for adults and teenagers. Learn German from A1 to B2.",
              image: "https://picsum.photos/seed/german1/1920/1080",
              ctaText: "Explore Courses",
              ctaLink: "#programs"
            },
            {
              title: "Official Certification Prep",
              subtitle: "Prepare for Goethe, ÖSD, TELC, and ECL examinations with authentic mock exams and personalized mentoring.",
              image: "https://picsum.photos/seed/german2/1920/1080",
              ctaText: "Register Now",
              ctaLink: "/register"
            }
          ];
        }
      }

      if (!loadedContent.b2bSlide) {
        loadedContent.b2bSlide = {
          enabled: true,
          title: l === 'fr' ? 'Partenariats Écoles & Institutions' : 'School & Institutional Partnerships',
          subtitle: l === 'fr' ? 'Programmes sur mesure et préparation aux examens pour établissements scolaires et centres de formation.' : 'Tailored German courses and exam preparation for schools, academies, and institutions.',
          image: ''
        };
      }

      const defaultLanding = translations[l]?.landing || translations.en.landing;

      if (!loadedContent.about) {
        loadedContent.about = {
          title: defaultLanding.aboutTitle || (l === 'fr' ? 'À propos de Frau Asma' : 'About Frau Asma'),
          text: defaultLanding.aboutDesc || ''
        };
      } else {
        if (!loadedContent.about.title) loadedContent.about.title = defaultLanding.aboutTitle || '';
        if (!loadedContent.about.text) loadedContent.about.text = defaultLanding.aboutDesc || '';
      }

      if (!loadedContent.learningMethod) {
        loadedContent.learningMethod = {
          title: defaultLanding.methodTitle || (l === 'fr' ? 'Notre Méthode d\'Apprentissage' : 'Our Learning Method'),
          intro1: defaultLanding.methodIntro1 || '',
          intro2: defaultLanding.methodIntro2 || '',
          strengthsTitle: defaultLanding.methodStrengthsTitle || (l === 'fr' ? 'Les points forts de notre méthode :' : 'Key strengths of our method:'),
          strengths: [
            {
              title: defaultLanding.methodStrength1Title || '',
              desc: defaultLanding.methodStrength1Desc || ''
            },
            {
              title: defaultLanding.methodStrength2Title || '',
              desc: defaultLanding.methodStrength2Desc || ''
            },
            {
              title: defaultLanding.methodStrength3Title || '',
              desc: defaultLanding.methodStrength3Desc || ''
            },
            {
              title: defaultLanding.methodStrength4Title || '',
              desc: defaultLanding.methodStrength4Desc || ''
            }
          ],
          note: defaultLanding.methodNote || ''
        };
      } else {
        if (!loadedContent.learningMethod.title) loadedContent.learningMethod.title = defaultLanding.methodTitle || '';
        if (!loadedContent.learningMethod.intro1) loadedContent.learningMethod.intro1 = defaultLanding.methodIntro1 || '';
        if (!loadedContent.learningMethod.intro2) loadedContent.learningMethod.intro2 = defaultLanding.methodIntro2 || '';
        if (!loadedContent.learningMethod.strengthsTitle) loadedContent.learningMethod.strengthsTitle = defaultLanding.methodStrengthsTitle || '';
        if (!loadedContent.learningMethod.note) loadedContent.learningMethod.note = defaultLanding.methodNote || '';
        if (!loadedContent.learningMethod.strengths || !Array.isArray(loadedContent.learningMethod.strengths) || loadedContent.learningMethod.strengths.length === 0) {
          loadedContent.learningMethod.strengths = [
            { title: defaultLanding.methodStrength1Title || '', desc: defaultLanding.methodStrength1Desc || '' },
            { title: defaultLanding.methodStrength2Title || '', desc: defaultLanding.methodStrength2Desc || '' },
            { title: defaultLanding.methodStrength3Title || '', desc: defaultLanding.methodStrength3Desc || '' },
            { title: defaultLanding.methodStrength4Title || '', desc: defaultLanding.methodStrength4Desc || '' }
          ];
        }
      }
              
      if (!loadedContent.signin) {
        loadedContent.signin = {
          title: 'Willkommen in unserer Gemeinschaft!',
          desc: 'Join students from around the world learning German together. Master the language with expert guidance, interactive tools, and a supportive environment.'
        };
      }

      if (!loadedContent.register) {
        loadedContent.register = {
          step1: { title: 'Welcome to our German language program!', desc: 'To help us design the best possible learning experience for you, please complete the form below. Your details will allow us to understand your academic goals and place you in the ideal learning environment.' },
          step2: { title: 'Personal Information', desc: 'Please provide your contact information so we can accurately establish your student profile and stay in touch regarding your courses.' },
          step3: { title: 'Language Proficiency & Goals', desc: 'Tell us about your current German language objectives by selecting the option that best fits your needs.' },
          step4: { title: 'Learning Preferences', desc: 'We want you to learn in the environment that suits you best. Please indicate how and where you prefer to study.' }
        };
      }
      if (!loadedContent.emails) {
        loadedContent.emails = {};
      }
      if (!loadedContent.emails.invitation) {
        if (l === 'fr') {
          loadedContent.emails.invitation = {
            subject: 'Bienvenue chez Deutsch mit Frau Asma - Configurez votre mot de passe',
            body: 'Bonjour {firstName},\n\nVotre inscription a été approuvée. Veuillez cliquer sur le lien ci-dessous pour configurer votre mot de passe et accéder à votre tableau de bord.\n\nMerci,\nFrau Asma'
          };
        } else {
          loadedContent.emails.invitation = {
            subject: 'Welcome to Deutsch mit Frau Asma - Set up your password',
            body: 'Hello {firstName},\n\nYour registration has been approved. Please click the link below to set up your password and access your dashboard.\n\nThank you,\nFrau Asma'
          };
        }
      }
      if (!loadedContent.emails.studentWelcome) {
        if (l === 'fr') {
          loadedContent.emails.studentWelcome = {
            subject: 'Inscription reçue - Deutsch mit Frau Asma',
            body: '<h2>Bienvenue chez Deutsch mit Frau Asma !</h2>\n<p>Bonjour {firstName},</p>\n<p>Merci pour votre inscription ! Nous avons bien reçu votre candidature. Frau Asma est en train de l\'examiner.</p>\n<p>Vous recevrez un autre e-mail avec le lien de configuration de votre mot de passe dès que votre compte sera approuvé.</p>\n<br/>\n<p>Cordialement,</p>\n<p>L\'équipe Deutsch mit Frau Asma</p>'
          };
        } else {
          loadedContent.emails.studentWelcome = {
            subject: 'Registration Received - Deutsch mit Frau Asma',
            body: '<h2>Welcome to Deutsch mit Frau Asma!</h2>\n<p>Dear {firstName},</p>\n<p>Thank you for registering! We have successfully received your application. Frau Asma is currently reviewing it.</p>\n<p>You will receive another email with your password setup link as soon as your account is approved.</p>\n<br/>\n<p>Best regards,</p>\n<p>The Deutsch mit Frau Asma Team</p>'
          };
        }
      }
      if (!loadedContent.emails.adminNotificationStudent) {
        loadedContent.emails.adminNotificationStudent = {
          subject: 'New Student Registration: {firstName} {lastName}',
          body: '<h2>New Student Application!</h2>\n<p>You have a new student waiting for approval.</p>\n<ul>\n  <li><strong>Name:</strong> {firstName} {lastName}</li>\n  <li><strong>Email:</strong> {email}</li>\n  <li><strong>Phone:</strong> {phone}</li>\n  <li><strong>Course of Interest:</strong> {course}</li>\n  <li><strong>Current Level:</strong> {level}</li>\n  <li><strong>Goal:</strong> {goal}</li>\n</ul>\n<p>Log in to your Admin Dashboard to approve or reject this registration.</p>'
        };
      }
      if (!loadedContent.emails.b2bWelcome) {
        if (l === 'fr') {
          loadedContent.emails.b2bWelcome = {
            subject: 'Demande de partenariat reçue - Deutsch mit Frau Asma',
            body: '<h2>Bienvenue chez Deutsch mit Frau Asma !</h2>\n<p>Bonjour {firstName},</p>\n<p>Merci de nous avoir contactés ! Nous avons bien reçu votre demande de partenariat scolaire. Notre équipe administrative l\'examine actuellement.</p>\n<p>Nous vous contacterons sous peu pour discuter des détails.</p>\n<br/>\n<p>Cordialement,</p>\n<p>L\'équipe Deutsch mit Frau Asma</p>'
          };
        } else {
          loadedContent.emails.b2bWelcome = {
            subject: 'Partnership Request Received - Deutsch mit Frau Asma',
            body: '<h2>Welcome to Deutsch mit Frau Asma!</h2>\n<p>Dear {firstName},</p>\n<p>Thank you for reaching out! We have successfully received your school partnership request. Our administrative team is currently reviewing it.</p>\n<p>We will be in touch shortly to discuss the details.</p>\n<br/>\n<p>Best regards,</p>\n<p>The Deutsch mit Frau Asma Team</p>'
          };
        }
      }
      if (!loadedContent.emails.adminNotificationB2b) {
        loadedContent.emails.adminNotificationB2b = {
          subject: 'New B2B Partnership Request: {firstName} at {institution}',
          body: '<h2>New B2B Partnership Request!</h2>\n<p>You have a new school/institution waiting for approval.</p>\n<ul>\n  <li><strong>Contact Name:</strong> {firstName}</li>\n  <li><strong>Institution:</strong> {institution}</li>\n  <li><strong>Email:</strong> {email}</li>\n  <li><strong>Phone:</strong> {phone}</li>\n  <li><strong>Message/Goal:</strong> {goal}</li>\n  <li><strong>Proposed Timing:</strong> {timing}</li>\n</ul>\n<p>Log in to your Admin Dashboard to review this request.</p>'
        };
      }
      if (!loadedContent.courseDetails) {
        const t = translations[l].landing;
        loadedContent.courseDetails = {
          ...(t.courseDetails as any),
          '1on1': {
            title: 'One-on-one classes',
            description: 'Intensive preparation and customized lessons.',
            hours: 'Flexible',
            duration: '4-8 weeks',
            capacity: 'Small groups or 1-on-1',
            material: 'Authentic past papers',
            remarks: 'Strategy and mock exams.',
            goodToKnow: 'High success rate.',
            classesPerWeek: '2-3 classes',
            classDuration: '1.5 hours',
            scheduleInfo: 'Evenings and weekends',
            nextStartingDate: 'TBD'
          }
        };
      }
      setContent(loadedContent);
    } catch (err: any) {
      console.error('Error fetching CMS content:', err);
      setErrorMsg('Could not load content. Using defaults.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchContent(contentLang);
  }, [contentLang]);

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const { error } = await supabase
        .from('landing_page_content')
        .upsert(
          { language: contentLang, content, updated_at: new Date().toISOString() },
          { onConflict: 'language' }
        );
        
      if (error) throw error;
      setSuccessMsg(contentLang === 'fr' ? 'Contenu de la page d\'accueil enregistré avec succès !' : 'Landing page content updated successfully!');
      
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Error saving CMS content:', err);
      setErrorMsg('Failed to save. Make sure you have the correct permissions: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  const updateField = (path: (string|number)[], value: any) => {
    setContent((prev: any) => {
      const newContent = JSON.parse(JSON.stringify(prev));
      let current = newContent;
      for (let i = 0; i < path.length - 1; i++) {
        if (current[path[i]] === undefined) {
          current[path[i]] = typeof path[i+1] === 'number' ? [] : {};
        }
        current = current[path[i]];
      }
      current[path[path.length - 1]] = value;
      return newContent;
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">{lang === 'fr' ? 'Modifier la page d\'accueil' : 'Edit Landing Page'}</h2>
          <p className="text-sm text-slate-500 mt-1">{lang === 'fr' ? 'Mettre à jour le texte affiché sur le site public.' : 'Update the text content shown on the public website.'}</p>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            value={contentLang}
            onChange={(e) => setContentLang(e.target.value as Language)}
          >
            <option value="en">{lang === 'fr' ? 'Contenu en anglais' : 'English Content'}</option>
            <option value="fr">{lang === 'fr' ? 'Contenu en français' : 'French Content'}</option>
          </select>
          
          <button
            onClick={handleSave}
            disabled={saving || !content}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? (lang === 'fr' ? 'Enregistrement...' : 'Saving...') : (lang === 'fr' ? 'Enregistrer les modifications' : 'Save Changes')}
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="mx-6 mt-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
          <p className="text-green-800 font-medium">{successMsg}</p>
        </div>
      )}

      {errorMsg && (
        <div className="mx-6 mt-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
          <p className="text-red-800 font-medium">{errorMsg}</p>
        </div>
      )}

      {!content ? (
        <div className="p-12 text-center text-slate-500">
          No content found for this language. Please run the SQL setup script first.
        </div>
      ) : (
        <>
          <div className="border-b border-slate-200">
            <nav className="-mb-px flex flex-wrap gap-x-6 px-6" aria-label="Tabs">
              {[
                { id: 'carousel', label: lang === 'fr' ? 'Carrousel' : 'Carousel Slides' },
                { id: 'about', label: lang === 'fr' ? 'À propos de Frau Asma' : 'About Frau Asma' },
                { id: 'method', label: lang === 'fr' ? 'Méthode d\'apprentissage' : 'Learning Method' },
                { id: 'register', label: lang === 'fr' ? 'Formulaire d\'inscription' : 'Register Form' },
                { id: 'signin', label: lang === 'fr' ? 'Connexion' : 'Sign in' },
                { id: 'emails', label: lang === 'fr' ? 'Emails' : 'Emails' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveEditTab(tab.id as any)}
                  className={`${activeEditTab === tab.id ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
          
          <div className="p-6">
            
            {activeEditTab === 'carousel' && (
              <section className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">
                      {lang === 'fr' ? 'Diapositives du carrousel d\'accueil' : 'Homepage Carousel Slides'}
                    </h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {lang === 'fr' 
                        ? 'Gérez les titres, sous-titres, boutons et images du carrousel situé sous le menu.' 
                        : 'Manage the titles, descriptions, buttons, and images shown on the hero banner beneath the header.'}
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      const newSlides = [
                        ...(content.carousel || []), 
                        { 
                          title: lang === 'fr' ? 'Nouveau titre' : 'New German Course', 
                          subtitle: lang === 'fr' ? 'Description de la formation' : 'Join our German classes with Frau Asma', 
                          image: 'https://picsum.photos/seed/german' + ((content.carousel?.length || 0) + 1) + '/1920/1080',
                          ctaText: lang === 'fr' ? 'Explorer les cours' : 'Explore Courses',
                          ctaLink: '#programs'
                        }
                      ];
                      updateField(['carousel'], newSlides);
                    }}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition-colors shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{lang === 'fr' ? 'Ajouter une diapositive' : 'Add Slide'}</span>
                  </button>
                </div>
                
                <div className="space-y-6">
                  {(content.carousel || []).map((slide: any, idx: number) => (
                    <div key={idx} className="bg-slate-50/80 border border-slate-200 rounded-2xl p-5 shadow-xs transition-all hover:border-slate-300">
                      {/* Slide Top Bar */}
                      <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold shadow-xs">
                            {idx + 1}
                          </span>
                          <h4 className="font-bold text-slate-800">
                            {slide.title || (lang === 'fr' ? `Diapositive ${idx + 1}` : `Slide ${idx + 1}`)}
                          </h4>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {/* Move Up */}
                          <button
                            title={lang === 'fr' ? 'Monter' : 'Move Up'}
                            disabled={idx === 0}
                            onClick={() => {
                              if (idx === 0) return;
                              const slides = [...content.carousel];
                              const temp = slides[idx - 1];
                              slides[idx - 1] = slides[idx];
                              slides[idx] = temp;
                              updateField(['carousel'], slides);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-white"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          {/* Move Down */}
                          <button
                            title={lang === 'fr' ? 'Descendre' : 'Move Down'}
                            disabled={idx === (content.carousel.length - 1)}
                            onClick={() => {
                              if (idx === content.carousel.length - 1) return;
                              const slides = [...content.carousel];
                              const temp = slides[idx + 1];
                              slides[idx + 1] = slides[idx];
                              slides[idx] = temp;
                              updateField(['carousel'], slides);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-white"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          {/* Remove */}
                          <button 
                            title={lang === 'fr' ? 'Supprimer' : 'Remove'}
                            onClick={() => {
                              const newSlides = content.carousel.filter((_: any, i: number) => i !== idx);
                              updateField(['carousel'], newSlides);
                            }}
                            className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 ml-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Slide Form Fields */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Text fields */}
                        <div className="lg:col-span-7 space-y-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              {lang === 'fr' ? 'Titre de la diapositive' : 'Slide Title'}
                            </label>
                            <input 
                              type="text" 
                              value={slide.title || ''} 
                              onChange={(e) => updateField(['carousel', idx, 'title'], e.target.value)}
                              placeholder={lang === 'fr' ? 'ex. Maîtrisez l\'allemand avec Frau Asma' : 'e.g. Master German with Frau Asma'}
                              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-semibold text-slate-800 outline-none text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              {lang === 'fr' ? 'Sous-titre / Description' : 'Subtitle / Description'}
                            </label>
                            <textarea 
                              rows={3}
                              value={slide.subtitle || ''} 
                              onChange={(e) => updateField(['carousel', idx, 'subtitle'], e.target.value)}
                              placeholder={lang === 'fr' ? 'Description détaillée de l\'offre...' : 'Engaging description for learners...'}
                              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-700 outline-none text-sm leading-relaxed"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                {lang === 'fr' ? 'Texte du bouton CTA' : 'Button Label (CTA)'}
                              </label>
                              <input 
                                type="text" 
                                value={slide.ctaText || ''} 
                                onChange={(e) => updateField(['carousel', idx, 'ctaText'], e.target.value)}
                                placeholder={lang === 'fr' ? 'Explorer les cours' : 'Explore Courses'}
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-800 outline-none text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                {lang === 'fr' ? 'Lien de destination' : 'Destination Link'}
                              </label>
                              <input 
                                type="text" 
                                value={slide.ctaLink || ''} 
                                onChange={(e) => updateField(['carousel', idx, 'ctaLink'], e.target.value)}
                                placeholder="#programs ou /register"
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-800 outline-none text-sm"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Image URL & Thumbnail Preview */}
                        <div className="lg:col-span-5 flex flex-col space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              {lang === 'fr' ? 'Image d\'arrière-plan (URL)' : 'Background Image URL'}
                            </label>
                            <input 
                              type="text" 
                              value={slide.image || ''} 
                              onChange={(e) => updateField(['carousel', idx, 'image'], e.target.value)}
                              placeholder="https://images.unsplash.com/..."
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-xs text-slate-700 outline-none"
                            />
                          </div>

                          {/* Live Thumbnail Preview */}
                          <div className="relative w-full h-36 bg-slate-200 rounded-xl overflow-hidden border border-slate-300 flex items-center justify-center">
                            {slide.image ? (
                              <img 
                                src={slide.image} 
                                alt="Slide preview" 
                                className="w-full h-full object-cover" 
                                onError={(e: any) => { e.target.src = 'https://picsum.photos/seed/german1/1920/1080'; }} 
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-1 text-slate-400">
                                <ImageIcon className="h-6 w-6" />
                                <span className="text-xs">{lang === 'fr' ? 'Aucune image' : 'No image'}</span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent flex items-end p-2.5">
                              <span className="text-white text-xs font-bold truncate drop-shadow-sm">
                                {slide.title || 'Preview'}
                              </span>
                            </div>
                          </div>

                          {/* Quick Image Suggestions & Clear */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-slate-500 font-medium mr-1 flex items-center">
                              <Sparkles className="h-3 w-3 mr-1 text-amber-500" />
                              {lang === 'fr' ? 'Suggestions :' : 'Presets:'}
                            </span>
                            {[
                              { label: 'Berlin', url: 'https://picsum.photos/seed/german1/1920/1080' },
                              { label: 'Books', url: 'https://picsum.photos/seed/german2/1920/1080' },
                              { label: 'Class', url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1920&auto=format&fit=crop' },
                              { label: 'Online', url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1920&auto=format&fit=crop' }
                            ].map((preset, pIdx) => (
                              <button
                                key={pIdx}
                                type="button"
                                onClick={() => updateField(['carousel', idx, 'image'], preset.url)}
                                className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors"
                              >
                                {preset.label}
                              </button>
                            ))}
                            {slide.image && (
                              <button
                                type="button"
                                onClick={() => updateField(['carousel', idx, 'image'], '')}
                                className="text-[11px] px-2 py-0.5 rounded-md bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 transition-colors ml-auto font-medium"
                              >
                                {lang === 'fr' ? 'Effacer l\'image' : 'Remove picture'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* B2B School Partnership Carousel Slide Settings (Slide 3) */}
                <div className="mt-8 pt-6 border-t border-slate-200">
                  <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                          3
                        </div>
                        <div>
                          <h4 className="font-bold text-indigo-950 flex items-center gap-2">
                            <span>{lang === 'fr' ? 'Diapositive 3 : Partenariats Scolaires (B2B)' : 'Slide 3: School Partnerships (B2B)'}</span>
                            <span className="text-[10px] bg-indigo-200/90 text-indigo-900 font-bold px-2 py-0.5 rounded-full">
                              {lang === 'fr' ? 'Carrousel d\'accueil' : 'Homepage Slide'}
                            </span>
                          </h4>
                          <p className="text-xs text-indigo-700 mt-0.5">
                            {lang === 'fr' 
                              ? 'Cette diapositive apparaît en 3ème position sur la page d\'accueil pour inviter les écoles à collaborer.' 
                              : 'This slide appears as the 3rd slide in your homepage carousel inviting schools and institutions to partner.'}
                          </p>
                        </div>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-indigo-200 shadow-xs hover:border-indigo-300 transition-colors">
                        <input 
                          type="checkbox" 
                          checked={content.b2bSlide?.enabled !== false}
                          onChange={(e) => updateField(['b2bSlide', 'enabled'], e.target.checked)}
                          className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                        />
                        <span className="text-xs font-bold text-indigo-950">
                          {content.b2bSlide?.enabled !== false 
                            ? (lang === 'fr' ? 'Activée' : 'Enabled') 
                            : (lang === 'fr' ? 'Désactivée' : 'Disabled')}
                        </span>
                      </label>
                    </div>

                    {content.b2bSlide?.enabled !== false && (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3 border-t border-indigo-200/60">
                        {/* Text fields */}
                        <div className="lg:col-span-7 space-y-4">
                          <div>
                            <label className="block text-xs font-bold text-indigo-900 mb-1">
                              {lang === 'fr' ? 'Titre de la diapositive' : 'Slide Title'}
                            </label>
                            <input 
                              type="text" 
                              value={content.b2bSlide?.title || ''} 
                              onChange={(e) => updateField(['b2bSlide', 'title'], e.target.value)}
                              placeholder="School & Institutional Partnerships"
                              className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm font-medium outline-none text-slate-800"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-indigo-900 mb-1">
                              {lang === 'fr' ? 'Sous-titre / Description' : 'Subtitle / Description'}
                            </label>
                            <textarea 
                              rows={3}
                              value={content.b2bSlide?.subtitle || ''} 
                              onChange={(e) => updateField(['b2bSlide', 'subtitle'], e.target.value)}
                              placeholder="Tailored German courses and exam preparation for schools..."
                              className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm outline-none text-slate-700 leading-relaxed"
                            />
                          </div>
                        </div>

                        {/* Image preview & controls */}
                        <div className="lg:col-span-5 flex flex-col space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1.5">
                              {lang === 'fr' ? 'Image d\'arrière-plan (URL)' : 'Background Image URL'}
                            </label>
                            <input 
                              type="text" 
                              value={content.b2bSlide?.image || ''} 
                              onChange={(e) => updateField(['b2bSlide', 'image'], e.target.value)}
                              placeholder="https://images.unsplash.com/..."
                              className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl focus:ring-2 focus:ring-indigo-500 text-xs text-slate-700 outline-none"
                            />
                          </div>

                          {/* Live Thumbnail Preview */}
                          <div className="relative w-full h-36 bg-slate-200 rounded-xl overflow-hidden border border-indigo-300 flex items-center justify-center">
                            {content.b2bSlide?.image ? (
                              <img 
                                src={content.b2bSlide.image} 
                                alt="Slide 3 preview" 
                                className="w-full h-full object-cover" 
                                onError={(e: any) => { e.target.src = 'https://picsum.photos/seed/german1/1920/1080'; }} 
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-1 text-slate-400">
                                <ImageIcon className="h-6 w-6" />
                                <span className="text-xs font-medium">{lang === 'fr' ? 'Aucune image (fond dégradé)' : 'No image (gradient background)'}</span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent flex items-end p-2.5">
                              <span className="text-white text-xs font-bold truncate drop-shadow-sm">
                                {content.b2bSlide?.title || 'Slide 3 Preview'}
                              </span>
                            </div>
                          </div>

                          {/* Presets and Remove Image */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-slate-500 font-medium mr-1 flex items-center">
                              <Sparkles className="h-3 w-3 mr-1 text-amber-500" />
                              {lang === 'fr' ? 'Suggestions :' : 'Presets:'}
                            </span>
                            {[
                              { label: 'Classroom', url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1920&auto=format&fit=crop' },
                              { label: 'Books', url: 'https://picsum.photos/seed/german2/1920/1080' },
                              { label: 'Academy', url: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=1920&auto=format&fit=crop' }
                            ].map((preset, pIdx) => (
                              <button
                                key={pIdx}
                                type="button"
                                onClick={() => updateField(['b2bSlide', 'image'], preset.url)}
                                className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors"
                              >
                                {preset.label}
                              </button>
                            ))}
                            {content.b2bSlide?.image && (
                              <button
                                type="button"
                                onClick={() => updateField(['b2bSlide', 'image'], '')}
                                className="text-[11px] px-2 py-0.5 rounded-md bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 transition-colors ml-auto font-medium"
                              >
                                {lang === 'fr' ? 'Effacer l\'image' : 'Remove picture'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {activeEditTab === 'about' && (
              <section>
                <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === 'fr' ? 'À propos de Frau Asma' : 'About Frau Asma'}</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Titre de la section' : 'Section Title'}</label>
                    <input 
                      type="text" 
                      value={content.about?.title || ''} 
                      onChange={(e) => updateField(['about', 'title'], e.target.value)}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Texte de présentation' : 'Presentation Text'}</label>
                    <textarea 
                      rows={4}
                      value={content.about?.text || ''} 
                      onChange={(e) => updateField(['about', 'text'], e.target.value)}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              </section>
            )}
            

            {activeEditTab === 'method' && (
              <section>
                <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === 'fr' ? 'Méthode d\'apprentissage' : 'Learning Method'}</h3>
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                    <input 
                      type="text" 
                      value={content.learningMethod?.title || ''} 
                      onChange={(e) => updateField(['learningMethod', 'title'], e.target.value)}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Paragraphe d\'intro 1' : 'Intro Paragraph 1'}</label>
                    <textarea 
                      rows={2}
                      value={content.learningMethod?.intro1 || ''} 
                      onChange={(e) => updateField(['learningMethod', 'intro1'], e.target.value)}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Paragraphe d\'intro 2' : 'Intro Paragraph 2'}</label>
                    <textarea 
                      rows={2}
                      value={content.learningMethod?.intro2 || ''} 
                      onChange={(e) => updateField(['learningMethod', 'intro2'], e.target.value)}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Titre des points forts' : 'Strengths Title'}</label>
                    <input 
                      type="text" 
                      value={content.learningMethod?.strengthsTitle || ''} 
                      onChange={(e) => updateField(['learningMethod', 'strengthsTitle'], e.target.value)}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
                
                <div className="space-y-4 pl-4 border-l-2 border-slate-100">
                  <h4 className="font-semibold text-slate-700 mb-2">{lang === 'fr' ? 'Points forts (4 éléments)' : 'Strengths (4 Items)'}</h4>
                  {[0, 1, 2, 3].map((idx) => (
                    <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <h5 className="font-medium text-slate-600 mb-3 text-sm">{lang === 'fr' ? 'Élément' : 'Item'} {idx + 1}</h5>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">{lang === 'fr' ? 'Titre' : 'Title'}</label>
                          <input 
                            type="text" 
                            value={content.learningMethod?.strengths?.[idx]?.title || ''} 
                            onChange={(e) => updateField(['learningMethod', 'strengths', idx, 'title'], e.target.value)}
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">{lang === 'fr' ? 'Description' : 'Description'}</label>
                          <textarea 
                            rows={2}
                            value={content.learningMethod?.strengths?.[idx]?.desc || ''} 
                            onChange={(e) => updateField(['learningMethod', 'strengths', idx, 'desc'], e.target.value)}
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-5 border-t border-slate-200">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {lang === 'fr' ? 'Remarque / Note pédagogique' : 'Pedagogical Footnote / Note'}
                  </label>
                  <textarea 
                    rows={2}
                    value={content.learningMethod?.note || ''} 
                    onChange={(e) => updateField(['learningMethod', 'note'], e.target.value)}
                    placeholder='(Note: The "Menschen" series covers...)'
                    className="w-full px-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none italic text-slate-700"
                  />
                </div>
              </section>
            )}
            
          
            {activeEditTab === 'register' && (
              <section>
                <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === 'fr' ? 'Étapes du formulaire d\'inscription' : 'Register Form Steps'}</h3>
                <div className="space-y-6">
                  {['step1', 'step2', 'step3', 'step4'].map((step, idx) => (
                    <div key={step} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                      <h4 className="font-semibold text-slate-800 text-lg">
                        {idx === 0 ? (lang === 'fr' ? 'Étape 1 : Bienvenue' : 'Step 1: Welcoming') : 
                         idx === 1 ? (lang === 'fr' ? 'Étape 2 : Informations personnelles' : 'Step 2: Personal Information') : 
                         idx === 2 ? (lang === 'fr' ? 'Étape 3 : Niveau et objectifs' : 'Step 3: Proficiency & Goals') : 
                         (lang === 'fr' ? 'Étape 4 : Préférences d\'apprentissage' : 'Step 4: Learning Preferences')}
                      </h4>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                        <input 
                          type="text" 
                          value={content.register?.[step]?.title || ''} 
                          onChange={(e) => updateField(['register', step, 'title'], e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                        <textarea 
                          value={content.register?.[step]?.desc || ''} 
                          onChange={(e) => updateField(['register', step, 'desc'], e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[80px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            
          
            {activeEditTab === 'signin' && (
              <section>
                <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === 'fr' ? 'Page de connexion' : 'Sign in Page'}</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                    <input 
                      type="text" 
                      value={content.signin?.title || ''} 
                      onChange={(e) => updateField(['signin', 'title'], e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                    <textarea 
                      value={content.signin?.desc || ''} 
                      onChange={(e) => updateField(['signin', 'desc'], e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[100px]"
                    />
                  </div>
                </div>
              </section>
            )}

            {activeEditTab === 'emails' && (
              <section>
                <h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === 'fr' ? 'Emails automatiques' : 'Automated Emails'}</h3>
                <div className="space-y-6">
                  {/* Admin Notification - Student */}
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-4">
                    <h4 className="font-semibold text-blue-900 text-lg">{lang === 'fr' ? 'Notification Admin : Nouvel étudiant (Envoyé à l\'admin lors d\'une inscription)' : 'Admin Notification: New Student (Sent to Admin when a student signs up)'}</h4>
                    <p className="text-xs text-blue-700 mb-2">{lang === 'fr' ? 'Variables disponibles :' : 'Available variables:'} {'{firstName}'}, {'{lastName}'}, {'{email}'}, {'{phone}'}, {'{course}'}, {'{level}'}, {'{goal}'}</p>
                    <div>
                      <label className="block text-sm font-medium text-blue-800 mb-1">{lang === 'fr' ? 'Sujet de l\'email' : 'Email Subject'}</label>
                      <input 
                        type="text" 
                        value={content.emails?.adminNotificationStudent?.subject || ''} 
                        onChange={(e) => updateField(['emails', 'adminNotificationStudent', 'subject'], e.target.value)}
                        className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-800 mb-1">{lang === 'fr' ? 'Corps de l\'email (HTML supporté)' : 'Email Body (HTML supported)'}</label>
                      <textarea 
                        value={content.emails?.adminNotificationStudent?.body || ''} 
                        onChange={(e) => updateField(['emails', 'adminNotificationStudent', 'body'], e.target.value)}
                        className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[150px] font-mono text-sm bg-white"
                      />
                    </div>
                  </div>

                  {/* Admin Notification - B2B */}
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-4">
                    <h4 className="font-semibold text-blue-900 text-lg">{lang === 'fr' ? 'Notification Admin : Nouveau B2B / École (Envoyé à l\'admin lors d\'une inscription)' : 'Admin Notification: New B2B / School (Sent to Admin when a school signs up)'}</h4>
                    <p className="text-xs text-blue-700 mb-2">{lang === 'fr' ? 'Variables disponibles :' : 'Available variables:'} {'{firstName}'}, {'{institution}'}, {'{email}'}, {'{phone}'}, {'{goal}'}, {'{timing}'}</p>
                    <div>
                      <label className="block text-sm font-medium text-blue-800 mb-1">{lang === 'fr' ? 'Sujet de l\'email' : 'Email Subject'}</label>
                      <input 
                        type="text" 
                        value={content.emails?.adminNotificationB2b?.subject || ''} 
                        onChange={(e) => updateField(['emails', 'adminNotificationB2b', 'subject'], e.target.value)}
                        className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-800 mb-1">{lang === 'fr' ? 'Corps de l\'email (HTML supporté)' : 'Email Body (HTML supported)'}</label>
                      <textarea 
                        value={content.emails?.adminNotificationB2b?.body || ''} 
                        onChange={(e) => updateField(['emails', 'adminNotificationB2b', 'body'], e.target.value)}
                        className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[150px] font-mono text-sm bg-white"
                      />
                    </div>
                  </div>

                  {/* Account Approval / Password Setup */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                    <h4 className="font-semibold text-slate-800 text-lg">{lang === 'fr' ? 'Étudiant : Approbation du compte / Configuration du mot de passe (Envoyé lorsque l\'Admin approuve une inscription)' : 'Student: Account Approval / Password Setup (Sent when Admin approves a registration)'}</h4>
                    <p className="text-xs text-slate-500 mb-2">{lang === 'fr' ? 'Variables disponibles :' : 'Available variables:'} {'{firstName}'}, {'{lastName}'}, {'{role}'}</p>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Sujet de l\'email' : 'Email Subject'}</label>
                      <input 
                        type="text" 
                        value={content.emails?.invitation?.subject || ''} 
                        onChange={(e) => updateField(['emails', 'invitation', 'subject'], e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Corps de l\'email (HTML supporté)' : 'Email Body (HTML supported)'}</label>
                      <textarea 
                        value={content.emails?.invitation?.body || ''} 
                        onChange={(e) => updateField(['emails', 'invitation', 'body'], e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[120px] font-mono text-sm"
                      />
                    </div>
                  </div>

                  {/* Student Welcome */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                    <h4 className="font-semibold text-slate-800 text-lg">{lang === 'fr' ? 'Étudiant : Confirmation d\'inscription (Envoyé immédiatement lorsqu\'un étudiant s\'inscrit)' : 'Student: Registration Confirmation (Sent immediately when a student signs up)'}</h4>
                    <p className="text-xs text-slate-500 mb-2">{lang === 'fr' ? 'Variables disponibles :' : 'Available variables:'} {'{firstName}'}, {'{lastName}'}</p>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Sujet de l\'email' : 'Email Subject'}</label>
                      <input 
                        type="text" 
                        value={content.emails?.studentWelcome?.subject || ''} 
                        onChange={(e) => updateField(['emails', 'studentWelcome', 'subject'], e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Corps de l\'email (HTML supporté)' : 'Email Body (HTML supported)'}</label>
                      <textarea 
                        value={content.emails?.studentWelcome?.body || ''} 
                        onChange={(e) => updateField(['emails', 'studentWelcome', 'body'], e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[150px] font-mono text-sm"
                      />
                    </div>
                  </div>

                  {/* B2B Welcome */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                    <h4 className="font-semibold text-slate-800 text-lg">{lang === 'fr' ? 'B2B : Confirmation de partenariat scolaire (Envoyé immédiatement lorsqu\'une école s\'inscrit)' : 'B2B: School Partnership Confirmation (Sent immediately when a school registers)'}</h4>
                    <p className="text-xs text-slate-500 mb-2">{lang === 'fr' ? 'Variables disponibles :' : 'Available variables:'} {'{firstName}'}, {'{lastName}'}</p>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Sujet de l\'email' : 'Email Subject'}</label>
                      <input 
                        type="text" 
                        value={content.emails?.b2bWelcome?.subject || ''} 
                        onChange={(e) => updateField(['emails', 'b2bWelcome', 'subject'], e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'fr' ? 'Corps de l\'email (HTML supporté)' : 'Email Body (HTML supported)'}</label>
                      <textarea 
                        value={content.emails?.b2bWelcome?.body || ''} 
                        onChange={(e) => updateField(['emails', 'b2bWelcome', 'body'], e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[150px] font-mono text-sm"
                      />
                    </div>
                  </div>

                </div>
              </section>
            )}


            
          </div>
        </>
      )}
    </div>
  );
}
