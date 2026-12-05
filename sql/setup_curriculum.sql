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
