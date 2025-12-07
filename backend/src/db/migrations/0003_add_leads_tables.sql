-- Create leads table
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER,
  
  -- Lead Information
  name TEXT NOT NULL,
  phone1 TEXT NOT NULL,
  phone2 TEXT,
  email TEXT,
  address TEXT,
  source TEXT, -- phone_call, website, walk_in, referral, social_media
  
  -- Lead Status
  status TEXT NOT NULL DEFAULT 'new', -- new, contacted, interested, qualified, converted, lost
  priority TEXT DEFAULT 'medium', -- low, medium, high, urgent
  
  -- Assignment
  assigned_to INTEGER,
  assigned_by INTEGER,
  assigned_at TEXT,
  
  -- Lead Details
  interested_in TEXT,
  budget INTEGER,
  travel_date TEXT,
  number_of_people INTEGER,
  
  -- Notes & Follow-up
  notes TEXT,
  last_contact_date TEXT,
  next_follow_up_date TEXT,
  next_follow_up_time TEXT,
  
  -- Conversion
  converted_to_customer_id INTEGER,
  converted_at TEXT,
  lost_reason TEXT,
  
  -- Timestamps
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT,
  created_by INTEGER
);

-- Create lead_activities table
CREATE TABLE IF NOT EXISTS lead_activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  
  -- Activity Details
  type TEXT NOT NULL, -- call, email, whatsapp, meeting, note, status_change, assignment, follow_up
  title TEXT NOT NULL,
  description TEXT,
  
  -- Call Details
  call_duration INTEGER,
  call_outcome TEXT,
  
  -- Status Change
  previous_status TEXT,
  new_status TEXT,
  
  -- Assignment
  previous_assignee INTEGER,
  new_assignee INTEGER,
  
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create lead_notes table
CREATE TABLE IF NOT EXISTS lead_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  
  note TEXT NOT NULL,
  is_important INTEGER DEFAULT 0,
  
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create lead_follow_ups table
CREATE TABLE IF NOT EXISTS lead_follow_ups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id INTEGER NOT NULL,
  assigned_to INTEGER NOT NULL,
  
  scheduled_date TEXT NOT NULL,
  scheduled_time TEXT,
  type TEXT NOT NULL, -- call, email, whatsapp, meeting
  description TEXT,
  
  status TEXT NOT NULL DEFAULT 'pending', -- pending, completed, cancelled, overdue
  completed_at TEXT,
  completed_by INTEGER,
  outcome TEXT,
  
  reminder_sent INTEGER DEFAULT 0,
  reminder_at TEXT,
  
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INTEGER NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_priority ON leads(priority);
CREATE INDEX IF NOT EXISTS idx_leads_assigned_to ON leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);

CREATE INDEX IF NOT EXISTS idx_lead_activities_lead_id ON lead_activities(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_activities_user_id ON lead_activities(user_id);

CREATE INDEX IF NOT EXISTS idx_lead_notes_lead_id ON lead_notes(lead_id);

CREATE INDEX IF NOT EXISTS idx_lead_follow_ups_lead_id ON lead_follow_ups(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_follow_ups_assigned_to ON lead_follow_ups(assigned_to);
CREATE INDEX IF NOT EXISTS idx_lead_follow_ups_scheduled_date ON lead_follow_ups(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_lead_follow_ups_status ON lead_follow_ups(status);


