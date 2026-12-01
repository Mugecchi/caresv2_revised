-- CARES v2.0 Production-Compatible Baseline Migration
-- Mirrors the exact 6 in-scope production MySQL tables from database_reference.txt.
-- Uses CREATE TABLE IF NOT EXISTS for safety. Never alters or drops legacy tables.

CREATE TABLE IF NOT EXISTS `ordinances` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `title` TEXT NULL,
  `number` VARCHAR(50) NULL,
  `date_issued` VARCHAR(255) NULL,
  `details` TEXT NULL,
  `date_effectivity` VARCHAR(255) NULL,
  `status` VARCHAR(50) NULL,
  `related_ordinances` TEXT NULL,
  `file_path` VARCHAR(255) NULL,
  `document_type` VARCHAR(50) NULL,
  `is_deleted` BOOLEAN NOT NULL DEFAULT false,
  `sponsor` VARCHAR(255) NULL,
  `download_count` INT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documentation_reports` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `ordinance_id` INT NULL,
  `related_documents` TEXT NULL,
  `filepath` TEXT NULL,
  PRIMARY KEY (`id`),
  INDEX `ordinance_id` (`ordinance_id`),
  CONSTRAINT `documentation_reports_ibfk_1`
    FOREIGN KEY (`ordinance_id`) REFERENCES `ordinances` (`id`)
    ON DELETE CASCADE
    ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NULL,
  `user_firstname` VARCHAR(250) NOT NULL,
  `user_middlename` VARCHAR(250) NOT NULL,
  `user_lastname` VARCHAR(250) NOT NULL,
  `user_office` VARCHAR(250) NOT NULL,
  `user_email` VARCHAR(250) NOT NULL,
  `user_image` VARCHAR(250) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `records_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NULL,
  `ordinance_id` INT NULL,
  `action` TEXT NULL,
  `timestamp` DATETIME(0) NULL,
  `deleted_at` DATETIME(0) NULL,
  PRIMARY KEY (`id`),
  INDEX `records_logs_ibfk_2` (`ordinance_id`),
  INDEX `user_id` (`user_id`),
  CONSTRAINT `records_logs_ibfk_1`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `records_logs_ibfk_2`
    FOREIGN KEY (`ordinance_id`) REFERENCES `ordinances` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sponsor` (
  `sponsor_id` INT NOT NULL AUTO_INCREMENT,
  `sponsor_name` VARCHAR(255) NOT NULL,
  `is_active` BOOLEAN NULL DEFAULT true,
  `title` VARCHAR(255) NULL,
  PRIMARY KEY (`sponsor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `viewers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `timestamp` DATETIME(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
