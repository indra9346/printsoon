CREATE TABLE `cart_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cart` varchar(64) NOT NULL,
	`product_id` int NOT NULL,
	`attrs` mediumtext NOT NULL,
	`sizes` mediumtext,
	`qty` int NOT NULL,
	`file_id` varchar(40),
	`voice_id` varchar(40),
	`note` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cart_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(160) NOT NULL,
	`parent_id` int,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `categories_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `coupons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(40) NOT NULL,
	`type` varchar(10) NOT NULL,
	`value` int NOT NULL,
	`min_total` int NOT NULL DEFAULT 0,
	`first_order_only` boolean NOT NULL DEFAULT false,
	`show_in_banner` boolean NOT NULL DEFAULT false,
	`active` boolean NOT NULL DEFAULT true,
	`expires` date,
	CONSTRAINT `coupons_id` PRIMARY KEY(`id`),
	CONSTRAINT `coupons_code` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `files` (
	`id` varchar(40) NOT NULL,
	`name` varchar(200) NOT NULL,
	`mime` varchar(100) NOT NULL,
	`size` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `files_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `menu` (
	`id` int AUTO_INCREMENT NOT NULL,
	`label` varchar(120) NOT NULL,
	`slug` varchar(160) NOT NULL,
	`items` mediumtext NOT NULL,
	CONSTRAINT `menu_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`kind` varchar(10) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(190) NOT NULL,
	`phone` varchar(20),
	`product` varchar(255),
	`body` text NOT NULL,
	`file_id` varchar(40),
	`done` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`product_id` int,
	`name` varchar(255) NOT NULL,
	`image` varchar(255),
	`attrs` mediumtext NOT NULL,
	`sizes` mediumtext,
	`qty` int NOT NULL,
	`unit` int NOT NULL,
	`total` int NOT NULL,
	`file_id` varchar(40),
	`voice_id` varchar(40),
	`note` text,
	CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`number` varchar(20) NOT NULL,
	`token` varchar(64) NOT NULL,
	`user_id` int,
	`email` varchar(190) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`address` mediumtext NOT NULL,
	`subtotal` int NOT NULL,
	`discount` int NOT NULL DEFAULT 0,
	`shipping` int NOT NULL,
	`total` int NOT NULL,
	`coupon` varchar(40),
	`method` varchar(10) NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'awaiting_payment',
	`paid` boolean NOT NULL DEFAULT false,
	`razorpay_order` varchar(60),
	`razorpay_payment` varchar(60),
	`tracking` varchar(255),
	`note` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_number` UNIQUE(`number`),
	CONSTRAINT `orders_token` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `pages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(160) NOT NULL,
	`title` varchar(200) NOT NULL,
	`body` mediumtext NOT NULL,
	`products` mediumtext,
	CONSTRAINT `pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `pages_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(190) NOT NULL,
	`title` varchar(255) NOT NULL,
	`excerpt` text NOT NULL,
	`body` mediumtext NOT NULL,
	`image` varchar(255),
	`date` date NOT NULL,
	`published` boolean NOT NULL DEFAULT true,
	CONSTRAINT `posts_id` PRIMARY KEY(`id`),
	CONSTRAINT `posts_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `product_categories` (
	`product_id` int NOT NULL,
	`category_id` int NOT NULL,
	CONSTRAINT `product_categories_product_id_category_id_pk` PRIMARY KEY(`product_id`,`category_id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`slug` varchar(190) NOT NULL,
	`short` text NOT NULL,
	`description` mediumtext NOT NULL,
	`mode` varchar(10) NOT NULL,
	`price` int,
	`regular` int,
	`min_qty` int NOT NULL DEFAULT 1,
	`size_option` varchar(80),
	`options` mediumtext NOT NULL,
	`images` mediumtext NOT NULL,
	`in_stock` boolean NOT NULL DEFAULT true,
	`published` boolean NOT NULL DEFAULT true,
	`best_seller` int NOT NULL DEFAULT 0,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`name` varchar(80) NOT NULL,
	`rating` int NOT NULL,
	`body` text NOT NULL,
	`verified` boolean NOT NULL DEFAULT false,
	`approved` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`hash` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`kind` varchar(10) NOT NULL DEFAULT 'login',
	`expires_at` timestamp NOT NULL,
	CONSTRAINT `sessions_hash` PRIMARY KEY(`hash`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`name` varchar(60) NOT NULL,
	`value` mediumtext NOT NULL,
	CONSTRAINT `settings_name` PRIMARY KEY(`name`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(190) NOT NULL,
	`name` varchar(120) NOT NULL,
	`phone` varchar(20),
	`password` varchar(255) NOT NULL,
	`role` varchar(10) NOT NULL DEFAULT 'customer',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `variations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`attrs` mediumtext NOT NULL,
	`price` int NOT NULL,
	`regular` int NOT NULL,
	CONSTRAINT `variations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `product_categories` ADD CONSTRAINT `product_categories_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `product_categories` ADD CONSTRAINT `product_categories_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `variations` ADD CONSTRAINT `variations_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `cart_items_cart` ON `cart_items` (`cart`);--> statement-breakpoint
CREATE INDEX `order_items_order` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE INDEX `orders_user` ON `orders` (`user_id`);--> statement-breakpoint
CREATE INDEX `orders_rzp` ON `orders` (`razorpay_order`);--> statement-breakpoint
CREATE INDEX `reviews_product` ON `reviews` (`product_id`);--> statement-breakpoint
CREATE INDEX `variations_product` ON `variations` (`product_id`);