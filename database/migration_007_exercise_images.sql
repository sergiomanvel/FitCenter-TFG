-- Migración 007: image_url opcional en client_exercises.
-- Ejecutar una vez en phpMyAdmin si la tabla ya existía sin esta columna.
-- Misma idea que en recetas: VARCHAR(500), NULL por defecto.

ALTER TABLE `client_exercises`
  ADD COLUMN `image_url` VARCHAR(500) DEFAULT NULL AFTER `muscle_group`;
