-- Run this in your Supabase SQL Editor to add the new fields

ALTER TABLE pending_registrations
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS education_level TEXT,
ADD COLUMN IF NOT EXISTS whatsapp_number TEXT,
ADD COLUMN IF NOT EXISTS primary_goal TEXT,
ADD COLUMN IF NOT EXISTS preferred_class_times JSONB,
ADD COLUMN IF NOT EXISTS preferred_class_size JSONB,
ADD COLUMN IF NOT EXISTS preferred_class_format JSONB;
