import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const leads = sqliteTable('leads', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  leadCode: text('lead_code').notNull(),
  customerId: integer('customer_id'),
  
  // Lead Information
  name: text('name').notNull(),
  phone: text('phone'), // Legacy column - kept for compatibility
  phone1: text('phone1').notNull(),
  phone2: text('phone2'),
  email: text('email'),
  address: text('address'),
  source: text('source'), // phone_call, website, walk_in, referral, social_media
  
  // Lead Status
  status: text('status').notNull().default('new'), // new, contacted, interested, qualified, converted, lost
  priority: text('priority').default('medium'), // low, medium, high, urgent
  
  // Assignment
  assignedTo: integer('assigned_to'), // User ID
  assignedBy: integer('assigned_by'), // User ID who assigned
  assignedAt: text('assigned_at'),
  
  // Lead Details
  interestedIn: text('interested_in'), // destination, package, hotel
  budget: integer('budget'),
  estimatedValue: integer('estimated_value'), // ✅ القيمة المتوقعة للصفقة
  travelDate: text('travel_date'),
  numberOfPeople: integer('number_of_people'),
  
  // Notes & Follow-up
  notes: text('notes'),
  lastContactDate: text('last_contact_date'),
  nextFollowUpDate: text('next_follow_up_date'),
  nextFollowUpTime: text('next_follow_up_time'),
  
  // Conversion
  convertedToCustomerId: integer('converted_to_customer_id'),
  convertedAt: text('converted_at'),
  convertedBy: integer('converted_by'), // ✅ User ID who converted this lead
  lostReason: text('lost_reason'),
  lostAt: text('lost_at'), // ✅ متى تم وضع علامة "فشل"
  lostBy: integer('lost_by'), // ✅ مين حدد أنه "فشل"
  
  // Timestamps
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at'),
  createdBy: integer('created_by'), // User ID
});

export const leadActivities = sqliteTable('lead_activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  leadId: integer('lead_id').notNull(),
  userId: integer('user_id').notNull(), // User who performed the activity
  
  // Activity Details
  type: text('type').notNull(), // call, email, whatsapp, meeting, note, status_change, assignment, follow_up
  title: text('title').notNull(),
  description: text('description'),
  
  // Call Details
  callDuration: integer('call_duration'), // in seconds
  callOutcome: text('call_outcome'), // answered, no_answer, busy, voicemail
  
  // Status Change
  previousStatus: text('previous_status'),
  newStatus: text('new_status'),
  
  // Assignment
  previousAssignee: integer('previous_assignee'),
  newAssignee: integer('new_assignee'),
  
  // Timestamps
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const leadNotes = sqliteTable('lead_notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  leadId: integer('lead_id').notNull(),
  userId: integer('user_id').notNull(),
  
  note: text('note').notNull(),
  isImportant: integer('is_important', { mode: 'boolean' }).default(false),
  
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
});

export const leadFollowUps = sqliteTable('lead_follow_ups', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  leadId: integer('lead_id').notNull(),
  assignedTo: integer('assigned_to').notNull(),
  
  scheduledDate: text('scheduled_date').notNull(),
  scheduledTime: text('scheduled_time'),
  type: text('type').notNull(), // call, email, whatsapp, meeting
  description: text('description'),
  
  status: text('status').notNull().default('pending'), // pending, completed, cancelled, overdue
  completedAt: text('completed_at'),
  completedBy: integer('completed_by'),
  outcome: text('outcome'),
  
  reminderSent: integer('reminder_sent', { mode: 'boolean' }).default(false),
  reminderAt: text('reminder_at'),
  
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  createdBy: integer('created_by').notNull(),
});


