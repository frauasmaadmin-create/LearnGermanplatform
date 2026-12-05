import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

import { supabaseUrl, supabaseAnonKey, supabaseServiceKey } from '@/lib/supabase-config';

export async function POST(req: Request) {
  try {
    const { student_id, course_id, status = 'active' } = await req.json();

    if (!student_id || !course_id) {
      return NextResponse.json(
        { error: 'student_id and course_id are required' },
        { status: 400 }
      );
    }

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

    const { data, error } = await dbClient
      .from('enrollments')
      .upsert(
        [{ student_id, course_id, status, payment_status: 'unpaid' }],
        { onConflict: 'student_id,course_id' }
      )
      .select()
      .single();

    if (error) {
      console.error('Database error enrolling:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error('Server error enrolling:', err);
    return NextResponse.json(
      { error: err?.message || 'Internal server error enrolling' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    let student_id: string | undefined;
    let course_id: string | undefined;

    try {
      const body = await req.json();
      student_id = body.student_id;
      course_id = body.course_id;
    } catch {
      const url = new URL(req.url);
      student_id = url.searchParams.get('student_id') || undefined;
      course_id = url.searchParams.get('course_id') || undefined;
    }

    if (!student_id || !course_id) {
      return NextResponse.json(
        { error: 'student_id and course_id are required' },
        { status: 400 }
      );
    }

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

    const { error, data } = await dbClient
      .from('enrollments')
      .delete()
      .eq('student_id', student_id)
      .eq('course_id', course_id)
      .select();

    if (error) {
      console.error('Database error canceling enrollment:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deleted: data });
  } catch (err: any) {
    console.error('Server error canceling enrollment:', err);
    return NextResponse.json(
      { error: err?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
