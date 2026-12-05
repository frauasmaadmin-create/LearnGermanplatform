'use server';

import { createClient } from '@supabase/supabase-js';

import { supabaseUrl, supabaseServiceKey } from '@/lib/supabase-config';

export async function bookOneOnOneClass(payload: {
  schedule_time: string,
  zoom_link: string,
  student_id: string
}) {
  if (!supabaseServiceKey) {
    return { success: false, error: 'Service key is missing' };
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const { error } = await supabaseAdmin
      .from('classes')
      .insert({
        course_id: null,
        schedule_time: payload.schedule_time,
        zoom_link: payload.zoom_link
      });

    if (error) {
      console.error("Supabase insert error:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    console.error("Action error:", err);
    return { success: false, error: err.message || 'Unknown error' };
  }
}
