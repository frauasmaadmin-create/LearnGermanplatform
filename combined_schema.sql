-- 1. Create custom ENUM types for our fixed lists of values
CREATE TYPE user_role AS ENUM ('admin', 'teacher', 'student', 'school');
CREATE TYPE course_level AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'none');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed');
CREATE TYPE enrollment_status AS ENUM ('active', 'completed', 'cancelled');

-- 2. Users Table: The master list of everyone using the platform
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'student',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 3. Courses Table: The catalog of what is offered
CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  level course_level NOT NULL,
  exam_prep_type TEXT, -- e.g., 'Goethe', 'ÖSD', 'TELC', 'ECL', or NULL if standard course
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 4. Classes Table: The calendar events for the courses
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Who is teaching?
  schedule_time TIMESTAMP WITH TIME ZONE NOT NULL,
  zoom_link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 5. Enrollments Table: Connecting a Student to a Course
CREATE TABLE enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  status enrollment_status DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
  UNIQUE(student_id, course_id) -- Ensures a student can't be double-enrolled in the exact same course
);

-- 6. Payments Table: Financial receipts for the Admin overview
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES users(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE SET NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status payment_status DEFAULT 'pending',
  payment_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 7. Trigger to automatically create a user in public.users on sign up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, first_name, last_name, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'first_name', ''),
    COALESCE(new.raw_user_meta_data->>'last_name', ''),
    'student'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 8. Pending Registrations Table: For students applying from the website
CREATE TABLE pending_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone_number TEXT,
  country TEXT,
  level course_level,
  course_interested_in TEXT,
  status TEXT DEFAULT 'pending', -- can be 'pending', 'approved', or 'rejected'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Enable RLS on the table
ALTER TABLE pending_registrations ENABLE ROW LEVEL SECURITY;

-- Allow anyone (public) to insert new registrations
CREATE POLICY "Allow public insert on pending_registrations" 
ON pending_registrations FOR INSERT 
TO public
WITH CHECK (true);

-- Allow only admins to view pending registrations
CREATE POLICY "Allow admins to select pending_registrations" 
ON pending_registrations FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  )
);

-- Allow only admins to update pending registrations (e.g. approve/reject)
CREATE POLICY "Allow admins to update pending_registrations" 
ON pending_registrations FOR UPDATE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  )
);

-- 9. Teacher Availability Table
CREATE TABLE teacher_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

ALTER TABLE teacher_availability ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on teacher_availability" ON teacher_availability FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins all access on teacher_availability" ON teacher_availability FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

-- 8. Course Modules Table: Organizes lessons into modules
CREATE TABLE course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 9. Course Lessons Table: Individual lessons within a module
CREATE TABLE course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID REFERENCES course_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- 'video', 'document', 'audio', 'quiz'
  duration TEXT, -- e.g. '12 min'
  content_url TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 10. Course Resources Table: Downloadable materials for a course
CREATE TABLE course_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- 'pdf', 'doc', 'link'
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Enable RLS
ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_resources ENABLE ROW LEVEL SECURITY;

-- Add Policies
CREATE POLICY "Allow public read on course_modules" ON course_modules FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_modules" ON course_modules FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

CREATE POLICY "Allow public read on course_lessons" ON course_lessons FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_lessons" ON course_lessons FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

CREATE POLICY "Allow public read on course_resources" ON course_resources FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_resources" ON course_resources FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

-- Enable RLS just in case it isn't
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 1. Users can read their own data
CREATE POLICY "Users can view their own record" 
ON public.users 
FOR SELECT 
USING (auth.uid() = id);

-- 2. Admins can read all users
CREATE POLICY "Admins can view all users" 
ON public.users 
FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- 3. Admins can update all users
CREATE POLICY "Admins can update all users" 
ON public.users 
FOR UPDATE 
USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- 4. Admins can delete users
CREATE POLICY "Admins can delete users" 
ON public.users 
FOR DELETE 
USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));
-- Run this in your Supabase SQL Editor to add the new fields

ALTER TABLE pending_registrations
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS country TEXT,
ADD COLUMN IF NOT EXISTS education_level TEXT,
ADD COLUMN IF NOT EXISTS whatsapp_number TEXT,
ADD COLUMN IF NOT EXISTS primary_goal TEXT,
ADD COLUMN IF NOT EXISTS preferred_class_times JSONB,
ADD COLUMN IF NOT EXISTS preferred_class_size JSONB,
ADD COLUMN IF NOT EXISTS preferred_class_format JSONB;
ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS marketing_details JSONB DEFAULT '{}'::jsonb;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
CREATE TABLE IF NOT EXISTS course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID REFERENCES course_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- 'video', 'document', 'audio', 'quiz'
  duration TEXT, -- e.g. '12 min'
  content_url TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS course_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- 'pdf', 'doc', 'link'
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Enable RLS
ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_resources ENABLE ROW LEVEL SECURITY;

-- Add Policies (dropping first to avoid errors if they exist)
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Allow public read on course_modules" ON course_modules;
    DROP POLICY IF EXISTS "Allow admins full access on course_modules" ON course_modules;
    DROP POLICY IF EXISTS "Allow public read on course_lessons" ON course_lessons;
    DROP POLICY IF EXISTS "Allow admins full access on course_lessons" ON course_lessons;
    DROP POLICY IF EXISTS "Allow public read on course_resources" ON course_resources;
    DROP POLICY IF EXISTS "Allow admins full access on course_resources" ON course_resources;
EXCEPTION
    WHEN undefined_object THEN
        NULL;
END $$;

CREATE POLICY "Allow public read on course_modules" ON course_modules FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_modules" ON course_modules FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

CREATE POLICY "Allow public read on course_lessons" ON course_lessons FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_lessons" ON course_lessons FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));

CREATE POLICY "Allow public read on course_resources" ON course_resources FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full access on course_resources" ON course_resources FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));
