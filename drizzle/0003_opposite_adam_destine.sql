CREATE TABLE `citizens` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`address` text NOT NULL,
	`source` text NOT NULL,
	`persona_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `citizens_persona_source_idx` ON `citizens` (`persona_id`,`source`);--> statement-breakpoint
ALTER TABLE `submissions` ADD `citizen_id` text REFERENCES citizens(id);