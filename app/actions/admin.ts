'use server';

import { createClient } from '@supabase/supabase-js';

import { supabaseUrl, supabaseAnonKey, supabaseServiceKey } from '@/lib/supabase-config';

async function verifyAdmin(token: string) {
  if (!supabaseServiceKey) return false;
  
  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
  
  const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
  if (authError || !user) return false;
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey);
  const { data } = await adminClient.from('users').select('role').eq('id', user.id).maybeSingle();
  return data?.role === 'admin';
}

export async function getAllUsers(token: string) {
  if (!(await verifyAdmin(token))) {
    throw new Error('Unauthorized');
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  const { data: usersData, error: usersError } = await adminClient.from('users').select('*').order('created_at', { ascending: false });
  if (usersError) throw usersError;
  
  const { data: enrollmentsData } = await adminClient
    .from('enrollments')
    .select('*, courses(id, title, level)');
    
  const { data: regsData } = await adminClient
    .from('pending_registrations')
    .select('email, phone_number, whatsapp_number, date_of_birth, education_level, course_interested_in, current_level, primary_goal, preferred_class_times, preferred_class_size, preferred_class_format, level');
    
  if (usersData) {
     return usersData.map(user => {
       const reg = regsData?.find(r => r.email === user.email);
       return {
         ...user,
         phone: user.phone || user.phone_number || (reg ? reg.phone_number : ''),
         reg_details: reg || null,
         enrollments: enrollmentsData?.filter(e => e.student_id === user.id) || []
       };
     });
  }
  return usersData;
}

export async function updateUserRole(token: string, userId: string, role: string) {
  if (!(await verifyAdmin(token))) {
    throw new Error('Unauthorized');
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  const { error } = await adminClient.from('users').update({ role }).eq('id', userId);
  
  if (error) throw error;
  return true;
}

export async function updateUserStatus(token: string, userId: string, isActive: boolean) {
  if (!(await verifyAdmin(token))) {
    throw new Error('Unauthorized');
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  const { error } = await adminClient.from('users').update({ is_active: isActive }).eq('id', userId);
  
  if (error) throw error;
  return true;
}

export async function getAdminDashboardStats(token: string) {
  if (!(await verifyAdmin(token))) {
    throw new Error('Unauthorized');
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  const { count: studentCount } = await adminClient
    .from('users')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'student')
    .neq('is_active', false);
    
  const { count: pendingCount } = await adminClient
    .from('pending_registrations')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending');
    
  const { count: resourcesCount } = await adminClient
    .from('course_resources')
    .select('*', { count: 'exact', head: true });
    
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextMonth = new Date(today);
  nextMonth.setDate(nextMonth.getDate() + 30);
  
  const { data: classesData, error: classesError } = await adminClient
    .from('classes')
    .select('*, courses(title, level)')
    .gte('schedule_time', today.toISOString())
    .lte('schedule_time', nextMonth.toISOString())
    .order('schedule_time', { ascending: true });
    
  if (classesError) console.error("Server classes error:", classesError);
    
  const { data: enrollments } = await adminClient
    .from('enrollments')
    .select('*, courses(title, level)');
    
  return {
    studentCount: studentCount || 0,
    pendingCount: pendingCount || 0,
    resourcesCount: resourcesCount || 0,
    classesData: classesData || [],
    enrollments: enrollments || []
  };
}

export async function updatePaymentStatus(token: string, enrollmentId: string, status: string) {
  if (!(await verifyAdmin(token))) {
    throw new Error('Unauthorized');
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  const { error } = await adminClient.from('enrollments').update({ payment_status: status }).eq('id', enrollmentId);
  if (error) throw error;
  return true;
}

export async function deleteClassAction(token: string, id: string) {
  if (!(await verifyAdmin(token))) {
    return { success: false, error: 'Unauthorized' };
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  const { error } = await adminClient.from('classes').delete().eq('id', id);
  if (error) {
    console.error("Error deleting class:", error);
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function saveClassAction(token: string, payload: any, editingId?: string) {
  if (!(await verifyAdmin(token))) {
    return { success: false, error: 'Unauthorized' };
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  if (editingId) {
    const { error } = await adminClient.from('classes').update(payload).eq('id', editingId);
    if (error) return { success: false, error: error.message };
  } else {
    const { error } = await adminClient.from('classes').insert([payload]);
    if (error) return { success: false, error: error.message };
  }
  
  return { success: true };
}

export async function bulkImportClassesAction(token: string, classesToInsert: any[]) {
  if (!(await verifyAdmin(token))) {
    return { success: false, error: 'Unauthorized' };
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  const uniqueCourseIds = Array.from(new Set(classesToInsert.map(c => c.course_id)));
  if (uniqueCourseIds.length > 0) {
     await adminClient.from('classes').delete().in('course_id', uniqueCourseIds);
  }

  const { error: insertError } = await adminClient.from('classes').insert(classesToInsert);
  if (insertError) return { success: false, error: insertError.message };
  
  return { success: true };
}

export async function generateCourseScheduleAction(
  token: string, 
  courseId: string, 
  classesToInsert: any[], 
  overwriteExisting: boolean = false
) {
  if (!(await verifyAdmin(token))) {
    return { success: false, error: 'Unauthorized' };
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  if (overwriteExisting && courseId) {
    const { error: delError } = await adminClient
      .from('classes')
      .delete()
      .eq('course_id', courseId);
    if (delError) {
      console.error('Error deleting existing classes:', delError);
      return { success: false, error: delError.message };
    }
  }

  if (classesToInsert.length > 0) {
    const { error: insertError } = await adminClient
      .from('classes')
      .insert(classesToInsert);
    if (insertError) {
      console.error('Error inserting generated classes:', insertError);
      return { success: false, error: insertError.message };
    }
  }
  
  return { success: true, count: classesToInsert.length };
}

export async function cancelStudentClassAction(token: string, classId: string) {
  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
  
  const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
  if (authError || !user) return { success: false, error: 'Unauthorized' };

  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  // First, verify the class belongs to this student
  const { data: cls } = await adminClient.from('classes').select('*').eq('id', classId).single();
  if (!cls) return { success: false, error: 'Class not found' };
  
  let isOwner = false;
  if (!cls.course_id && cls.zoom_link && cls.zoom_link.startsWith('{')) {
    try {
      const parsed = JSON.parse(cls.zoom_link);
      if (parsed.type === '1on1' && parsed.student_id === user.id) {
        isOwner = true;
      }
    } catch(e) {}
  }
  
  if (!isOwner) return { success: false, error: 'Unauthorized to cancel this class' };
  
  const { error } = await adminClient.from('classes').delete().eq('id', classId);
  if (error) return { success: false, error: error.message };
  
  return { success: true };
}



export async function getOneOnOneSettings() {
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  try {
    const { data: durationData } = await adminClient
      .from('site_settings')
      .select('value')
      .eq('key', 'one_on_one_duration')
      .maybeSingle();
      
    const { data: priceData } = await adminClient
      .from('site_settings')
      .select('value')
      .eq('key', 'one_on_one_price')
      .maybeSingle();

    const { data: currencyData } = await adminClient
      .from('site_settings')
      .select('value')
      .eq('key', 'one_on_one_currency')
      .maybeSingle();

    return { 
      success: true, 
      duration: durationData?.value ? parseInt(durationData.value) : 45,
      price: priceData?.value ? parseInt(priceData.value) : 25,
      currency: currencyData?.value || '€'
    };
  } catch (error: any) {
    console.error('Error fetching one on one settings:', error);
    return { success: false, error: error.message, duration: 45, price: 25, currency: '€' };
  }
}

export async function updateOneOnOneSettings(duration: number, price: number, currency: string = '€') {
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  try {
    await adminClient
      .from('site_settings')
      .upsert({ key: 'one_on_one_duration', value: duration.toString() }, { onConflict: 'key' });
      
    await adminClient
      .from('site_settings')
      .upsert({ key: 'one_on_one_price', value: price.toString() }, { onConflict: 'key' });

    await adminClient
      .from('site_settings')
      .upsert({ key: 'one_on_one_currency', value: currency }, { onConflict: 'key' });
      
    return { success: true };
  } catch (error: any) {
    console.error('Error updating one on one settings:', error);
    return { success: false, error: error.message };
  }
}

export async function getAdminNotificationEmail() {
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  try {
    const { data } = await adminClient
      .from('site_settings')
      .select('value')
      .eq('key', 'admin_notification_email')
      .single();
    return { success: true, email: data?.value || 'callacademy.contact@gmail.com' };
  } catch (error: any) {
    console.error('Error fetching admin email:', error);
    return { success: false, error: error.message };
  }
}

export async function updateAdminNotificationEmail(newEmail: string) {
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  try {
    const { error } = await adminClient
      .from('site_settings')
      .upsert({ key: 'admin_notification_email', value: newEmail }, { onConflict: 'key' });
    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error('Error updating admin email:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteUserCompletely(token: string, userId: string) {
  if (!(await verifyAdmin(token))) {
    throw new Error('Unauthorized');
  }
  
  const adminClient = createClient(supabaseUrl, supabaseServiceKey!);
  
  // Delete from enrollments just in case (to avoid foreign key constraint errors if cascade is not set)
  await adminClient.from('enrollments').delete().eq('user_id', userId);
  
  // Try to delete from Auth (which usually cascades to public.users)
  const { error: authError } = await adminClient.auth.admin.deleteUser(userId);
  
  // Delete from public.users as a fallback
  const { error: dbError } = await adminClient.from('users').delete().eq('id', userId);
  
  if (authError && dbError) {
    throw new Error(`Failed to delete user: ${authError.message} / ${dbError.message}`);
  }
  
  return true;
}
