-- Migration: add slope_rating, course_rating, and par to the course table
-- Run this in the Supabase SQL editor

ALTER TABLE course ADD COLUMN IF NOT EXISTS slope_rating NUMERIC(4,1);
ALTER TABLE course ADD COLUMN IF NOT EXISTS course_rating NUMERIC(4,1);
ALTER TABLE course ADD COLUMN IF NOT EXISTS par INT;
