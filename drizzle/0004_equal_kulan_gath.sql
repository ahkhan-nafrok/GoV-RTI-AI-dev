ALTER TABLE `express_journeys` ADD `citizen_id` text REFERENCES citizens(id);--> statement-breakpoint
ALTER TABLE `express_journeys` ADD `applicant_name` text;--> statement-breakpoint
ALTER TABLE `express_journeys` ADD `applicant_address` text;--> statement-breakpoint
ALTER TABLE `express_journeys` ADD `is_bpl` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `express_journeys` ADD `file_names_json` text;--> statement-breakpoint
ALTER TABLE `express_journeys` ADD `submission_id` text REFERENCES submissions(id);