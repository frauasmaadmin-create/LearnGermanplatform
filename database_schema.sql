-- ==============================================================================
-- 🇩🇪 DEUTSCH MIT FRAU ASMA — MASTER DATABASE BLUEPRINT
-- ==============================================================================
-- Complete, consolidated SQL schema for Supabase (PostgreSQL).
-- Run this in your Supabase SQL Editor to set up all tables, triggers,
-- row-level security (RLS) policies, and bilingual CMS content.

-- 1. EXTENSIONS & ENUMS
-- ==============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'teacher', 'student', 'school');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE course_level AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'none');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE enrollment_status AS ENUM ('active', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. TABLES
-- ==============================================================================

-- USERS TABLE (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'student',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- PENDING REGISTRATIONS TABLE (Public registration form submissions for Frau Asma's review)
CREATE TABLE IF NOT EXISTS public.pending_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone_number TEXT,
  whatsapp_number TEXT,
  country TEXT,
  date_of_birth DATE,
  education_level TEXT,
  level course_level,
  course_interested_in TEXT,
  primary_goal TEXT,
  preferred_class_times JSONB,
  preferred_class_size JSONB,
  preferred_class_format JSONB,
  status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- COURSES TABLE (Starts empty as requested - add courses via Frau Asma's Admin Dashboard)
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  level course_level NOT NULL,
  exam_prep_type TEXT,
  description TEXT,
  marketing_details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- CLASSES TABLE (Scheduled live Zoom sessions)
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  schedule_time TIMESTAMP WITH TIME ZONE NOT NULL,
  zoom_link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- TEACHER AVAILABILITY TABLE
CREATE TABLE IF NOT EXISTS public.teacher_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- ENROLLMENTS TABLE (Students enrolled in specific courses)
CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  status enrollment_status DEFAULT 'active',
  payment_status VARCHAR(50) DEFAULT 'unpaid',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
  UNIQUE(student_id, course_id)
);

-- PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE SET NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status payment_status DEFAULT 'pending',
  payment_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- CURRICULUM: COURSE MODULES
CREATE TABLE IF NOT EXISTS public.course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- CURRICULUM: COURSE LESSONS
CREATE TABLE IF NOT EXISTS public.course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID REFERENCES public.course_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- 'video', 'document', 'audio', 'quiz'
  duration TEXT,
  content_url TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- CURRICULUM: COURSE RESOURCES
CREATE TABLE IF NOT EXISTS public.course_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- 'pdf', 'doc', 'link'
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- LANDING PAGE CMS (Bilingual site content editable from Admin)
CREATE TABLE IF NOT EXISTS public.landing_page_content (
  language TEXT PRIMARY KEY,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 3. FUNCTIONS & TRIGGERS
-- ==============================================================================

-- Secure function to check admin privileges without recursive RLS lookups
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  _role text;
  _email text;
BEGIN
  -- Check user metadata / role in public.users
  SELECT role, email INTO _role, _email FROM public.users WHERE id = auth.uid();
  
  -- Automatically grant Admin access to Frau Asma's admin emails
  IF _email IN ('learngermanonline25@gmail.com', 'callacademy.contact@gmail.com') THEN
    RETURN true;
  END IF;

  RETURN _role = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create a user record in public.users when someone signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  assigned_role user_role := 'student';
BEGIN
  -- Grant admin rights to specified emails
  IF new.email IN ('learngermanonline25@gmail.com', 'callacademy.contact@gmail.com') THEN
    assigned_role := 'admin';
  END IF;

  INSERT INTO public.users (id, email, first_name, last_name, role, is_active)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'first_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'last_name', ''),
    assigned_role,
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    role = CASE WHEN EXCLUDED.email IN ('learngermanonline25@gmail.com', 'callacademy.contact@gmail.com') THEN 'admin'::user_role ELSE users.role END,
    is_active = true;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landing_page_content ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to allow clean re-runs
DO $$ 
BEGIN
  -- Users
  DROP POLICY IF EXISTS "Users can view their own record" ON public.users;
  DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
  DROP POLICY IF EXISTS "Admins can update all users" ON public.users;
  DROP POLICY IF EXISTS "Admins can delete users" ON public.users;
  
  -- Pending Registrations
  DROP POLICY IF EXISTS "Allow public insert on pending_registrations" ON public.pending_registrations;
  DROP POLICY IF EXISTS "Admins can manage pending registrations" ON public.pending_registrations;
  
  -- Courses
  DROP POLICY IF EXISTS "Anyone can view active courses" ON public.courses;
  DROP POLICY IF EXISTS "Allow admins all access on courses" ON public.courses;
  
  -- Classes
  DROP POLICY IF EXISTS "Anyone can view classes" ON public.classes;
  DROP POLICY IF EXISTS "Allow admins all access on classes" ON public.classes;
  
  -- Availability
  DROP POLICY IF EXISTS "Allow public read access on teacher_availability" ON public.teacher_availability;
  DROP POLICY IF EXISTS "Allow admins all access on teacher_availability" ON public.teacher_availability;
  
  -- Enrollments
  DROP POLICY IF EXISTS "Students can view their own enrollments" ON public.enrollments;
  DROP POLICY IF EXISTS "Allow admins all access on enrollments" ON public.enrollments;
  
  -- Payments
  DROP POLICY IF EXISTS "Students can view their own payments" ON public.payments;
  DROP POLICY IF EXISTS "Allow admins all access on payments" ON public.payments;
  
  -- Curriculum
  DROP POLICY IF EXISTS "Allow public read on course_modules" ON public.course_modules;
  DROP POLICY IF EXISTS "Allow admins full access on course_modules" ON public.course_modules;
  DROP POLICY IF EXISTS "Allow public read on course_lessons" ON public.course_lessons;
  DROP POLICY IF EXISTS "Allow admins full access on course_lessons" ON public.course_lessons;
  DROP POLICY IF EXISTS "Allow public read on course_resources" ON public.course_resources;
  DROP POLICY IF EXISTS "Allow admins full access on course_resources" ON public.course_resources;
  
  -- CMS
  DROP POLICY IF EXISTS "Allow public read access on landing_page_content" ON public.landing_page_content;
  DROP POLICY IF EXISTS "Allow admin to update landing_page_content" ON public.landing_page_content;
  DROP POLICY IF EXISTS "Allow admin to insert landing_page_content" ON public.landing_page_content;
EXCEPTION WHEN undefined_object THEN null;
END $$;

-- USERS POLICIES
CREATE POLICY "Users can view their own record" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all users" ON public.users FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update all users" ON public.users FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete users" ON public.users FOR DELETE USING (public.is_admin());

-- PENDING REGISTRATIONS POLICIES
CREATE POLICY "Allow public insert on pending_registrations" ON public.pending_registrations FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Admins can manage pending registrations" ON public.pending_registrations FOR ALL TO authenticated USING (public.is_admin());

-- COURSES POLICIES
CREATE POLICY "Anyone can view active courses" ON public.courses FOR SELECT USING (true);
CREATE POLICY "Allow admins all access on courses" ON public.courses FOR ALL TO authenticated USING (public.is_admin());

-- CLASSES POLICIES
CREATE POLICY "Anyone can view classes" ON public.classes FOR SELECT USING (true);
CREATE POLICY "Allow admins all access on classes" ON public.classes FOR ALL TO authenticated USING (public.is_admin());

-- TEACHER AVAILABILITY POLICIES
CREATE POLICY "Allow public read access on teacher_availability" ON public.teacher_availability FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins all access on teacher_availability" ON public.teacher_availability FOR ALL TO authenticated USING (public.is_admin());

-- ENROLLMENTS POLICIES
CREATE POLICY "Students can view their own enrollments" ON public.enrollments FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Allow admins all access on enrollments" ON public.enrollments FOR ALL TO authenticated USING (public.is_admin());

-- PAYMENTS POLICIES
CREATE POLICY "Students can view their own payments" ON public.payments FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Allow admins all access on payments" ON public.payments FOR ALL TO authenticated USING (public.is_admin());

-- CURRICULUM POLICIES
CREATE POLICY "Allow public read on course_modules" ON public.course_modules FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_modules" ON public.course_modules FOR ALL TO authenticated USING (public.is_admin());

CREATE POLICY "Allow public read on course_lessons" ON public.course_lessons FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_lessons" ON public.course_lessons FOR ALL TO authenticated USING (public.is_admin());

CREATE POLICY "Allow public read on course_resources" ON public.course_resources FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_resources" ON public.course_resources FOR ALL TO authenticated USING (public.is_admin());

-- CMS POLICIES
CREATE POLICY "Allow public read access on landing_page_content" ON public.landing_page_content FOR SELECT USING (true);
CREATE POLICY "Allow admin to update landing_page_content" ON public.landing_page_content FOR UPDATE USING (public.is_admin());
CREATE POLICY "Allow admin to insert landing_page_content" ON public.landing_page_content FOR INSERT WITH CHECK (public.is_admin());

-- 5. CMS SEED DATA (DEUTSCH MIT FRAU ASMA)
-- ==============================================================================
-- Bilingual content (English & French) focusing on general German language proficiency,
-- interactive storytelling, and visual memorization.

INSERT INTO public.landing_page_content (language, content)
VALUES (
  'en',
  '{
    "carousel": [
      {
        "title": "Deutsch mit Frau Asma",
        "subtitle": "Master German naturally with confidence and joy.",
        "image": "https://picsum.photos/seed/german1/1920/1080"
      },
      {
        "title": "Interactive & Dynamic Learning",
        "subtitle": "Online via Zoom and in-person sessions tailored to your goals.",
        "image": "https://picsum.photos/seed/german2/1920/1080"
      }
    ],
    "courses": {
      "title": "Our German Programs",
      "subtitle": "From absolute beginner to advanced conversation, choose the level that fits you.",
      "A1": {
        "title": "A1 Beginner",
        "desc": "Start your German journey from scratch. Learn fundamental grammar and daily communication."
      },
      "A2": {
        "title": "A2 Elementary",
        "desc": "Expand your vocabulary, master sentence structure, and speak with confidence."
      },
      "B1": {
        "title": "B1 Intermediate",
        "desc": "Solidify your speaking and writing skills for everyday and professional situations."
      },
      "B2": {
        "title": "B2 Upper Intermediate",
        "desc": "Achieve fluent expression, complex discussions, and academic proficiency."
      },
      "1on1": {
        "title": "1-on-1 Tutoring",
        "desc": "Personalized private coaching tailored strictly to your schedule and learning pace."
      }
    },
    "learningMethod": {
      "title": "Our Learning Method",
      "intro1": "To guarantee a fast, natural, and engaging German learning experience...",
      "intro2": "Designed specifically for adults and teenagers, this modern method is rooted in the latest findings in learning psychology and neurodidactics.",
      "strengthsTitle": "Key strengths of our method:",
      "strengths": [
        {
          "title": "Emotional learning:",
          "desc": "Grammar and vocabulary are introduced through captivating storytelling."
        },
        {
          "title": "Visual memorization:",
          "desc": "An integrated visual dictionary (Bildlexikon) allows for rapid vocabulary retention."
        },
        {
          "title": "Multimedia and interactivity:",
          "desc": "Learning engages all senses with seamless audio, video, and spoken practice."
        },
        {
          "title": "Personalized coaching:",
          "desc": "Continuous feedback and friendly encouragement in every single class."
        }
      ]
    },
    "about": {
      "title": "About Frau Asma",
      "text": "Master German with Frau Asma! As an experienced and passionate teacher, I offer highly effective in-person and online courses. Hundreds of students have achieved their language fluency using our unique, friendly methods. Welcome to our learning family!"
    }
  }'::jsonb
) ON CONFLICT (language) DO UPDATE SET content = EXCLUDED.content;

INSERT INTO public.landing_page_content (language, content)
VALUES (
  'fr',
  '{
    "carousel": [
      {
        "title": "Deutsch mit Frau Asma",
        "subtitle": "Apprenez l''allemand naturellement, avec confiance et plaisir.",
        "image": "https://picsum.photos/seed/german1/1920/1080"
      },
      {
        "title": "Apprentissage Interactif & Dynamique",
        "subtitle": "En ligne sur Zoom et en présentiel, adapté à votre rythme.",
        "image": "https://picsum.photos/seed/german2/1920/1080"
      }
    ],
    "courses": {
      "title": "Nos Programmes d''Allemand",
      "subtitle": "Du grand débutant à la conversation avancée, choisissez le niveau fait pour vous.",
      "A1": {
        "title": "A1 Débutant",
        "desc": "Commencez l''allemand à zéro. Apprenez les bases solides et la communication quotidienne."
      },
      "A2": {
        "title": "A2 Élémentaire",
        "desc": "Enrichissez votre vocabulaire et commencez à parler avec assurance."
      },
      "B1": {
        "title": "B1 Intermédiaire",
        "desc": "Perfectionnez votre grammaire et votre aisance à l''oral et à l''écrit."
      },
      "B2": {
        "title": "B2 Intermédiaire Supérieur",
        "desc": "Atteignez la fluidité requise pour le milieu professionnel et académique."
      },
      "1on1": {
        "title": "Cours Particuliers",
        "desc": "Séances privées personnalisées adaptées exactement à vos objectifs et disponibilités."
      }
    },
    "learningMethod": {
      "title": "Notre Méthode d''Apprentissage",
      "intro1": "Pour garantir une expérience d''apprentissage rapide, naturelle et stimulante...",
      "intro2": "Conçue spécialement pour adultes et adolescents, cette méthode moderne s''appuie sur la neurodidactique et la psychologie cognitive.",
      "strengthsTitle": "Les points forts de notre méthode :",
      "strengths": [
        {
          "title": "Apprentissage émotionnel :",
          "desc": "La grammaire et le vocabulaire sont assimilés grâce au Storytelling."
        },
        {
          "title": "Mémorisation visuelle :",
          "desc": "Un dictionnaire visuel intégré (Bildlexikon) accélère l''assimilation des mots."
        },
        {
          "title": "Multimédia et interactivité :",
          "desc": "Tous vos sens sont mobilisés grâce à des vidéos, audios et exercices interactifs."
        },
        {
          "title": "Accompagnement personnalisé :",
          "desc": "Un suivi bienveillant et des retours constructifs à chaque étape."
        }
      ]
    },
    "about": {
      "title": "À Propos de Frau Asma",
      "text": "Maîtrisez l''allemand avec Frau Asma ! Enseignante passionnée et expérimentée, je propose des formations en ligne et en présentiel à fort impact. Déjà des centaines d''apprenants ont atteint leurs objectifs grâce à ma méthode bienveillante et vivante. Rejoignez-nous !"
    }
  }'::jsonb
) ON CONFLICT (language) DO UPDATE SET content = EXCLUDED.content;
