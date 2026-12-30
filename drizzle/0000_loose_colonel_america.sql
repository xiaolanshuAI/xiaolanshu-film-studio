CREATE TABLE `presence` (
	`id` text PRIMARY KEY NOT NULL,
	`seen` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `studio` (
	`id` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`data` text NOT NULL
);
