DROP INDEX `member_user_id_unique`;--> statement-breakpoint
CREATE INDEX `member_user_id_index` ON `member` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `member_household_id_user_id_unique` ON `member` (`household_id`,`user_id`);