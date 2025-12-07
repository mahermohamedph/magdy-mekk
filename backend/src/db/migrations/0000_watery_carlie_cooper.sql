CREATE TABLE `employees` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`user_id` integer,
	`national_id` text,
	`hire_date` text,
	`department` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`role_id` integer NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text,
	FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `permissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`module` text NOT NULL,
	`action` text NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE TABLE `role_permissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`role_id` integer NOT NULL,
	`permission_id` integer NOT NULL,
	FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`customer_code` text NOT NULL,
	`name` text NOT NULL,
	`phone1` text NOT NULL,
	`phone2` text,
	`email` text,
	`address` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `partners` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`partner_code` text NOT NULL,
	`type` text NOT NULL,
	`name` text NOT NULL,
	`phones` text,
	`commission_type` text NOT NULL,
	`commission_value` real DEFAULT 0 NOT NULL,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `suppliers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`partner_id` integer NOT NULL,
	`category` text NOT NULL,
	`contact` text,
	`terms` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`partner_id`) REFERENCES `partners`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bus_trips` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bus_id` integer NOT NULL,
	`route_from` text NOT NULL,
	`route_to` text NOT NULL,
	`trip_date` text NOT NULL,
	`departure_time` text,
	`arrival_time` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`bus_id`) REFERENCES `buses`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `buses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bus_code` text NOT NULL,
	`name` text NOT NULL,
	`plate_no` text,
	`capacity` integer NOT NULL,
	`default_price_per_seat` real DEFAULT 0 NOT NULL,
	`owner_partner_id` integer,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`owner_partner_id`) REFERENCES `partners`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `hotels` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`city` text NOT NULL,
	`stars` integer,
	`supplier_partner_id` integer,
	`address` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`supplier_partner_id`) REFERENCES `partners`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `packages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`package_code` text NOT NULL,
	`title` text NOT NULL,
	`city` text NOT NULL,
	`nights` integer NOT NULL,
	`base_price_per_person` real NOT NULL,
	`hotel_id` integer,
	`includes` text,
	`excludes` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text,
	FOREIGN KEY (`hotel_id`) REFERENCES `hotels`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `booking_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_id` integer NOT NULL,
	`item_type` text NOT NULL,
	`description` text,
	`quantity` integer NOT NULL,
	`unit_price` real NOT NULL,
	`total_price` real NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_code` text NOT NULL,
	`customer_id` integer NOT NULL,
	`customer_code` text NOT NULL,
	`employee_id` integer NOT NULL,
	`partner_id` integer,
	`package_id` integer,
	`trip_date` text NOT NULL,
	`location` text NOT NULL,
	`hotel_id` integer,
	`custom_hotel_name` text,
	`nights` integer NOT NULL,
	`adults_count` integer NOT NULL,
	`children_count` integer DEFAULT 0 NOT NULL,
	`base_price_pp` real NOT NULL,
	`child_price` real DEFAULT 0 NOT NULL,
	`base_bus_seats` integer DEFAULT 0 NOT NULL,
	`base_bus_seat_price` real DEFAULT 0 NOT NULL,
	`extra_bus_seats` integer DEFAULT 0 NOT NULL,
	`extra_bus_seat_price` real DEFAULT 0 NOT NULL,
	`rooms_count` integer NOT NULL,
	`total_price` real NOT NULL,
	`paid_amount` real DEFAULT 0 NOT NULL,
	`remaining_amount` real NOT NULL,
	`discount_amount` real DEFAULT 0 NOT NULL,
	`payment_method` text DEFAULT 'cash',
	`payment_method_id` integer,
	`bus_collection` real DEFAULT 0 NOT NULL,
	`expenses_total` real DEFAULT 0 NOT NULL,
	`expenses_details` text,
	`bus_trip_id` integer,
	`room_type` text,
	`board_type` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`employee_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`partner_id`) REFERENCES `partners`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`hotel_id`) REFERENCES `hotels`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bus_trip_id`) REFERENCES `bus_trips`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_id` integer,
	`category` text NOT NULL,
	`amount` real NOT NULL,
	`date` text NOT NULL,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_id` integer NOT NULL,
	`amount` real NOT NULL,
	`method` text NOT NULL,
	`date` text NOT NULL,
	`reference` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `petty_cash` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`txn_code` text NOT NULL,
	`type` text NOT NULL,
	`amount` real NOT NULL,
	`date` text NOT NULL,
	`reference` text,
	`notes` text,
	`employee_id` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `commissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_id` integer NOT NULL,
	`partner_id` integer NOT NULL,
	`mode` text NOT NULL,
	`basis` text NOT NULL,
	`rate` real NOT NULL,
	`amount` real NOT NULL,
	`is_settled` integer DEFAULT false NOT NULL,
	`settled_date` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`partner_id`) REFERENCES `partners`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `visas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`customer_id` integer NOT NULL,
	`type` text NOT NULL,
	`passport_no` text NOT NULL,
	`issue_date` text,
	`expiry_date` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`read` integer DEFAULT false NOT NULL,
	`user_id` integer,
	`related_booking_id` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`related_booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`due_date` text,
	`assigned_to` integer,
	`related_booking_id` integer,
	`status` text DEFAULT 'pending' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text,
	FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`related_booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`category` text NOT NULL,
	`description` text,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lead_activities` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lead_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`call_duration` integer,
	`call_outcome` text,
	`previous_status` text,
	`new_status` text,
	`previous_assignee` integer,
	`new_assignee` integer,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lead_follow_ups` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lead_id` integer NOT NULL,
	`assigned_to` integer NOT NULL,
	`scheduled_date` text NOT NULL,
	`scheduled_time` text,
	`type` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`completed_at` text,
	`completed_by` integer,
	`outcome` text,
	`reminder_sent` integer DEFAULT false,
	`reminder_at` text,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`created_by` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lead_notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lead_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	`note` text NOT NULL,
	`is_important` integer DEFAULT false,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `leads` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`customer_id` integer,
	`name` text NOT NULL,
	`phone1` text NOT NULL,
	`phone2` text,
	`email` text,
	`address` text,
	`source` text,
	`status` text DEFAULT 'new' NOT NULL,
	`priority` text DEFAULT 'medium',
	`assigned_to` integer,
	`assigned_by` integer,
	`assigned_at` text,
	`interested_in` text,
	`budget` integer,
	`estimated_value` integer,
	`travel_date` text,
	`number_of_people` integer,
	`notes` text,
	`last_contact_date` text,
	`next_follow_up_date` text,
	`next_follow_up_time` text,
	`converted_to_customer_id` integer,
	`converted_at` text,
	`converted_by` integer,
	`lost_reason` text,
	`lost_at` text,
	`lost_by` integer,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text,
	`created_by` integer
);
--> statement-breakpoint
CREATE TABLE `whatsapp_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`recipient` text NOT NULL,
	`message` text NOT NULL,
	`type` text DEFAULT 'text' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`related_type` text,
	`related_id` integer,
	`sent_at` text,
	`delivered_at` text,
	`error` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `whatsapp_session` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_data` text,
	`qr_code` text,
	`is_connected` integer DEFAULT false NOT NULL,
	`phone_number` text,
	`connected_at` text,
	`last_activity` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `license_checks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hardware_id` text NOT NULL,
	`check_result` text NOT NULL,
	`check_message` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `license_system` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hardware_id` text NOT NULL,
	`license_key` text NOT NULL,
	`activated_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`days_purchased` integer NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`machine_info` text,
	`last_check` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `account_transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`transaction_code` text NOT NULL,
	`payment_method_id` integer NOT NULL,
	`type` text NOT NULL,
	`amount` real NOT NULL,
	`balance_before` real NOT NULL,
	`balance_after` real NOT NULL,
	`reference_type` text NOT NULL,
	`reference_id` integer,
	`description` text NOT NULL,
	`notes` text,
	`transaction_date` text NOT NULL,
	`created_by` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `booking_cancellations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_id` integer NOT NULL,
	`booking_code` text NOT NULL,
	`cancellation_code` text NOT NULL,
	`cancellation_date` text NOT NULL,
	`cancellation_reason` text NOT NULL,
	`total_paid` real NOT NULL,
	`refund_amount` real NOT NULL,
	`deduction_amount` real DEFAULT 0 NOT NULL,
	`deduction_reason` text,
	`refund_method_id` integer,
	`refund_method` text,
	`refund_reference` text,
	`customer_id` integer,
	`customer_name` text NOT NULL,
	`customer_phone` text,
	`trip_date` text,
	`location` text,
	`total_price` real,
	`status` text DEFAULT 'pending' NOT NULL,
	`cancelled_by` integer,
	`approved_by` integer,
	`approved_at` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `payment_methods` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`account_number` text,
	`account_holder_name` text,
	`bank_name` text,
	`branch_name` text,
	`iban` text,
	`swift_code` text,
	`initial_balance` real DEFAULT 0 NOT NULL,
	`current_balance` real DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`is_primary` integer DEFAULT false NOT NULL,
	`allow_booking_payments` integer DEFAULT true NOT NULL,
	`allow_refunds` integer DEFAULT true NOT NULL,
	`description` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `hajj_umrah_groups` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`leader_name` text,
	`leader_phone` text,
	`capacity` integer DEFAULT 50,
	`current_members` integer DEFAULT 0,
	`travel_date` text,
	`return_date` text,
	`status` text DEFAULT 'preparing',
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `bus_configurations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bus_id` integer,
	`bus_type` text NOT NULL,
	`seat_layout` text NOT NULL,
	`total_seats` integer NOT NULL,
	`wheelchair_seats` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`bus_id`) REFERENCES `buses`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bus_seat_reservations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bus_trip_id` integer NOT NULL,
	`customer_id` integer NOT NULL,
	`seat_number` text NOT NULL,
	`price_per_seat` real NOT NULL,
	`booking_id` integer,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`created_by` integer,
	FOREIGN KEY (`bus_trip_id`) REFERENCES `bus_trips`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bank_statement_lines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`statement_id` integer NOT NULL,
	`transaction_date` text NOT NULL,
	`value_date` text,
	`reference_number` text,
	`check_number` text,
	`description` text NOT NULL,
	`payee` text,
	`debit` real DEFAULT 0,
	`credit` real DEFAULT 0,
	`balance` real NOT NULL,
	`is_matched` integer DEFAULT 0,
	`matched_transaction_id` integer,
	`matched_date` text,
	`category` text,
	`tags` text,
	`status` text DEFAULT 'pending',
	`line_number` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `bank_statements` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`statement_code` text NOT NULL,
	`payment_method_id` integer NOT NULL,
	`bank_name` text NOT NULL,
	`account_number` text NOT NULL,
	`statement_date` text NOT NULL,
	`from_date` text NOT NULL,
	`to_date` text NOT NULL,
	`opening_balance` real NOT NULL,
	`closing_balance` real NOT NULL,
	`total_deposits` real NOT NULL,
	`total_withdrawals` real NOT NULL,
	`total_fees` real DEFAULT 0,
	`is_reconciled` integer DEFAULT 0,
	`reconciled_date` text,
	`reconciled_by` integer,
	`reconciliation_notes` text,
	`status` text DEFAULT 'pending',
	`created_by` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `budget_lines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`budget_id` integer NOT NULL,
	`account_code` text NOT NULL,
	`account_name` text NOT NULL,
	`period` text NOT NULL,
	`budget_amount` real NOT NULL,
	`actual_amount` real DEFAULT 0,
	`variance` real DEFAULT 0,
	`variance_percentage` real DEFAULT 0,
	`forecast_amount` real,
	`notes` text,
	`status` text DEFAULT 'active'
);
--> statement-breakpoint
CREATE TABLE `budgets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`budget_code` text NOT NULL,
	`budget_name` text NOT NULL,
	`fiscal_year` integer NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`budget_type` text NOT NULL,
	`total_budget` real NOT NULL,
	`allocated_budget` real DEFAULT 0,
	`used_budget` real DEFAULT 0,
	`remaining_budget` real NOT NULL,
	`status` text DEFAULT 'draft',
	`approved_by` integer,
	`approved_at` text,
	`created_by` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `cash_flow` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`flow_date` text NOT NULL,
	`flow_type` text NOT NULL,
	`flow_category` text NOT NULL,
	`flow_sub_category` text,
	`direction` text NOT NULL,
	`amount` real NOT NULL,
	`payment_method_id` integer NOT NULL,
	`account_code` text NOT NULL,
	`reference_type` text,
	`reference_id` integer,
	`reference_code` text,
	`description` text NOT NULL,
	`notes` text,
	`fiscal_year` integer NOT NULL,
	`fiscal_month` integer NOT NULL,
	`fiscal_week` integer NOT NULL,
	`status` text DEFAULT 'actual',
	`created_by` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE `chart_of_accounts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_code` text NOT NULL,
	`account_name` text NOT NULL,
	`account_name_en` text,
	`parent_account_code` text,
	`level` integer NOT NULL,
	`account_type` text NOT NULL,
	`account_category` text NOT NULL,
	`account_sub_category` text,
	`normal_balance` text NOT NULL,
	`is_active` integer DEFAULT 1,
	`is_system_account` integer DEFAULT 0,
	`allow_direct_posting` integer DEFAULT 1,
	`require_cost_center` integer DEFAULT 0,
	`require_project` integer DEFAULT 0,
	`opening_balance` real DEFAULT 0,
	`current_balance` real DEFAULT 0,
	`description` text,
	`notes` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `cost_centers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`center_code` text NOT NULL,
	`center_name` text NOT NULL,
	`parent_center_code` text,
	`level` integer NOT NULL,
	`center_type` text NOT NULL,
	`manager_id` integer,
	`allocated_budget` real DEFAULT 0,
	`used_budget` real DEFAULT 0,
	`is_active` integer DEFAULT 1,
	`description` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `financial_audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` integer NOT NULL,
	`old_values` text,
	`new_values` text,
	`user_id` integer NOT NULL,
	`user_name` text NOT NULL,
	`user_role` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`timestamp` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE `financial_reports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`report_code` text NOT NULL,
	`report_name` text NOT NULL,
	`report_type` text NOT NULL,
	`period_type` text NOT NULL,
	`from_date` text NOT NULL,
	`to_date` text NOT NULL,
	`report_data` text NOT NULL,
	`status` text DEFAULT 'generated',
	`reviewed_by` integer,
	`reviewed_at` text,
	`review_notes` text,
	`approved_by` integer,
	`approved_at` text,
	`exported_formats` text,
	`generated_by` integer,
	`generated_at` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE `general_ledger` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entry_code` text NOT NULL,
	`entry_date` text NOT NULL,
	`entry_type` text NOT NULL,
	`account_type` text NOT NULL,
	`account_category` text NOT NULL,
	`account_name` text NOT NULL,
	`account_code` text NOT NULL,
	`debit` real DEFAULT 0,
	`credit` real DEFAULT 0,
	`balance` real NOT NULL,
	`reference_type` text,
	`reference_id` integer,
	`reference_code` text,
	`description` text NOT NULL,
	`notes` text,
	`payment_method_id` integer,
	`customer_id` integer,
	`partner_id` integer,
	`employee_id` integer,
	`status` text DEFAULT 'posted',
	`is_reconciled` integer DEFAULT 0,
	`reconciled_date` text,
	`reconciled_by` integer,
	`created_by` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_by` integer,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`journal_code` text NOT NULL,
	`entry_date` text NOT NULL,
	`journal_type` text NOT NULL,
	`total_debit` real NOT NULL,
	`total_credit` real NOT NULL,
	`description` text NOT NULL,
	`notes` text,
	`reference_number` text,
	`attachments` text,
	`status` text DEFAULT 'draft',
	`approved_by` integer,
	`approved_at` text,
	`fiscal_year` integer NOT NULL,
	`fiscal_month` integer NOT NULL,
	`created_by` integer,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_by` integer,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `journal_entry_lines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`journal_entry_id` integer NOT NULL,
	`account_code` text NOT NULL,
	`account_name` text NOT NULL,
	`debit` real DEFAULT 0,
	`credit` real DEFAULT 0,
	`description` text,
	`cost_center` text,
	`project` text,
	`reference_type` text,
	`reference_id` integer,
	`line_number` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `taxes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tax_code` text NOT NULL,
	`tax_name` text NOT NULL,
	`tax_rate` real NOT NULL,
	`tax_type` text NOT NULL,
	`tax_account_code` text NOT NULL,
	`applicable_on` text NOT NULL,
	`is_active` integer DEFAULT 1,
	`effective_from` text NOT NULL,
	`effective_to` text,
	`description` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	`updated_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `employees_code_unique` ON `employees` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_code_unique` ON `users` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `roles_name_unique` ON `roles` (`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `customers_customer_code_unique` ON `customers` (`customer_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `partners_partner_code_unique` ON `partners` (`partner_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `buses_bus_code_unique` ON `buses` (`bus_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `packages_package_code_unique` ON `packages` (`package_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_booking_code_unique` ON `bookings` (`booking_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `petty_cash_txn_code_unique` ON `petty_cash` (`txn_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `settings_key_unique` ON `settings` (`key`);--> statement-breakpoint
CREATE UNIQUE INDEX `license_system_hardware_id_unique` ON `license_system` (`hardware_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `license_system_license_key_unique` ON `license_system` (`license_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `account_transactions_transaction_code_unique` ON `account_transactions` (`transaction_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `booking_cancellations_cancellation_code_unique` ON `booking_cancellations` (`cancellation_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `bus_seat_reservations_bus_trip_id_seat_number_unique` ON `bus_seat_reservations` (`bus_trip_id`,`seat_number`);--> statement-breakpoint
CREATE UNIQUE INDEX `bank_statements_statement_code_unique` ON `bank_statements` (`statement_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `budgets_budget_code_unique` ON `budgets` (`budget_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `chart_of_accounts_account_code_unique` ON `chart_of_accounts` (`account_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `cost_centers_center_code_unique` ON `cost_centers` (`center_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `financial_reports_report_code_unique` ON `financial_reports` (`report_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `general_ledger_entry_code_unique` ON `general_ledger` (`entry_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `journal_entries_journal_code_unique` ON `journal_entries` (`journal_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `taxes_tax_code_unique` ON `taxes` (`tax_code`);