ALTER TABLE `products` ADD `wp_id` int;--> statement-breakpoint
ALTER TABLE `products` ADD `wp_hash` varchar(64);--> statement-breakpoint
ALTER TABLE `products` ADD `follow_wp` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD CONSTRAINT `products_wp` UNIQUE(`wp_id`);