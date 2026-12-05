'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/lib/language-context';
import { translations, Language } from '@/lib/translations';
import StudentDashboard from '@/components/dashboard/StudentDashboard';
import StudentCourses from '@/components/dashboard/StudentCourses';
import StudentOneOnOne from '@/components/dashboard/StudentOneOnOne';
import StudentProfile from '@/components/dashboard/StudentProfile';
import SchoolDashboard from '@/components/dashboard/SchoolDashboard';
import SchoolSettings from '@/components/dashboard/SchoolSettings';
import AdminDashboard from '@/components/dashboard/AdminDashboard';
import AdminCourses from '@/components/dashboard/AdminCourses';
import AdminPendingRegistrations from '@/components/dashboard/AdminPendingRegistrations';
import AdminManageUsers from '@/components/dashboard/AdminManageUsers';
import AdminSchedule from '@/components/dashboard/AdminSchedule';
import AdminCalendarConnect from '@/components/dashboard/AdminCalendarConnect';
import AdminEditLanding from '@/components/dashboard/AdminEditLanding';
import AdminSettings from '@/components/dashboard/AdminSettings';
import AdminTimeOff from '@/components/dashboard/AdminTimeOff';
import AdminAvailability from '@/components/dashboard/AdminAvailability';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Loader2 } from 'lucide-react';
import { getUserRole } from '@/app/actions/user';

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const { language: lang, setLanguage: setLang } = useLanguage();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>('student');
  const [activeTab, setActiveTab] = useState<string>('overview');

  useEffect(() => {
    // Check if user is logged in
    let mounted = true;
    
    const checkUser = async () => {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('Session error:', sessionError);
      }
      
      if (!session) {
        // Not logged in, send them back to the login page
        if (mounted) router.push('/auth');
      } else {
        if (mounted) {
          setUserEmail(session.user.email ?? null);
          setFirstName(session.user.user_metadata?.first_name ?? null);
        }
        
        // Fetch user role using server action to bypass potential RLS issues
        try {
          const role = await getUserRole(session.access_token);
          if (mounted && role) {
            setUserRole(role);
            
            // Logic to default to oneonone tab if student has 1on1 interest and no enrollments
            if (role === 'student') {
               const { data: enrollments } = await supabase
                 .from('enrollments')
                 .select('id')
                 .eq('student_id', session.user.id);
                 
               if (!enrollments || enrollments.length === 0) {
                  // Check if they applied for 1on1
                  const { data: regs } = await supabase
                    .from('pending_registrations')
                    .select('course_interested_in, preferred_class_size')
                    .eq('email', session.user.email)
                    .order('created_at', { ascending: false })
                    .limit(1);
                    
                  if (regs && regs.length > 0) {
                     const is1on1Legacy = regs[0].course_interested_in && regs[0].course_interested_in.includes('1-on-1 Class');
                     const is1on1New = regs[0].preferred_class_size && (
                       (Array.isArray(regs[0].preferred_class_size) && regs[0].preferred_class_size.includes('1-on-1 Private Lessons')) ||
                       (typeof regs[0].preferred_class_size === 'string' && regs[0].preferred_class_size.includes('1-on-1 Private Lessons'))
                     );
                     
                     if (is1on1Legacy || is1on1New) {
                       setActiveTab('oneonone');
                     }
                  }
               }
            }
          }
        } catch (error) {
          console.error('Error fetching user role:', error);
        }
        
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    checkUser();
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        if (mounted) router.push('/auth');
      } else if (session && mounted && loading) {
        checkUser(); // Recheck if we get a session and were loading
      }
    });
    
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router, loading]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Render content based on activeTab
  const renderContent = () => {
    // School Dashboard Tabs
    if (userRole === 'school') {
      if (activeTab === 'overview' || activeTab === 'students' || activeTab === 'reports') {
        return <SchoolDashboard lang={lang} activeTab={activeTab} />;
      }
      if (activeTab === 'profile') {
        return <SchoolSettings lang={lang} />;
      }
    }

    if (activeTab === 'overview') {
      if (userRole === 'admin') return <AdminDashboard lang={lang} />;
      return <StudentDashboard lang={lang} />;
    }
    
    if (activeTab === 'courses') {
      return userRole === 'admin'
        ? <AdminCourses lang={lang} />
        : <StudentCourses lang={lang} />;
    }

    if (activeTab === 'profile' && userRole !== 'admin') {
      return <StudentProfile lang={lang} />;
    }

    if (activeTab === 'oneonone' && userRole !== 'admin') {
      return <StudentOneOnOne lang={lang} />;
    }
    
    if (activeTab === 'pending' && userRole === 'admin') {
      return <AdminPendingRegistrations lang={lang} />;
    }
    
    if (activeTab === 'users' && userRole === 'admin') {
      return <AdminManageUsers lang={lang} />;
    }
    
    if (activeTab === 'schedule' && userRole === 'admin') {
      return <AdminSchedule lang={lang} />;
    }

    if (activeTab === 'availability' && userRole === 'admin') {
      return <AdminAvailability lang={lang} />;
    }
    
    if (activeTab === 'timeoff' && userRole === 'admin') {
      return <AdminTimeOff lang={lang} />;
    }
    
    if (activeTab === 'edit-landing' && userRole === 'admin') {
      return <AdminEditLanding lang={lang} />;
    }

    if (activeTab === 'settings' && userRole === 'admin') {
      return <AdminSettings lang={lang} />;
    }
    
    // Placeholder for other tabs, later we can implement these components
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center min-h-[400px] flex flex-col items-center justify-center">
        <h2 className="text-xl font-semibold text-slate-800 mb-2">
          {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Module
        </h2>
        <p className="text-slate-500">
          This section is currently under development.
        </p>
      </div>
    );
  };

  return (
    <DashboardLayout
      userRole={userRole}
      firstName={firstName}
      userEmail={userEmail}
      lang={lang}
      setLang={setLang}
      handleLogout={handleLogout}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
    >
      {renderContent()}
    </DashboardLayout>
  );
}
