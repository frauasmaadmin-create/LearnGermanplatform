-- 1. Create a security definer function to check if a user is an admin safely without triggering RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  _role text;
BEGIN
  SELECT role INTO _role FROM public.users WHERE id = auth.uid();
  RETURN _role = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Fix users table policies
DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
DROP POLICY IF EXISTS "Admins can update all users" ON public.users;
DROP POLICY IF EXISTS "Admins can delete users" ON public.users;

CREATE POLICY "Admins can view all users" ON public.users FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update all users" ON public.users FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete users" ON public.users FOR DELETE USING (public.is_admin());

-- 3. Fix courses table policies
DROP POLICY IF EXISTS "Allow admins all access on courses" ON courses;
CREATE POLICY "Allow admins all access on courses" ON courses FOR ALL TO authenticated USING (public.is_admin());

-- 4. Fix classes table policies
DROP POLICY IF EXISTS "Allow admins all access on classes" ON classes;
CREATE POLICY "Allow admins all access on classes" ON classes FOR ALL TO authenticated USING (public.is_admin());

-- 5. Fix enrollments table policies
DROP POLICY IF EXISTS "Allow admins all access on enrollments" ON enrollments;
CREATE POLICY "Allow admins all access on enrollments" ON enrollments FOR ALL TO authenticated USING (public.is_admin());

-- 6. Fix payments table policies
DROP POLICY IF EXISTS "Allow admins all access on payments" ON payments;
CREATE POLICY "Allow admins all access on payments" ON payments FOR ALL TO authenticated USING (public.is_admin());

-- 7. Fix curriculum tables policies
DROP POLICY IF EXISTS "Allow admins full access on course_modules" ON course_modules;
CREATE POLICY "Allow admins full access on course_modules" ON course_modules FOR ALL TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Allow admins full access on course_lessons" ON course_lessons;
CREATE POLICY "Allow admins full access on course_lessons" ON course_lessons FOR ALL TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Allow admins full access on course_resources" ON course_resources;
CREATE POLICY "Allow admins full access on course_resources" ON course_resources FOR ALL TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Allow admins full access on course_activities" ON course_activities;
CREATE POLICY "Allow admins full access on course_activities" ON course_activities FOR ALL TO authenticated USING (public.is_admin());

-- 8. Fix teacher availability table policies
DROP POLICY IF EXISTS "Allow admins all access on teacher_availability" ON teacher_availability;
CREATE POLICY "Allow admins all access on teacher_availability" ON teacher_availability FOR ALL TO authenticated USING (public.is_admin());

-- 9. Fix pending registrations table policies
DROP POLICY IF EXISTS "Admins can manage pending registrations" ON pending_registrations;
CREATE POLICY "Admins can manage pending registrations" ON pending_registrations FOR ALL TO authenticated USING (public.is_admin());
