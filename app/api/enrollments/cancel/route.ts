import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

import { supabaseUrl, supabaseAnonKey, supabaseServiceKey } from '@/lib/supabase-config';

async function handleCancel(req: Request) {
  try {
    let student_id: string | undefined;
    let course_id: string | undefined;
    let enrollment_id: string | undefined;

    const text = await req.text();
    if (text) {
      try {
        const body = JSON.parse(text);
        student_id = body.student_id;
        course_id = body.course_id;
        enrollment_id = body.enrollment_id;
      } catch (parseErr) {
        console.warn('Failed to parse request JSON text:', parseErr);
      }
    }

    if (!student_id || !course_id) {
      const url = new URL(req.url);
      student_id = student_id || url.searchParams.get('student_id') || undefined;
      course_id = course_id || url.searchParams.get('course_id') || undefined;
      enrollment_id = enrollment_id || url.searchParams.get('enrollment_id') || undefined;
    }

    if (!enrollment_id && (!student_id || !course_id)) {
      return NextResponse.json(
        { error: 'Missing parameters: student_id and course_id or enrollment_id are required' },
        { status: 400 }
      );
    }

    // Authenticate user if header is provided
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      try {
        const userClient = createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: authHeader } }
        });
        const { data: { user } } = await userClient.auth.getUser();
        if (user && student_id && user.id !== student_id) {
          if (supabaseServiceKey) {
            const adminClient = createClient(supabaseUrl, supabaseServiceKey);
            const { data: roleData } = await adminClient
              .from('users')
              .select('role')
              .eq('id', user.id)
              .maybeSingle();
            if (roleData?.role !== 'admin') {
              return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
            }
          }
        }
      } catch (authErr) {
        console.warn('Auth token verification skipped:', authErr);
      }
    }

    // Use service role client if available to bypass RLS, otherwise anon
    const dbClient = createClient(
      supabaseUrl,
      supabaseServiceKey || supabaseAnonKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    let query = dbClient.from('enrollments').delete();

    if (enrollment_id) {
      query = query.eq('id', enrollment_id);
    } else if (student_id && course_id) {
      query = query.eq('student_id', student_id).eq('course_id', course_id);
    }

    const { error, data } = await query.select();

    if (error) {
      console.error('Database error canceling enrollment:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Enrollment canceled successfully',
      deleted: data 
    });
  } catch (err: any) {
    console.error('Server error canceling enrollment:', err);
    return NextResponse.json(
      { error: err?.message || 'Internal server error canceling enrollment' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  return handleCancel(req);
}

export async function POST(req: Request) {
  return handleCancel(req);
}
