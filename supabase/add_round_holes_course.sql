-- Add hole range and course/venue association to rounds
-- Run this in the Supabase SQL editor

ALTER TABLE rounds
  ADD COLUMN hole_start int NOT NULL DEFAULT 1,
  ADD COLUMN hole_end   int NOT NULL DEFAULT 18,
  ADD COLUMN course_id  uuid REFERENCES course(id) ON DELETE SET NULL;
