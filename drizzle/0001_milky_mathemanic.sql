PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_authority_matches` (
	`id` text PRIMARY KEY NOT NULL,
	`journey_id` text,
	`match_result_json` text NOT NULL,
	`selected_authority_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`journey_id`) REFERENCES `journeys`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_authority_matches`("id", "journey_id", "match_result_json", "selected_authority_id", "created_at") SELECT "id", "journey_id", "match_result_json", "selected_authority_id", "created_at" FROM `authority_matches`;--> statement-breakpoint
DROP TABLE `authority_matches`;--> statement-breakpoint
ALTER TABLE `__new_authority_matches` RENAME TO `authority_matches`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_generated_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`journey_id` text,
	`request_json` text NOT NULL,
	`validation_json` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`journey_id`) REFERENCES `journeys`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_generated_requests`("id", "journey_id", "request_json", "validation_json", "created_at") SELECT "id", "journey_id", "request_json", "validation_json", "created_at" FROM `generated_requests`;--> statement-breakpoint
DROP TABLE `generated_requests`;--> statement-breakpoint
ALTER TABLE `__new_generated_requests` RENAME TO `generated_requests`;--> statement-breakpoint
CREATE TABLE `__new_submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`journey_id` text,
	`authority_id` text NOT NULL,
	`questions_json` text NOT NULL,
	`registration_number` text NOT NULL,
	`simulated` integer DEFAULT true NOT NULL,
	`submitted_at` integer NOT NULL,
	FOREIGN KEY (`journey_id`) REFERENCES `journeys`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_submissions`("id", "journey_id", "authority_id", "questions_json", "registration_number", "simulated", "submitted_at") SELECT "id", "journey_id", "authority_id", "questions_json", "registration_number", "simulated", "submitted_at" FROM `submissions`;--> statement-breakpoint
DROP TABLE `submissions`;--> statement-breakpoint
ALTER TABLE `__new_submissions` RENAME TO `submissions`;