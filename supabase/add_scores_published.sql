-- Run this against your Supabase project to add the scores_published flag to rounds.
-- Existing rounds default to false (unpublished) until explicitly published by an admin.

ALTER TABLE rounds ADD COLUMN IF NOT EXISTS scores_published boolean DEFAULT false;
