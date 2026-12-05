-- ==============================================================================
-- 🇩🇪 FIX AUTH TRIGGER & CONFIGURE ADMIN ACCOUNTS
-- ==============================================================================
-- Run this in your Supabase SQL Editor (SQL Editor -> New Query -> Run)
-- 
-- What this does:
-- 1. Updates the user creation trigger with 'SET search_path = public' so Supabase
--    Auth can safely create accounts without 500 errors.
-- 2. Ensures 'learngermanonline25@gmail.com' and 'callacademy.contact@gmail.com'
--    are automatically recognized as Admins.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role public.user_role := 'student';
BEGIN
  -- Automatically grant Admin access to designated admin emails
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
    role = CASE 
      WHEN EXCLUDED.email IN ('learngermanonline25@gmail.com', 'callacademy.contact@gmail.com') 
      THEN 'admin'::public.user_role 
      ELSE users.role 
    END,
    is_active = true;

  RETURN new;
END;
$$;

-- Re-attach the trigger cleanly to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
