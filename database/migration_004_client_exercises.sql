-- Migración 004: tabla client_exercises (ejercicios por cliente).
-- Ejecutar una vez en phpMyAdmin si la BD no tenía esta tabla.

CREATE TABLE IF NOT EXISTS `client_exercises` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `muscle_group` VARCHAR(80) NOT NULL,
  `series_count` SMALLINT UNSIGNED NOT NULL,
  `reps` SMALLINT UNSIGNED NOT NULL,
  `rest_seconds` SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_exercise_client` (`client_id`),
  CONSTRAINT `fk_exercise_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
