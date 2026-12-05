'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';

function UpdatePasswordContent() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash;
      const search = window.location.search;
      if (hash.includes('error=') || search.includes('error=')) {
        setTimeout(() => {
          setInitializing(false);
          setSessionError(true);
        }, 0);
        return;
      }
    }

    let isMounted = true;

    // Handle PKCE token_hash if present
    if (tokenHash && type) {
      supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as any })
        .then(({ data, error }) => {
          if (!isMounted) return;
          if (error) {
            console.error("verifyOtp error:", error);
            // Check if a session was already established
            supabase.auth.getSession().then(({ data: { session } }) => {
              if (session && isMounted) {
                setInitializing(false);
                setSessionError(false);
              } else if (isMounted) {
                setInitializing(false);
                setSessionError(true);
              }
            });
          } else if (data?.session || data?.user) {
            setInitializing(false);
            setSessionError(false);
          }
        });
    } else if (code) {
      supabase.auth.exchangeCodeForSession(code)
        .then(({ data, error }) => {
          if (!isMounted) return;
          if (error) {
            console.error("exchangeCodeForSession error:", error);
            setInitializing(false);
            setSessionError(true);
          } else if (data?.session) {
            setInitializing(false);
            setSessionError(false);
          }
        });
    } else {
      // 1. Check if we already have a session
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!isMounted) return;
        if (session) {
          setInitializing(false);
          setSessionError(false);
        }
      });
    }

    // 2. Listen for session changes (e.g., from automatic URL processing by Supabase)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (session && isMounted) {
          setInitializing(false);
          setSessionError(false);
        }
      }
    );

    // 3. Fallback timeout: if no session after 4 seconds, assume the link is invalid/expired
    const timeout = setTimeout(() => {
      if (isMounted) {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (!isMounted) return;
          if (!session) {
            setInitializing(false);
            setSessionError(true);
          }
        });
      }
    }, 4000);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [tokenHash, type]);

  // Handle setting the new password
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      setSuccess(true);
      // Wait a moment then redirect
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden p-8">
        <div className="flex flex-col items-center mb-8">
          <Image src="/Logo.png" alt="Logo" width={64} height={64} className="object-contain mb-4 rounded-full shadow-sm" referrerPolicy="no-referrer" />
          <div className="flex flex-col items-center text-center mb-6">
            <span className="font-bold text-[11px] sm:text-lg lg:text-3xl leading-tight tracking-tight text-black uppercase drop-shadow-sm truncate">
                LEARN GERMAN
              </span>
              <span className="text-[9px] sm:text-xs lg:text-base text-slate-600 font-medium tracking-wide truncate">
                With Frau Asma
              </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 text-center">Set up Password</h2>
          <p className="text-slate-500 text-sm text-center mt-2">
            Please set a new secure password for your account to continue.
          </p>
        </div>

        {initializing ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
            <p className="text-slate-600 font-medium">Verifying your secure link...</p>
          </div>
        ) : sessionError ? (
          <div className="bg-red-50 p-6 rounded-xl border border-red-100 text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-2">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Invalid or Expired Link</h3>
            <p className="text-sm text-slate-600">
              We couldn&apos;t verify your secure link. It may have expired or already been used. 
            </p>
            <button
              onClick={() => router.push('/')}
              className="mt-4 px-6 py-2 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition-colors"
            >
              Return Home
            </button>
          </div>
        ) : success ? (
          <div className="text-center py-4 flex flex-col items-center gap-4">
            <div className="h-16 w-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Password Updated!</h3>
            <p className="text-slate-500 text-sm">Redirecting to your dashboard...</p>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-5">
            {error && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">New Password</label>
              
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"}  
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                placeholder="Minimum 6 characters"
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

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Confirm Password</label>
              
              <div className="relative">
                <input 
                  type={showConfirmPassword ? "text" : "password"}  
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                placeholder="Confirm your password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-md hover:bg-blue-500 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Saving...
                </>
              ) : (
                'Set Password & Login'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
      </div>
    }>
      <UpdatePasswordContent />
    </Suspense>
  );
}
