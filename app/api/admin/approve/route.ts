import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { supabaseUrl, supabaseAnonKey, supabaseServiceKey } from '@/lib/supabase-config';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, email, firstName, lastName, origin, role = "student", language = "en" } = body;

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!supabaseServiceKey) {
      return NextResponse.json({ error: 'Service role key not configured. Admin must set SUPABASE_SERVICE_ROLE_KEY in environment variables.' }, { status: 500 });
    }

    // Standard client to verify the user making the request
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify admin role in DB
    const adminCheckClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: userData } = await adminCheckClient
      .from('users')
      .select('role')
      .eq('id', user.id)
    .maybeSingle();

    if (!userData || userData.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 });
    }

    // Admin verified. Use Service Role Client to invite user
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    const protocol = req.headers.get('x-forwarded-proto') || 'http';
    const finalOrigin = origin || `${protocol}://${host}`;

    // Fetch the email template from CMS (fallback to EN if not found)
    const { data: cmsData } = await adminCheckClient
      .from('landing_page_content')
      .select('content')
      .eq('language', language)
      .single();

    let customSubject = 'Welcome to Deutsch mit Frau Asma - Set up your password';
    let customBody = 'Hello {firstName},\n\nYour registration has been approved. Please click the link below to set up your password and access your dashboard.\n\nThank you,\nFrau Asma';

    if (cmsData?.content?.emails?.invitation) {
      customSubject = cmsData.content.emails.invitation.subject || customSubject;
      customBody = cmsData.content.emails.invitation.body || customBody;
    }

    // Replace placeholders in custom body
    customBody = customBody
      .replace(/\{firstName\}/g, firstName)
      .replace(/\{lastName\}/g, lastName)
      .replace(/\{role\}/g, role)
      .replace(/\n/g, '<br />'); // Convert newlines to HTML breaks if needed for Supabase templates

    // Invite the user
    // The user will receive an email with a link to set their password
    // Generate an invite link (instead of letting Supabase send the email)
    const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'invite',
      email: email,
      options: {
        redirectTo: `${finalOrigin}/auth/update-password`,
        data: {
          first_name: firstName,
          last_name: lastName,
          role: role
        }
      }
    });

    // Build direct link using token_hash to bypass any Supabase Site URL / localhost:3000 misconfiguration
    const directInviteLink = inviteData?.properties?.hashed_token
      ? `${finalOrigin}/auth/update-password?token_hash=${inviteData.properties.hashed_token}&type=invite`
      : inviteData?.properties?.action_link;

    if (directInviteLink) {
      const inviteLink = directInviteLink;
      const gmailUser = process.env.GMAIL_USER;
      const gmailPass = process.env.GMAIL_APP_PASSWORD;
      
      if (gmailUser && gmailPass) {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: gmailUser,
            pass: gmailPass
          }
        });
        
        const htmlBody = customBody + `<br/><br/><a href="${inviteLink}" style="display:inline-block;padding:12px 24px;background-color:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;">Set up your password</a><br/><br/>If the button doesn't work, copy and paste this link in your browser: <br/><a href="${inviteLink}">${inviteLink}</a>`;

        await transporter.sendMail({
          from: `"Deutsch mit Frau Asma" <${gmailUser}>`,
          to: email,
          subject: customSubject,
          html: htmlBody
        });
      } else {
        console.warn("GMAIL_USER or GMAIL_APP_PASSWORD is not set. The direct invite link was generated and returned.");
      }
    }

    if (inviteData?.user?.id && role !== 'student') {
      // The database trigger automatically sets role to 'student' by default.
      // We must explicitly override it here if a different role was requested.
      const { error: updateRoleError } = await supabaseAdmin
        .from('users')
        .update({ role: role })
        .eq('id', inviteData.user.id);
        
      if (updateRoleError) {
        console.error("Failed to update user role:", updateRoleError);
      }
    }

    if (inviteError) {
      console.error("Invite error:", inviteError);
      // Handle the case where the user already exists in Auth
      if (inviteError.message && typeof inviteError.message === 'string' && inviteError.message.includes('already been registered')) {
        return NextResponse.json({ error: 'This email is already registered to an existing account. You cannot invite them again.' }, { status: 400 });
      }

      let errorMsg = inviteError.message;
      if (!errorMsg) {
        if (inviteError.name === 'AuthRetryableFetchError') {
          errorMsg = 'Failed to invite user (500). This often happens if the database trigger `handle_new_user` fails because the user already exists in `public.users` but not in Auth. Please ask an admin to delete the orphaned row.';
        } else {
          errorMsg = JSON.stringify(inviteError);
        }
      }

      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    // Update pending_registrations status
    const { error: updateError } = await supabaseAdmin
      .from('pending_registrations')
      .update({ status: 'approved' })
      .eq('id', id);

    if (updateError) {
      console.error("Update error:", updateError);
      return NextResponse.json({ error: updateError.message || JSON.stringify(updateError) }, { status: 400 });
    }

    return NextResponse.json({ 
      success: true, 
      user: inviteData?.user,
      inviteLink: directInviteLink 
    });
  } catch (err: any) {
    console.error('Approval error:', err);
    return NextResponse.json({ error: err.message || JSON.stringify(err) }, { status: 500 });
  }
}
