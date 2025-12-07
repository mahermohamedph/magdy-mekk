ALTER TABLE `pilgrim_bookings` DROP COLUMN `emergency_contact_relation`;--> statement-breakpoint
ALTER TABLE `pilgrim_bookings` DROP COLUMN `medications`;--> statement-breakpoint
ALTER TABLE `pilgrim_bookings` DROP COLUMN `cancellation_reason`;--> statement-breakpoint
ALTER TABLE `pilgrim_bookings` DROP COLUMN `needs_special_meals`;--> statement-breakpoint
ALTER TABLE `pilgrim_payments` DROP COLUMN `payment_method`;--> statement-breakpoint
ALTER TABLE `pilgrimage_groups` DROP COLUMN `room_types`;--> statement-breakpoint
ALTER TABLE `pilgrimage_suppliers` DROP COLUMN `website`;--> statement-breakpoint
ALTER TABLE `pilgrimage_suppliers` DROP COLUMN `license_expiry`;--> statement-breakpoint
ALTER TABLE `pilgrimage_suppliers` DROP COLUMN `rating`;--> statement-breakpoint
ALTER TABLE `rooms` DROP COLUMN `has_window`;--> statement-breakpoint
ALTER TABLE `rooms` DROP COLUMN `has_bathroom`;--> statement-breakpoint
ALTER TABLE `supplier_transactions` DROP COLUMN `transaction_code`;--> statement-breakpoint
ALTER TABLE `visa_applications` DROP COLUMN `supplier_reference`;--> statement-breakpoint
ALTER TABLE `visa_applications` DROP COLUMN `rejection_reason`;--> statement-breakpoint
ALTER TABLE `visa_applications` DROP COLUMN `documents_submitted`;--> statement-breakpoint
ALTER TABLE `visa_applications` DROP COLUMN `documents_checked`;