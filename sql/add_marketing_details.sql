ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS marketing_details JSONB DEFAULT '{}'::jsonb;
