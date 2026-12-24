CREATE TABLE `payments` (
	`id` varchar(60) NOT NULL,
	`order_id` int NOT NULL,
	`status` varchar(20) NOT NULL,
	`method` varchar(30) NOT NULL,
	`detail` varchar(190) NOT NULL DEFAULT '',
	`amount` int NOT NULL,
	`fee` int,
	`refunded` int NOT NULL DEFAULT 0,
	`error` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `source` varchar(10) DEFAULT 'site' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `category` varchar(80) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `author` varchar(120) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `products` mediumtext;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `payments_order` ON `payments` (`order_id`);