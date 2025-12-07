-- Migration: Add conversion tracking to leads table
-- Created: 2025-10-06

ALTER TABLE leads ADD COLUMN converted_by INTEGER;
ALTER TABLE leads ADD COLUMN lost_at TEXT;
ALTER TABLE leads ADD COLUMN lost_by INTEGER;

