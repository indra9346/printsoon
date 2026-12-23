ALTER TABLE `coupons` ADD `wp_id` int;--> statement-breakpoint
ALTER TABLE `coupons` ADD `wp_snap` varchar(255);--> statement-breakpoint
ALTER TABLE `coupons` ADD `wp_due` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `wp_order_id` int;--> statement-breakpoint
ALTER TABLE `orders` ADD `wp_status` varchar(40);--> statement-breakpoint
ALTER TABLE `orders` ADD `wp_tried` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `wp_due` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `push_due` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `variations` ADD `wp_id` int;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_wp` UNIQUE(`wp_order_id`);