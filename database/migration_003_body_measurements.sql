-- Migración 003: medidas corporales en client_progress.
-- Ejecutar una vez en phpMyAdmin si la tabla ya existía sin estas columnas.
-- Campos opcionales (NULL), centímetros con un decimal.

ALTER TABLE `client_progress`
  ADD COLUMN `upper_arm_cm` DECIMAL(5,1) DEFAULT NULL AFTER `notes`,
  ADD COLUMN `chest_cm`     DECIMAL(5,1) DEFAULT NULL AFTER `upper_arm_cm`,
  ADD COLUMN `stomach_cm`   DECIMAL(5,1) DEFAULT NULL AFTER `chest_cm`,
  ADD COLUMN `waist_cm`     DECIMAL(5,1) DEFAULT NULL AFTER `stomach_cm`,
  ADD COLUMN `hip_cm`       DECIMAL(5,1) DEFAULT NULL AFTER `waist_cm`,
  ADD COLUMN `glute_cm`     DECIMAL(5,1) DEFAULT NULL AFTER `hip_cm`,
  ADD COLUMN `thigh_cm`     DECIMAL(5,1) DEFAULT NULL AFTER `glute_cm`;
