'use server';

import { createClient } from '@supabase/supabase-js';

import { supabaseUrl, supabaseAnonKey, supabaseServiceKey } from '@/lib/supabase-config';

export async function getUserRole(token: string) {
  if (!supabaseServiceKey) {
    console.error('Service key missing');
    return 'student'; // Fallback
  }
  
  // Verify user token
  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
  
  const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
  if (authError || !user) {
    console.error('Auth error in getUserRole:', authError);
    return 'student';
  }
  
  // Fetch role using service key to bypass potential RLS issues
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();
    
  if (error) {
    console.error('Error fetching user role with service key:', error.message || error);
    return 'student'; // Fallback
  }
  
  return data?.role || 'student';
}

export async function getUserProfile(token: string) {
  if (!supabaseServiceKey) return null;
  
  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
  
  const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
  if (authError || !user) return null;
  
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('first_name, last_name, role, is_active')
    .eq('id', user.id)
    .maybeSingle();
    
  if (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
  
  return data;
}

export async function getFullUserProfile(token: string) {
  if (!supabaseServiceKey) return null;
  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
  const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
  if (authError || !user) return null;

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  const { data: userData, error: userError } = await supabaseAdmin
    .from('users')
    .select('first_name, last_name, email, role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (userError || !userData) return null;

  const { data: regData } = await supabaseAdmin
    .from('pending_registrations')
    .select('*')
    .eq('email', userData.email)
    .single();

  return {
    ...userData,
    regData: regData || null
  };
}

export async function updateUserProfile(token: string, profileData: any) {
  if (!supabaseServiceKey) return { success: false, error: 'No service key' };
  
  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });
  const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
  if (authError || !user) return { success: false, error: 'Unauthorized' };

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  
  // 1. Update users table
  if (profileData.first_name !== undefined || profileData.last_name !== undefined) {
    const updatePayload: any = {};
    if (profileData.first_name !== undefined) updatePayload.first_name = profileData.first_name;
    if (profileData.last_name !== undefined) updatePayload.last_name = profileData.last_name;
    
    await supabaseAdmin.from('users').update(updatePayload).eq('id', user.id);
  }

  // 2. Update pending_registrations table (which we use as profile data)
  // Find if they have a row
  const { data: userData } = await supabaseAdmin.from('users').select('email').eq('id', user.id).maybeSingle();
  if (userData?.email) {
    const { data: existingReg } = await supabaseAdmin.from('pending_registrations').select('id').eq('email', userData.email).maybeSingle();
    
    const regPayload = {
      phone_number: profileData.phone_number,
      whatsapp_number: profileData.whatsapp_number,
      country: profileData.country,
      date_of_birth: profileData.date_of_birth,
      education_level: profileData.education_level,
      primary_goal: profileData.primary_goal,
      current_level: profileData.current_level,
      course_interested_in: profileData.course_interested_in,
    };
    
    // Remove undefined
    Object.keys(regPayload).forEach(key => regPayload[key as keyof typeof regPayload] === undefined && delete regPayload[key as keyof typeof regPayload]);

    if (Object.keys(regPayload).length > 0) {
      if (existingReg) {
        await supabaseAdmin.from('pending_registrations').update(regPayload).eq('id', existingReg.id);
      } else {
        await supabaseAdmin.from('pending_registrations').insert([
          { email: userData.email, status: 'approved', ...regPayload }
        ]);
      }
    }
  }

  return { success: true };
}
