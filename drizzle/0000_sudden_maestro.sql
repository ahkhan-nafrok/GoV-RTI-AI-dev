CREATE TABLE `authority_matches` (
	`id` text PRIMARY KEY NOT NULL,
	`journey_id` text NOT NULL,
	`match_result_json` text NOT NULL,
	`selected_authority_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`journey_id`) REFERENCES `journeys`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `generated_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`journey_id` text NOT NULL,
	`request_json` text NOT NULL,
	`validation_json` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`journey_id`) REFERENCES `journeys`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `journeys` (
	`id` text PRIMARY KEY NOT NULL,
	`raw_problem` text NOT NULL,
	`suitability_json` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `official_responses` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`raw_text` text NOT NULL,
	`analysis_json` text,
	`next_action_json` text,
	`received_at` integer NOT NULL,
	FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `status_events` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`official_status` text NOT NULL,
	`official_status_raw` text NOT NULL,
	`interpretation_json` text,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`journey_id` text NOT NULL,
	`authority_id` text NOT NULL,
	`questions_json` text NOT NULL,
	`registration_number` text NOT NULL,
	`simulated` integer DEFAULT true NOT NULL,
	`submitted_at` integer NOT NULL,
	FOREIGN KEY (`journey_id`) REFERENCES `journeys`(`id`) ON UPDATE no action ON DELETE no action
);
