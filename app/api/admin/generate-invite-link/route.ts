import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { supabaseUrl, supabaseAnonKey, supabaseServiceKey } from '@/lib/supabase-config';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, origin } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!supabaseServiceKey) {
      return NextResponse.json({ error: 'Service role key not configured.' }, { status: 500 });
    }

    // Verify requesting user is admin
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminCheckClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: userData } = await adminCheckClient
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (!userData || userData.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    const protocol = req.headers.get('x-forwarded-proto') || 'http';
    const finalOrigin = origin || `${protocol}://${host}`;

    // First try generating an invite link
    let linkResult = await supabaseAdmin.auth.admin.generateLink({
      type: 'invite',
      email: email,
      options: {
        redirectTo: `${finalOrigin}/auth/update-password`
      }
    });

    // If already registered / confirmed, fallback to recovery (password reset) link
    if (linkResult.error && linkResult.error.message.includes('already')) {
      linkResult = await supabaseAdmin.auth.admin.generateLink({
        type: 'recovery',
        email: email,
        options: {
          redirectTo: `${finalOrigin}/auth/update-password`
        }
      });
    }

    if (linkResult.error) {
      return NextResponse.json({ error: linkResult.error.message }, { status: 400 });
    }

    const tokenHash = linkResult.data?.properties?.hashed_token;
    const linkType = linkResult.data?.properties?.action_link?.includes('type=invite') ? 'invite' : 'recovery';

    // Direct token_hash link that goes straight to our live app /auth/update-password
    const directLink = tokenHash
      ? `${finalOrigin}/auth/update-password?token_hash=${tokenHash}&type=${linkType}`
      : linkResult.data?.properties?.action_link;

    return NextResponse.json({
      success: true,
      setupLink: directLink,
      email: email
    });
  } catch (err: any) {
    console.error('generate-invite-link error:', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
