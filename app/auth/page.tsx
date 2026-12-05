'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import { translations, Language } from '@/lib/translations';
import { Globe, Eye, EyeOff, ArrowRight, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/lib/language-context';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const { language: lang, setLanguage: setLang } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const router = useRouter();
  const t = translations[lang].auth;

  const [cmsContent, setCmsContent] = useState<any>(null);

  useEffect(() => {
    async function fetchCms() {
      try {
        const { data } = await supabase
          .from('landing_page_content')
          .select('content')
          .eq('language', lang)
          .single();
        if (data?.content) {
          setCmsContent(data.content);
        }
      } catch (err) {}
    }
    fetchCms();
  }, [lang]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResetSuccess(false);

    try {
      if (isForgotPassword) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/update-password`,
        });
        if (error) throw error;
        setResetSuccess(true);
      } else if (isLogin) {
        // Handle Login
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) throw error;
        
        // Redirect to dashboard
        router.push('/dashboard'); 
      } else {
        // Handle Sign Up
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              first_name: firstName,
              last_name: lastName,
            }
          }
        });
        
        if (error) throw error;

        // Note: The insertion into the public.users table is now handled 
        // securely by a Supabase Database Trigger to avoid permission errors.

        // Redirect or show success
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(t.error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 font-sans">
      
      {/* Left Side - Form Container */}
      <div className="w-full md:w-1/2 flex flex-col justify-center items-center p-8 lg:p-16 bg-white shadow-xl z-10 relative">
        
        {/* Language Switcher */}
        <div className="absolute top-6 left-6 flex items-center gap-2">
          <Globe className="h-4 w-4 text-slate-400" />
          <select 
            className="text-sm font-medium text-slate-600 bg-transparent outline-none cursor-pointer"
            value={lang}
            onChange={(e) => setLang(e.target.value as Language)}
          >
            <option value="en">English</option>
            <option value="fr">Français</option>
          </select>
        </div>

        <div className="w-full max-w-md">
          {/* Logo/Brand */}
          <div className="flex items-center gap-3 mb-10 justify-center md:justify-start">
            <Image src="/Logo.png" alt="Learn German With Frau Asma Logo" width={48} height={48} className="object-contain rounded-full shadow-sm" referrerPolicy="no-referrer" />
            <div className="flex flex-col">
              <span className="font-bold text-[11px] sm:text-lg lg:text-3xl leading-tight tracking-tight text-black uppercase drop-shadow-sm truncate">
                LEARN GERMAN
              </span>
              <span className="text-[9px] sm:text-xs lg:text-base text-slate-600 font-medium tracking-wide truncate">
                With Frau Asma
              </span>
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 mb-2">
            {isForgotPassword ? 'Reset Password' : isLogin ? t.loginTitle : t.signupTitle}
          </h2>
          <p className="text-slate-500 mb-8">
            {isForgotPassword 
              ? 'Enter your email address to receive a secure link to reset your password.' 
              : isLogin ? 'Welcome back! Please enter your details.' : 'Join our German learning community.'}
          </p>

          {error && (
            <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-100 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          {resetSuccess && (
            <div className="mb-6 p-4 rounded-lg bg-emerald-50 border border-emerald-100 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-sm text-emerald-700 font-medium">Reset link sent! Please check your email.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && !isForgotPassword && (
              <div className="flex flex-col sm:flex-row gap-5">
                <div className="w-full">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">{t.firstNameLabel}</label>
                  <input 
                    type="text" 
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                  />
                </div>
                <div className="w-full">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">{t.lastNameLabel}</label>
                  <input 
                    type="text" 
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">{t.emailLabel}</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
              />
            </div>

            {!isForgotPassword && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">{t.passwordLabel}</label>
                
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"}  
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            )}

            {!isForgotPassword && isLogin && (
              <div className="flex justify-end">
                <button 
                  type="button" 
                  onClick={() => setIsForgotPassword(true)} 
                  className="text-sm text-blue-600 font-semibold hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-md hover:bg-blue-500 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  {isForgotPassword ? 'Send Reset Link' : isLogin ? t.loginButton : t.signupButton}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            {isForgotPassword ? (
              <button 
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setError(null);
                  setResetSuccess(false);
                }}
                className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors"
              >
                Back to Login
              </button>
            ) : (
              <button 
                type="button"
                onClick={() => {
                  if (isLogin) {
                    router.push('/register');
                  } else {
                    setIsLogin(true);
                    setError(null);
                  }
                }}
                className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors"
              >
                {isLogin ? t.toggleToSignup : t.toggleToLogin}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right Side - Visual / Decor */}
      <div className="hidden md:flex w-1/2 bg-yellow-50 relative items-center justify-center overflow-hidden border-l border-yellow-100">
        
        <div className="relative z-20 max-w-lg p-12 text-center">
          <h3 className="text-3xl font-bold text-slate-900 mb-6 leading-tight">
            {cmsContent?.signin?.title || 'Willkommen in unserer Gemeinschaft!'}
          </h3>
          <p className="text-slate-600 text-lg leading-relaxed">
            {cmsContent?.signin?.desc || 'Join students from around the world learning German together. Master the language with expert guidance, interactive tools, and a supportive environment.'}
          </p>
        </div>
      </div>

    </div>
  );
}
