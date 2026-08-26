CREATE TABLE `express_journeys` (
	`id` text PRIMARY KEY NOT NULL,
	`authority_id` text NOT NULL,
	`questions_json` text NOT NULL,
	`stage` text DEFAULT 'draft' NOT NULL,
	`authority_fit_json` text,
	`overridden` integer DEFAULT false NOT NULL,
	`registration_number` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`submitted_at` integer
);
