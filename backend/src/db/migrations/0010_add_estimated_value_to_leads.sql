-- Migration: Add estimated_value to leads table
-- Created: 2025-10-04

ALTER TABLE leads ADD COLUMN estimated_value INTEGER DEFAULT 0;

-- Update existing leads with 0 as default
UPDATE leads SET estimated_value = 0 WHERE estimated_value IS NULL;




