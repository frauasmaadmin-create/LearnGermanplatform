'use server';
import { createClient } from '@supabase/supabase-js';
import { getAdminNotificationEmail } from '@/app/actions/admin';

import { supabaseUrl, supabaseAnonKey } from '@/lib/supabase-config';




export async function submitRegistration(formData: any) {
  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { error } = await supabase
      .from('pending_registrations')
      .insert([formData]);

    if (error) {
      console.error("Supabase insert error:", error);
      return { success: false, error: error.code === '23505' ? 'duplicate' : error.message || JSON.stringify(error) };
    }
    
    
    // --- Send Email Notification to Admin using Nodemailer (Gmail) ---
    try {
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
        
        const adminEmailObj = await getAdminNotificationEmail();
        const adminEmail = adminEmailObj.email || 'callacademy.contact@gmail.com';
        
        // --- Fetch CMS Data Once ---
        let cmsData = null;
        try {
          const { data } = await supabase
            .from('landing_page_content')
            .select('content')
            .eq('language', 'en')
            .single();
          cmsData = data;
        } catch (e) {
          console.warn("Could not fetch CMS emails", e);
        }

        // --- Send Email Notification to Admin ---
        let adminSub = `New Student Registration: {firstName} {lastName}`;
        let adminBody = `
          <h2>New Student Application!</h2>
          <p>You have a new student waiting for approval.</p>
          <ul>
            <li><strong>Name:</strong> {firstName} {lastName}</li>
            <li><strong>Email:</strong> {email}</li>
            <li><strong>Phone:</strong> {phone}</li>
            <li><strong>Course of Interest:</strong> {course}</li>
            <li><strong>Current Level:</strong> {level}</li>
            <li><strong>Goal:</strong> {goal}</li>
          </ul>
          <p>Log in to your Admin Dashboard to approve or reject this registration.</p>
        `;

        if (cmsData?.content?.emails?.adminNotificationStudent) {
          adminSub = cmsData.content.emails.adminNotificationStudent.subject || adminSub;
          adminBody = cmsData.content.emails.adminNotificationStudent.body || adminBody;
        }

        const finalAdminSub = adminSub
          .replace(/\{firstName\}/g, formData.first_name)
          .replace(/\{lastName\}/g, formData.last_name || '');
          
        const finalAdminBody = adminBody
          .replace(/\{firstName\}/g, formData.first_name)
          .replace(/\{lastName\}/g, formData.last_name || '')
          .replace(/\{email\}/g, formData.email || '')
          .replace(/\{phone\}/g, formData.phone_number || 'N/A')
          .replace(/\{course\}/g, formData.course_interested_in || 'N/A')
          .replace(/\{level\}/g, formData.level || 'N/A')
          .replace(/\{goal\}/g, formData.primary_goal || 'N/A');

        await transporter.sendMail({
          from: `"Deutsch mit Frau Asma" <${gmailUser}>`, 
          to: adminEmail, 
          subject: finalAdminSub,
          html: finalAdminBody
        });
        
        // --- Send Welcome Email to the Student ---
        let customSubject = 'Registration Received - Deutsch mit Frau Asma';
        let customBody = `
          <h2>Welcome to Deutsch mit Frau Asma!</h2>
          <p>Dear {firstName},</p>
          <p>Thank you for registering! We have successfully received your application. Frau Asma is currently reviewing it.</p>
          <p>You will receive another email with your password setup link as soon as your account is approved.</p>
          <br/>
          <p>Best regards,</p>
          <p>The Deutsch mit Frau Asma Team</p>
        `;

        if (cmsData?.content?.emails?.studentWelcome) {
          customSubject = cmsData.content.emails.studentWelcome.subject || customSubject;
          customBody = cmsData.content.emails.studentWelcome.body || customBody;
        }

        const finalBody = customBody
          .replace(/\{firstName\}/g, formData.first_name)
          .replace(/\{lastName\}/g, formData.last_name || '');

        await transporter.sendMail({
          from: `"Deutsch mit Frau Asma" <${gmailUser}>`, 
          to: formData.email, 
          subject: customSubject,
          html: finalBody
        });
      } else {
        console.warn("GMAIL_USER or GMAIL_APP_PASSWORD is not set. Admin email notification was skipped.");
      }
    } catch (emailError) {
      console.error("Failed to send admin notification email:", emailError);
    }
        
    return { success: true };
  } catch (err: any) {
    console.error("Action error:", err);
    return { success: false, error: err.message || 'Unknown error' };
  }
}

export async function submitB2BRegistration(formData: any) {
  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { error } = await supabase
      .from('pending_registrations')
      .insert([formData]);

    if (error) {
      console.error("Supabase insert error (B2B):", error);
      return { success: false, error: error.code === '23505' ? 'duplicate' : error.message || JSON.stringify(error) };
    }
    
    // --- Send Email Notification to Admin using Nodemailer (Gmail) ---
    try {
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
        
        const adminEmailObj = await getAdminNotificationEmail();
        const adminEmail = adminEmailObj.email || 'callacademy.contact@gmail.com';
        
        const institution = formData.preferred_class_format ? JSON.parse(formData.preferred_class_format).institution : 'Unknown';
        const proposedTiming = formData.preferred_class_times ? JSON.parse(formData.preferred_class_times).proposed : 'N/A';

        // --- Fetch CMS Data Once ---
        let cmsData = null;
        try {
          const { data } = await supabase
            .from('landing_page_content')
            .select('content')
            .eq('language', 'en')
            .single();
          cmsData = data;
        } catch (e) {
          console.warn("Could not fetch CMS emails", e);
        }

        // --- Send Email Notification to Admin ---
        let adminSubB2b = `New B2B Partnership Request: {firstName} at {institution}`;
        let adminBodyB2b = `
          <h2>New B2B Partnership Request!</h2>
          <p>You have a new school/institution waiting for approval.</p>
          <ul>
            <li><strong>Contact Name:</strong> {firstName}</li>
            <li><strong>Institution:</strong> {institution}</li>
            <li><strong>Email:</strong> {email}</li>
            <li><strong>Phone:</strong> {phone}</li>
            <li><strong>Message/Goal:</strong> {goal}</li>
            <li><strong>Proposed Timing:</strong> {timing}</li>
          </ul>
          <p>Log in to your Admin Dashboard to review this request.</p>
        `;

        if (cmsData?.content?.emails?.adminNotificationB2b) {
          adminSubB2b = cmsData.content.emails.adminNotificationB2b.subject || adminSubB2b;
          adminBodyB2b = cmsData.content.emails.adminNotificationB2b.body || adminBodyB2b;
        }

        const finalAdminSubB2b = adminSubB2b
          .replace(/\{firstName\}/g, formData.first_name)
          .replace(/\{institution\}/g, institution);

        const finalAdminBodyB2b = adminBodyB2b
          .replace(/\{firstName\}/g, formData.first_name)
          .replace(/\{institution\}/g, institution)
          .replace(/\{email\}/g, formData.email || '')
          .replace(/\{phone\}/g, formData.phone_number || 'N/A')
          .replace(/\{goal\}/g, formData.primary_goal || 'N/A')
          .replace(/\{timing\}/g, proposedTiming);

        await transporter.sendMail({
          from: `"Deutsch mit Frau Asma" <${gmailUser}>`, 
          to: adminEmail, 
          subject: finalAdminSubB2b,
          html: finalAdminBodyB2b
        });

        // --- Send Welcome Email to the B2B User ---
        let customSubjectB2b = 'Partnership Request Received - Deutsch mit Frau Asma';
        let customBodyB2b = `
          <h2>Welcome to Deutsch mit Frau Asma!</h2>
          <p>Dear {firstName},</p>
          <p>Thank you for reaching out! We have successfully received your school partnership request. Our administrative team is currently reviewing it.</p>
          <p>We will be in touch shortly to discuss the details.</p>
          <br/>
          <p>Best regards,</p>
          <p>The Deutsch mit Frau Asma Team</p>
        `;

        if (cmsData?.content?.emails?.b2bWelcome) {
          customSubjectB2b = cmsData.content.emails.b2bWelcome.subject || customSubjectB2b;
          customBodyB2b = cmsData.content.emails.b2bWelcome.body || customBodyB2b;
        }

        const finalBodyB2b = customBodyB2b
          .replace(/\{firstName\}/g, formData.first_name)
          .replace(/\{lastName\}/g, formData.last_name || '');

        await transporter.sendMail({
          from: `"Deutsch mit Frau Asma" <${gmailUser}>`, 
          to: formData.email, 
          subject: customSubjectB2b,
          html: finalBodyB2b
        });
      }
    } catch (emailError) {
      console.error("Failed to send B2B admin notification email:", emailError);
    }
        
    return { success: true };
  } catch (err: any) {
    console.error("Action error (B2B):", err);
    return { success: false, error: err.message || 'Unknown error' };
  }
}
