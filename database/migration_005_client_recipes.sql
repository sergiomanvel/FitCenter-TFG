-- Migración 005: tabla client_recipes (recetas por cliente).
-- Ejecutar una vez en phpMyAdmin si la BD no tenía esta tabla.

CREATE TABLE IF NOT EXISTS `client_recipes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `meal_type` VARCHAR(40) NOT NULL,
  `description` VARCHAR(800) NOT NULL,
  `ingredients` VARCHAR(1500) NOT NULL,
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_recipe_client` (`client_id`),
  CONSTRAINT `fk_recipe_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
