-- Migración 002: tabla client_progress (seguimiento de peso).
-- Ejecutar una vez en phpMyAdmin si la BD no tenía esta tabla.
-- Si los INSERT fallan por duplicados, omitir el bloque INSERT o borrar esas filas.

CREATE TABLE IF NOT EXISTS `client_progress` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` INT UNSIGNED NOT NULL,
  `measured_at` DATE NOT NULL,
  `weight_kg` DECIMAL(5,2) NOT NULL,
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_client_measured` (`client_id`, `measured_at`),
  CONSTRAINT `fk_progress_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `client_progress` (`client_id`, `measured_at`, `weight_kg`, `notes`) VALUES
(1, '2025-10-01', 69.50, 'Registro inicial'),
(1, '2025-11-01', 68.20, NULL),
(1, '2025-12-01', 67.00, NULL),
(1, '2026-01-15', 66.40, NULL),
(1, '2026-02-01', 65.80, NULL),
(2, '2025-11-10', 82.00, 'Inicio plan'),
(2, '2026-01-10', 80.50, NULL);
