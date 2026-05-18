-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: May 18, 2026 at 12:44 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `medicine_shop`
--

-- --------------------------------------------------------

--
-- Table structure for table `cart`
--

CREATE TABLE `cart` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `medicine_id` int(11) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `added_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `category_type` enum('liquid','solid') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`, `category_type`, `created_at`) VALUES
(1, 'Tablet', 'solid', '2026-05-18 10:11:06'),
(2, 'Capsule', 'solid', '2026-05-18 10:11:06'),
(3, 'Syrup', 'liquid', '2026-05-18 10:11:06'),
(4, 'Drops', 'liquid', '2026-05-18 10:11:06'),
(5, 'Powder', 'solid', '2026-05-18 10:11:06'),
(6, 'Ointment', 'solid', '2026-05-18 10:11:06'),
(7, 'Antiseptic Solution', 'liquid', '2026-05-18 10:11:06'),
(8, 'Inhaler', 'solid', '2026-05-18 10:11:06');

-- --------------------------------------------------------

--
-- Table structure for table `medicines`
--

CREATE TABLE `medicines` (
  `id` int(11) NOT NULL,
  `name` varchar(150) NOT NULL,
  `category_id` int(11) DEFAULT NULL,
  `vendor_name` varchar(100) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `availability` int(11) NOT NULL DEFAULT 0,
  `description` text DEFAULT NULL,
  `image_path` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `medicines`
--

INSERT INTO `medicines` (`id`, `name`, `category_id`, `vendor_name`, `price`, `availability`, `description`, `image_path`, `created_at`) VALUES
(1, 'Napa 500mg', 1, 'Beximco Pharma', 2.00, 200, 'Used for fever and pain relief.', NULL, '2026-05-18 10:11:06'),
(2, 'Napa Extra', 1, 'Beximco Pharma', 3.00, 150, 'Used for headache and fever.', NULL, '2026-05-18 10:11:06'),
(3, 'Seclo 20mg Capsule', 2, 'Square Pharma', 8.00, 120, 'Used for gastric acidity.', NULL, '2026-05-18 10:11:06'),
(4, 'Histacin Syrup', 3, 'Square Pharma', 85.00, 50, 'Used for allergy symptoms.', NULL, '2026-05-18 10:11:06'),
(5, 'ORS Saline', 5, 'SMC', 6.00, 300, 'Oral rehydration saline powder.', NULL, '2026-05-18 10:11:06'),
(6, 'Fungidal Ointment', 6, 'Square Pharma', 55.00, 45, 'Ointment for skin infection.', NULL, '2026-05-18 10:11:06'),
(7, 'Savlon Antiseptic', 7, 'ACI Limited', 65.00, 60, 'Antiseptic liquid solution.', NULL, '2026-05-18 10:11:06'),
(8, 'Salbutamol Inhaler', 8, 'Square Pharma', 250.00, 35, 'Inhaler medicine for breathing support.', NULL, '2026-05-18 10:11:06');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `shipping_address` text NOT NULL,
  `status` enum('pending','accepted','rejected','delivered') NOT NULL DEFAULT 'pending',
  `payment_method` varchar(50) DEFAULT NULL,
  `order_date` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `user_id`, `total_amount`, `shipping_address`, `status`, `payment_method`, `order_date`) VALUES
(1, 2, 105.00, 'Mirpur-10, Dhaka', 'delivered', 'Cash on Delivery', '2026-05-18 10:11:06'),
(2, 3, 66.00, 'Dhanmondi, Dhaka', 'accepted', 'Bkash', '2026-05-18 10:11:06'),
(3, 4, 205.00, 'Uttara, Dhaka', 'pending', 'Nagad', '2026-05-18 10:11:06'),
(4, 5, 50.00, 'Banani, Dhaka', 'pending', 'Cash on Delivery', '2026-05-18 10:11:06');

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `medicine_id` int(11) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `order_id`, `medicine_id`, `quantity`, `unit_price`) VALUES
(1, 1, 1, 10, 2.00),
(2, 1, 4, 1, 85.00),
(3, 2, 3, 8, 8.00),
(4, 2, 1, 1, 2.00),
(5, 3, 4, 2, 85.00),
(6, 3, 3, 5, 7.00),
(7, 4, 1, 25, 2.00);

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_method` varchar(50) DEFAULT NULL,
  `transaction_id` varchar(100) DEFAULT NULL,
  `payment_date` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `order_id`, `amount`, `payment_method`, `transaction_id`, `payment_date`) VALUES
(1, 1, 105.00, 'Cash on Delivery', 'COD001', '2026-05-18 10:11:06'),
(2, 2, 66.00, 'Bkash', 'BKASH002', '2026-05-18 10:11:06'),
(3, 3, 205.00, 'Nagad', 'NAGAD003', '2026-05-18 10:11:06'),
(4, 4, 50.00, 'Cash on Delivery', 'COD004', '2026-05-18 10:11:06');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','customer') NOT NULL DEFAULT 'customer',
  `profile_picture` varchar(255) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `profile_picture`, `address`, `phone`, `created_at`) VALUES
(1, 'Admin', 'admin@gmail.com', '$2y$12$JMcqzILRWkFxwFc99EWxu.NXkF22/xwFqacSkOFbjjTXWd.eiYs4O', 'admin', NULL, 'Dhaka', '01700000000', '2026-05-18 10:11:06'),
(2, 'Ayra', 'ayra1234@gmail.com', '$2y$12$JMcqzILRWkFxwFc99EWxu.NXkF22/xwFqacSkOFbjjTXWd.eiYs4O', 'customer', NULL, 'Mirpur-10, Dhaka', '01711157110', '2026-05-18 10:11:06'),
(3, 'Kaiser', 'kaiser@gmail.com', '$2y$12$JMcqzILRWkFxwFc99EWxu.NXkF22/xwFqacSkOFbjjTXWd.eiYs4O', 'customer', NULL, 'Dhanmondi, Dhaka', '01850122222', '2026-05-18 10:11:06'),
(4, 'Nusrat Jahan', 'nusrat@gmail.com', '$2y$12$JMcqzILRWkFxwFc99EWxu.NXkF22/xwFqacSkOFbjjTXWd.eiYs4O', 'customer', NULL, 'Uttara, Dhaka', '01933333333', '2026-05-18 10:11:06'),
(5, 'Sabrina', 'sabrina@gmail.com', '$2y$12$JMcqzILRWkFxwFc99EWxu.NXkF22/xwFqacSkOFbjjTXWd.eiYs4O', 'customer', NULL, 'Banani, Dhaka', '01646744440', '2026-05-18 10:11:06');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `cart`
--
ALTER TABLE `cart`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `medicine_id` (`medicine_id`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `medicines`
--
ALTER TABLE `medicines`
  ADD PRIMARY KEY (`id`),
  ADD KEY `category_id` (`category_id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`),
  ADD KEY `medicine_id` (`medicine_id`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `cart`
--
ALTER TABLE `cart`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `medicines`
--
ALTER TABLE `medicines`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `cart`
--
ALTER TABLE `cart`
  ADD CONSTRAINT `cart_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `cart_ibfk_2` FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `medicines`
--
ALTER TABLE `medicines`
  ADD CONSTRAINT `medicines_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
