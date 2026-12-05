'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitRegistration } from '@/app/actions/register';
import Image from 'next/image';
import { 
  CheckCircle2, Loader2, AlertCircle, ArrowLeft, 
  User, BookOpen, Clock, Handshake, ChevronRight, Check 
} from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useEffect } from 'react';
import { useLanguage } from '@/lib/language-context';

// STEPS will be defined dynamically inside the component

export default function RegisterPage() {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const rT = (t as any).register;

  const [currentStep, setCurrentStep] = useState(1);
  const [cmsContent, setCmsContent] = useState<any>(null);

  useEffect(() => {
    const storedLang = localStorage.getItem('app-language') || 'en';
    async function fetchCms() {
      try {
        const { data } = await supabase
          .from('landing_page_content')
          .select('content')
          .eq('language', storedLang)
          .single();
        if (data?.content) {
          setCmsContent(data.content);
        }
      } catch (err) {}
    }
    fetchCms();
  }, []);

  const STEPS = [
    { id: 1, title: rT?.step1?.title || 'Welcoming', icon: Handshake },
    { id: 2, title: rT?.step2?.title || 'Personal Information', icon: User },
    { id: 3, title: rT?.step3?.title || 'Proficiency & Goals', icon: BookOpen },
    { id: 4, title: rT?.step4?.title || 'Learning Preferences', icon: Clock }
  ];
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    education_level: '',
    email: '',
    phone_number: '',
    whatsapp_number: '',
    current_level: '',
    primary_goal: '',
    specific_exam: '',
    preferred_class_times: [] as string[],
    preferred_class_size: [] as string[],
    preferred_class_format: [] as string[],
    acknowledgment: false
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleToggleArray = (field: keyof typeof formData, value: string) => {
    setFormData(prev => {
      const arr = prev[field] as string[];
      if (arr.includes(value)) {
        return { ...prev, [field]: arr.filter(v => v !== value) };
      } else {
        return { ...prev, [field]: [...arr, value] };
      }
    });
  };

  const validatePhone = (phone: string) => {
    if (!phone) return false;
    const cleanPhone = phone.replace(/\s+/g, '');
    const isAlgerian = /^(\+213|00213|0)(5|6|7)[0-9]{8}$/.test(cleanPhone);
    const isInternational = /^\+[1-9]\d{6,14}$/.test(cleanPhone);
    return isAlgerian || isInternational;
  };

  const handleNext = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    
    if (currentStep === 2) {
      if (!validatePhone(formData.phone_number)) {
        setErrorMsg(rT?.errors?.invalidPhone || 'Please enter a valid Algerian or international phone number.');
        return;
      }
      if (!formData.whatsapp_number || !validatePhone(formData.whatsapp_number)) {
        setErrorMsg(rT?.errors?.invalidWhatsApp || 'Please enter a valid WhatsApp number');
        return;
      }
      if (!(formData as any).country) {
        setErrorMsg('Please enter your country of residence.');
        return;
      }
    }
    
    setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
  };

  const handleBack = () => {
    setErrorMsg('');
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    setErrorMsg('');

    try {
      // Prepare payload to match Supabase columns
      const payload: any = { ...formData };
      delete payload.acknowledgment;
      
      // Handle empty date string to avoid PostgreSQL errors
      if (!payload.date_of_birth) {
        payload.date_of_birth = null;
      }

      // Combine primary goal with specific exam if applicable
      if (payload.primary_goal === 'Exam preparation' && payload.specific_exam) {
        payload.primary_goal = `Exam preparation (${payload.specific_exam})`;
      }
      delete payload.specific_exam;

      // Keep level in sync with current_level for backwards compatibility
      // If it's not a valid ENUM value, fallback to 'none' and put it in course_interested_in
      const validEnumValues = ['none', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
      if (validEnumValues.includes(payload.current_level)) {
        payload.level = payload.current_level;
        payload.course_interested_in = '';
      } else {
        payload.level = 'none';
        payload.course_interested_in = payload.current_level;
      }
      delete payload.current_level;

      const result = await submitRegistration(payload);

      if (!result.success) {
        if (result.error === 'duplicate') {
          setErrorMsg(rT?.errors?.duplicateEmail || 'An application with this email already exists.');
        } else {
          console.error("Supabase insert error:", result.error);
          setErrorMsg(`${rT?.errors?.appError || 'Application error: '}${result.error}`);
        }
      } else {
        setSuccess(true);
      }
    } catch (err: any) {
      console.error('Registration error:', err);
      setErrorMsg(rT?.errors?.unexpectedError || 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-200 p-10 text-center flex flex-col items-center gap-5">
          <div className="h-20 w-20 bg-emerald-50 border-8 border-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h3 className="text-2xl font-bold text-slate-900">Application Received!</h3>
          <p className="text-slate-500 text-base">
            Thank you for registering. We will review your application and send you an email shortly with your next steps.
          </p>
          <Link href="/" className="mt-4 inline-flex items-center justify-center px-6 py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-colors w-full">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans">
      
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-80 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-6 md:p-8 flex items-center justify-between md:block">
          <Link href="/" className="flex items-center gap-3 group md:mb-12">
            <div className="h-10 w-10 bg-slate-800 rounded-full flex items-center justify-center group-hover:bg-slate-700 transition-colors shrink-0">
              <ArrowLeft className="h-5 w-5 text-slate-300 group-hover:text-white" />
            </div>
            <Image src="/Logo.png" alt="Logo" width={40} height={40} className="object-contain rounded-full shadow-sm hidden md:block" referrerPolicy="no-referrer" />
            <div className="hidden md:flex flex-col">
              <span className="font-bold text-sm tracking-tight text-white leading-tight uppercase">LEARN GERMAN</span>
              <span className="text-[10px] text-slate-400 font-medium tracking-wide">With Frau Asma</span>
            </div>
          </Link>

          {/* Mobile Step Indicator */}
          <div className="md:hidden text-base font-medium text-slate-400">
            Step {currentStep} of {STEPS.length}
          </div>
        </div>

        <nav className="flex-1 px-8 pb-8 hidden md:block space-y-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6">Registration Steps</h4>
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            
            return (
              <div 
                key={step.id}
                className={`flex items-center gap-4 transition-all duration-300 ${
                  isActive ? 'text-white translate-x-2' : 
                  isCompleted ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                <div className={`h-10 w-10 rounded-full flex items-center justify-center border-2 shrink-0 ${
                  isActive ? 'border-blue-500 bg-blue-500/20 text-blue-400' :
                  isCompleted ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700 bg-slate-800/50'
                }`}>
                  {isCompleted ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold uppercase tracking-wider opacity-60">Step {step.id}</span>
                  <span className="text-base font-semibold">{step.title}</span>
                </div>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-6 md:p-12 lg:p-16 flex flex-col relative overflow-y-auto">
        <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col justify-center">
          
          <form onSubmit={currentStep === 4 ? handleSubmit : handleNext} className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 p-8 sm:p-12 relative overflow-hidden">
            
            {/* Top decorative gradient */}
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-600 via-indigo-500 to-red-500"></div>

            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl flex items-start gap-3 shadow-sm">
                <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-red-500" />
                <span className="font-medium leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {/* STEP 1: WELCOMING */}
            {currentStep === 1 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                {/* Language Selector Flags */}
                <div className="flex items-center gap-4 mb-6">
                  <button 
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 transition-all flex items-center justify-center bg-slate-200 flex-shrink-0 ${language === 'en' ? 'border-blue-600 shadow-md scale-110' : 'border-transparent opacity-70 hover:opacity-100'}`}
                    title="English"
                  >
                    <Image src="/flags/GB.png" alt="English" width={48} height={48} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
                  </button>
                  <button 
                    type="button"
                    onClick={() => setLanguage('fr')}
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 transition-all flex items-center justify-center bg-slate-200 flex-shrink-0 ${language === 'fr' ? 'border-blue-600 shadow-md scale-110' : 'border-transparent opacity-70 hover:opacity-100'}`}
                    title="Français"
                  >
                    <Image src="/flags/FR.png" alt="Français" width={48} height={48} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
                  </button>
                </div>

                <div className="h-16 w-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                  <Handshake className="h-8 w-8" />
                </div>
                <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">{rT?.step1?.title || 'Welcome to our German language program!'}</h2>
                <p className="text-xl text-slate-600 leading-relaxed">
                  {rT?.step1?.desc || 'To help us design the best possible learning experience for you, please complete the form below. Your details will allow us to understand your academic goals and place you in the ideal learning environment.'}
                </p>
                <div className="pt-6">
                  <button type="submit" className="inline-flex items-center justify-center px-8 py-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20 group">
                    {rT?.buttons?.start || 'Get Started'}
                    <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: PERSONAL INFORMATION */}
            {currentStep === 2 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900 mb-2">{rT?.step2?.title || 'Personal Information'}</h2>
                  <p className="text-base text-slate-500 leading-relaxed">
                    {rT?.step2?.desc || 'Please provide your contact information so we can accurately establish your student profile and stay in touch regarding your courses.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4">
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">{rT?.step2?.firstName || 'First Name *'}</label>
                    <input required name="first_name" value={formData.first_name} onChange={handleChange} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">{rT?.step2?.lastName || 'Last Name *'}</label>
                    <input required name="last_name" value={formData.last_name} onChange={handleChange} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">{rT?.step2?.dob || 'Date of Birth'}</label>
                    <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium text-slate-700" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">{rT?.step2?.education || 'Education Level'}</label>
                    <select name="education_level" value={formData.education_level} onChange={handleChange} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium text-slate-700 appearance-none">
                      <option value="">Select level...</option>
                      <option value="High School">High School</option>
                      <option value="Bachelor">Bachelor's Degree</option>
                      <option value="Master">Master's Degree</option>
                      <option value="PhD">PhD</option>
                      <option value="Other">{rT?.step3?.goals?.other || 'Other'}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">{rT?.step2?.email || 'Email Address *'}</label>
                    <input required type="email" name="email" value={formData.email} onChange={handleChange} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">Country of Residence *</label>
                    <select required name="country" value={(formData as any).country || ''} onChange={handleChange} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium text-slate-700 appearance-none">
                      <option value="" disabled>Select your country...</option>
                      <option value="Afghanistan">Afghanistan</option>
                      <option value="Albania">Albania</option>
                      <option value="Algeria">Algeria</option>
                      <option value="Andorra">Andorra</option>
                      <option value="Angola">Angola</option>
                      <option value="Antigua and Barbuda">Antigua and Barbuda</option>
                      <option value="Argentina">Argentina</option>
                      <option value="Armenia">Armenia</option>
                      <option value="Australia">Australia</option>
                      <option value="Austria">Austria</option>
                      <option value="Azerbaijan">Azerbaijan</option>
                      <option value="Bahamas">Bahamas</option>
                      <option value="Bahrain">Bahrain</option>
                      <option value="Bangladesh">Bangladesh</option>
                      <option value="Barbados">Barbados</option>
                      <option value="Belarus">Belarus</option>
                      <option value="Belgium">Belgium</option>
                      <option value="Belize">Belize</option>
                      <option value="Benin">Benin</option>
                      <option value="Bhutan">Bhutan</option>
                      <option value="Bolivia">Bolivia</option>
                      <option value="Bosnia and Herzegovina">Bosnia and Herzegovina</option>
                      <option value="Botswana">Botswana</option>
                      <option value="Brazil">Brazil</option>
                      <option value="Brunei">Brunei</option>
                      <option value="Bulgaria">Bulgaria</option>
                      <option value="Burkina Faso">Burkina Faso</option>
                      <option value="Burundi">Burundi</option>
                      <option value="Côte d'Ivoire">Côte d'Ivoire</option>
                      <option value="Cabo Verde">Cabo Verde</option>
                      <option value="Cambodia">Cambodia</option>
                      <option value="Cameroon">Cameroon</option>
                      <option value="Canada">Canada</option>
                      <option value="Central African Republic">Central African Republic</option>
                      <option value="Chad">Chad</option>
                      <option value="Chile">Chile</option>
                      <option value="China">China</option>
                      <option value="Colombia">Colombia</option>
                      <option value="Comoros">Comoros</option>
                      <option value="Congo (Congo-Brazzaville)">Congo (Congo-Brazzaville)</option>
                      <option value="Costa Rica">Costa Rica</option>
                      <option value="Croatia">Croatia</option>
                      <option value="Cuba">Cuba</option>
                      <option value="Cyprus">Cyprus</option>
                      <option value="Czechia (Czech Republic)">Czechia (Czech Republic)</option>
                      <option value="Democratic Republic of the Congo">Democratic Republic of the Congo</option>
                      <option value="Denmark">Denmark</option>
                      <option value="Djibouti">Djibouti</option>
                      <option value="Dominica">Dominica</option>
                      <option value="Dominican Republic">Dominican Republic</option>
                      <option value="Ecuador">Ecuador</option>
                      <option value="Egypt">Egypt</option>
                      <option value="El Salvador">El Salvador</option>
                      <option value="Equatorial Guinea">Equatorial Guinea</option>
                      <option value="Eritrea">Eritrea</option>
                      <option value="Estonia">Estonia</option>
                      <option value="Eswatini">Eswatini</option>
                      <option value="Ethiopia">Ethiopia</option>
                      <option value="Fiji">Fiji</option>
                      <option value="Finland">Finland</option>
                      <option value="France">France</option>
                      <option value="Gabon">Gabon</option>
                      <option value="Gambia">Gambia</option>
                      <option value="Georgia">Georgia</option>
                      <option value="Germany">Germany</option>
                      <option value="Ghana">Ghana</option>
                      <option value="Greece">Greece</option>
                      <option value="Grenada">Grenada</option>
                      <option value="Guatemala">Guatemala</option>
                      <option value="Guinea">Guinea</option>
                      <option value="Guinea-Bissau">Guinea-Bissau</option>
                      <option value="Guyana">Guyana</option>
                      <option value="Haiti">Haiti</option>
                      <option value="Honduras">Honduras</option>
                      <option value="Hungary">Hungary</option>
                      <option value="Iceland">Iceland</option>
                      <option value="India">India</option>
                      <option value="Indonesia">Indonesia</option>
                      <option value="Iran">Iran</option>
                      <option value="Iraq">Iraq</option>
                      <option value="Ireland">Ireland</option>
                      <option value="Israel">Israel</option>
                      <option value="Italy">Italy</option>
                      <option value="Jamaica">Jamaica</option>
                      <option value="Japan">Japan</option>
                      <option value="Jordan">Jordan</option>
                      <option value="Kazakhstan">Kazakhstan</option>
                      <option value="Kenya">Kenya</option>
                      <option value="Kiribati">Kiribati</option>
                      <option value="Kuwait">Kuwait</option>
                      <option value="Kyrgyzstan">Kyrgyzstan</option>
                      <option value="Laos">Laos</option>
                      <option value="Latvia">Latvia</option>
                      <option value="Lebanon">Lebanon</option>
                      <option value="Lesotho">Lesotho</option>
                      <option value="Liberia">Liberia</option>
                      <option value="Libya">Libya</option>
                      <option value="Liechtenstein">Liechtenstein</option>
                      <option value="Lithuania">Lithuania</option>
                      <option value="Luxembourg">Luxembourg</option>
                      <option value="Madagascar">Madagascar</option>
                      <option value="Malawi">Malawi</option>
                      <option value="Malaysia">Malaysia</option>
                      <option value="Maldives">Maldives</option>
                      <option value="Mali">Mali</option>
                      <option value="Malta">Malta</option>
                      <option value="Marshall Islands">Marshall Islands</option>
                      <option value="Mauritania">Mauritania</option>
                      <option value="Mauritius">Mauritius</option>
                      <option value="Mexico">Mexico</option>
                      <option value="Micronesia">Micronesia</option>
                      <option value="Moldova">Moldova</option>
                      <option value="Monaco">Monaco</option>
                      <option value="Mongolia">Mongolia</option>
                      <option value="Montenegro">Montenegro</option>
                      <option value="Morocco">Morocco</option>
                      <option value="Mozambique">Mozambique</option>
                      <option value="Myanmar (formerly Burma)">Myanmar (formerly Burma)</option>
                      <option value="Namibia">Namibia</option>
                      <option value="Nauru">Nauru</option>
                      <option value="Nepal">Nepal</option>
                      <option value="Netherlands">Netherlands</option>
                      <option value="New Zealand">New Zealand</option>
                      <option value="Nicaragua">Nicaragua</option>
                      <option value="Niger">Niger</option>
                      <option value="Nigeria">Nigeria</option>
                      <option value="North Korea">North Korea</option>
                      <option value="North Macedonia">North Macedonia</option>
                      <option value="Norway">Norway</option>
                      <option value="Oman">Oman</option>
                      <option value="Pakistan">Pakistan</option>
                      <option value="Palau">Palau</option>
                      <option value="Palestine State">Palestine State</option>
                      <option value="Panama">Panama</option>
                      <option value="Papua New Guinea">Papua New Guinea</option>
                      <option value="Paraguay">Paraguay</option>
                      <option value="Peru">Peru</option>
                      <option value="Philippines">Philippines</option>
                      <option value="Poland">Poland</option>
                      <option value="Portugal">Portugal</option>
                      <option value="Qatar">Qatar</option>
                      <option value="Romania">Romania</option>
                      <option value="Russia">Russia</option>
                      <option value="Rwanda">Rwanda</option>
                      <option value="Saint Kitts and Nevis">Saint Kitts and Nevis</option>
                      <option value="Saint Lucia">Saint Lucia</option>
                      <option value="Saint Vincent and the Grenadines">Saint Vincent and the Grenadines</option>
                      <option value="Samoa">Samoa</option>
                      <option value="San Marino">San Marino</option>
                      <option value="Sao Tome and Principe">Sao Tome and Principe</option>
                      <option value="Saudi Arabia">Saudi Arabia</option>
                      <option value="Senegal">Senegal</option>
                      <option value="Serbia">Serbia</option>
                      <option value="Seychelles">Seychelles</option>
                      <option value="Sierra Leone">Sierra Leone</option>
                      <option value="Singapore">Singapore</option>
                      <option value="Slovakia">Slovakia</option>
                      <option value="Slovenia">Slovenia</option>
                      <option value="Solomon Islands">Solomon Islands</option>
                      <option value="Somalia">Somalia</option>
                      <option value="South Africa">South Africa</option>
                      <option value="South Korea">South Korea</option>
                      <option value="South Sudan">South Sudan</option>
                      <option value="Spain">Spain</option>
                      <option value="Sri Lanka">Sri Lanka</option>
                      <option value="Sudan">Sudan</option>
                      <option value="Suriname">Suriname</option>
                      <option value="Sweden">Sweden</option>
                      <option value="Switzerland">Switzerland</option>
                      <option value="Syria">Syria</option>
                      <option value="Tajikistan">Tajikistan</option>
                      <option value="Tanzania">Tanzania</option>
                      <option value="Thailand">Thailand</option>
                      <option value="Timor-Leste">Timor-Leste</option>
                      <option value="Togo">Togo</option>
                      <option value="Tonga">Tonga</option>
                      <option value="Trinidad and Tobago">Trinidad and Tobago</option>
                      <option value="Tunisia">Tunisia</option>
                      <option value="Turkey">Turkey</option>
                      <option value="Turkmenistan">Turkmenistan</option>
                      <option value="Tuvalu">Tuvalu</option>
                      <option value="Uganda">Uganda</option>
                      <option value="Ukraine">Ukraine</option>
                      <option value="United Arab Emirates">United Arab Emirates</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="United States of America">United States of America</option>
                      <option value="Uruguay">Uruguay</option>
                      <option value="Uzbekistan">Uzbekistan</option>
                      <option value="Vanuatu">Vanuatu</option>
                      <option value="Venezuela">Venezuela</option>
                      <option value="Vietnam">Vietnam</option>
                      <option value="Yemen">Yemen</option>
                      <option value="Zambia">Zambia</option>
                      <option value="Zimbabwe">Zimbabwe</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">Phone Number *</label>
                    <input required type="tel" name="phone_number" value={formData.phone_number} onChange={handleChange} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base font-semibold text-slate-700">{rT?.step2?.whatsapp || 'WhatsApp Number'} *</label>
                    <input required type="tel" name="whatsapp_number" value={formData.whatsapp_number} onChange={handleChange} placeholder="Required for class communication" className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50 focus:bg-white transition-all font-medium placeholder:font-normal placeholder:text-slate-400" />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: PROFICIENCY & GOALS */}
            {currentStep === 3 && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900 mb-2">{rT?.step3?.title || 'Language Proficiency & Goals'}</h2>
                  <p className="text-base text-slate-500 leading-relaxed">
                    {rT?.step3?.desc || 'Tell us about your current German language objectives by selecting the option that best fits your needs.'}
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <label className="text-base font-bold text-slate-900 uppercase tracking-wide">Current Level *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {['Absolute Beginner', 'A1', 'A2', 'B1', 'B2', 'C1', 'Take a Placement Test'].map((lvl) => (
                      <label key={lvl} className={`relative flex items-center justify-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        formData.current_level === lvl ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}>
                        <input type="radio" name="current_level" value={lvl} checked={formData.current_level === lvl} onChange={handleChange} className="sr-only" required />
                        <span className="font-semibold text-base text-center">{lvl}</span>
                        {formData.current_level === lvl && <CheckCircle2 className="absolute top-2 right-2 h-4 w-4 text-blue-600" />}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-base font-bold text-slate-900 uppercase tracking-wide">{rT?.step3?.primaryGoal || 'Primary Goal *'}</label>
                  <select required name="primary_goal" value={formData.primary_goal} onChange={handleChange} className="w-full px-4 py-4 border-2 border-slate-200 rounded-xl focus:ring-0 focus:border-blue-600 bg-white transition-all font-semibold text-slate-800 appearance-none shadow-sm cursor-pointer">
                    <option value="" disabled>{rT?.step3?.primaryGoal || 'Select your primary goal...'}</option>
                    <option value="Studies">{rT?.step3?.goals?.studies || 'Studies'}</option>
                    <option value="Career advancement">{rT?.step3?.goals?.career || 'Career Advancement'}</option>
                    <option value="Travel">{rT?.step3?.goals?.travel || 'Travel'}</option>
                    <option value="Exam preparation">{rT?.step3?.goals?.exam || 'Exam Preparation'}</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {formData.primary_goal === 'Exam preparation' && (
                  <div className="space-y-2 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="text-base font-bold text-slate-900 uppercase tracking-wide">{rT?.step3?.whichExam || 'Which Exam? *'}</label>
                    <select required name="specific_exam" value={formData.specific_exam} onChange={handleChange} className="w-full px-4 py-4 border-2 border-slate-200 rounded-xl focus:ring-0 focus:border-blue-600 bg-white transition-all font-semibold text-slate-800 appearance-none shadow-sm cursor-pointer">
                      <option value="" disabled>{rT?.step3?.whichExam || 'Select the exam...'}</option>
                      <option value="Goethe">Goethe</option>
                      <option value="ÖSD">ÖSD</option>
                      <option value="TELC">TELC</option>
                      <option value="ECL">ECL</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: LEARNING PREFERENCES */}
            {currentStep === 4 && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900 mb-2">{rT?.step4?.title || 'Learning Preferences'}</h2>
                  <p className="text-base text-slate-500 leading-relaxed">
                    {rT?.step4?.desc || 'We want you to learn in the environment that suits you best. Please indicate how and where you prefer to study.'}
                  </p>
                </div>

                <div className="space-y-6 pt-2">
                  {/* Preferred Times */}
                  <div className="space-y-3">
                    <label className="text-base font-bold text-slate-900 uppercase tracking-wide">{rT?.step4?.preferredTimes || 'Preferred Class Times'}</label>
                    <div className="flex flex-wrap gap-3">
                      {['Morning', 'Afternoon', 'Evening'].map((time) => {
    const timeLabel = time === 'Morning' ? (rT?.step4?.times?.morning || 'Morning') : time === 'Afternoon' ? (rT?.step4?.times?.afternoon || 'Afternoon') : (rT?.step4?.times?.evening || 'Evening');
                        const isSelected = formData.preferred_class_times.includes(time);
                        return (
                          <button key={time} type="button" onClick={() => handleToggleArray('preferred_class_times', time)} className={`px-5 py-2.5 rounded-full border-2 text-base font-semibold transition-all ${
                            isSelected ? 'border-blue-600 bg-blue-600 text-white shadow-md' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}>
                            {timeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* {rT?.step4?.preferredSize || 'Preferred Class Size'} */}
                  <div className="space-y-3">
                    <label className="text-base font-bold text-slate-900 uppercase tracking-wide">Preferred Class Size</label>
                    <div className="flex flex-wrap gap-3">
                      {['Group Classes', '1-on-1 Private Lessons'].map((size) => {
    const sizeLabel = size === 'Group Classes' ? (rT?.step4?.sizes?.group || 'Group Classes') : (rT?.step4?.sizes?.private || '1-on-1 Private Lessons');
                        const isSelected = formData.preferred_class_size.includes(size);
                        return (
                          <button key={size} type="button" onClick={() => handleToggleArray('preferred_class_size', size)} className={`px-5 py-2.5 rounded-full border-2 text-base font-semibold transition-all ${
                            isSelected ? 'border-blue-600 bg-blue-600 text-white shadow-md' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}>
                            {sizeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* NAVIGATION BUTTONS */}
            {currentStep > 1 && (
              <div className="flex items-center gap-4 pt-8 mt-8 border-t border-slate-100">
                <button type="button" onClick={handleBack} className="px-6 py-3.5 rounded-xl border-2 border-slate-200 text-slate-600 font-bold hover:bg-slate-50 hover:text-slate-900 transition-colors">
                  Back
                </button>
                
                {currentStep < STEPS.length ? (
                  <button type="submit" className="flex-1 inline-flex items-center justify-center px-6 py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20 group">
                    Next Step
                    <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                ) : (
                  <button type="submit" disabled={loading} className="flex-1 inline-flex items-center justify-center px-6 py-3.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20 disabled:opacity-70 disabled:pointer-events-none">
                    {loading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin mr-2" />
                        Submitting...
                      </>
                    ) : (
                      'Submit Registration'
                    )}
                  </button>
                )}
              </div>
            )}

          </form>

        </div>
      </main>
    </div>
  );
}
