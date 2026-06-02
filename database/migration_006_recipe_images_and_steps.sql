-- Migración 006: image_url y preparation_steps en client_recipes.
-- Ejecutar una vez en phpMyAdmin si la tabla ya existía sin estas columnas.
-- image_url: URL o ruta relativa opcional.
-- preparation_steps: pasos opcionales (un paso por línea).
-- En la API/BD: snake_case (image_url, preparation_steps); el frontend mapea al enviar JSON.

ALTER TABLE `client_recipes`
  ADD COLUMN `image_url` VARCHAR(500) DEFAULT NULL AFTER `meal_type`,
  ADD COLUMN `preparation_steps` TEXT DEFAULT NULL AFTER `ingredients`;
