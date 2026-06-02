-- Esquema inicial FITCENTER (fase 1).
-- users (login), trainers y clients (1 user por trainer/cliente; N clientes por entrenador).

-- users: email único, password_hash bcrypt, rol admin/trainer/client
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'trainer', 'client') NOT NULL DEFAULT 'client',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- id autoincremental; email único.

-- trainers: una fila por entrenador, enlazada a users
CREATE TABLE IF NOT EXISTS `trainers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_id` (`user_id`),
  CONSTRAINT `fk_trainers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- FK a users; CASCADE borra trainer si se borra el user.

-- clients: user_id para login, trainer_id para asignación
CREATE TABLE IF NOT EXISTS `clients` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `trainer_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_id` (`user_id`),
  KEY `idx_trainer_id` (`trainer_id`),
  CONSTRAINT `fk_clients_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_clients_trainer` FOREIGN KEY (`trainer_id`) REFERENCES `trainers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- FK a users y trainers; CASCADE al borrar cliente o entrenador.

-- Peso y medidas corporales (histórico para gráficas)
CREATE TABLE IF NOT EXISTS `client_progress` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` INT UNSIGNED NOT NULL,
  `measured_at` DATE NOT NULL,
  `weight_kg` DECIMAL(5,2) NOT NULL,
  `notes` VARCHAR(500) DEFAULT NULL,
  `upper_arm_cm` DECIMAL(5,1) DEFAULT NULL,
  `chest_cm`     DECIMAL(5,1) DEFAULT NULL,
  `stomach_cm`   DECIMAL(5,1) DEFAULT NULL,
  `waist_cm`     DECIMAL(5,1) DEFAULT NULL,
  `hip_cm`       DECIMAL(5,1) DEFAULT NULL,
  `glute_cm`     DECIMAL(5,1) DEFAULT NULL,
  `thigh_cm`     DECIMAL(5,1) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_client_measured` (`client_id`, `measured_at`),
  CONSTRAINT `fk_progress_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ejercicios asignados a cada cliente (los gestiona su entrenador).
CREATE TABLE IF NOT EXISTS `client_exercises` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `muscle_group` VARCHAR(80) NOT NULL,
  `image_url` VARCHAR(500) DEFAULT NULL,
  `series_count` SMALLINT UNSIGNED NOT NULL,
  `reps` SMALLINT UNSIGNED NOT NULL,
  `rest_seconds` SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_exercise_client` (`client_id`),
  CONSTRAINT `fk_exercise_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Ejercicio por cliente (sin biblioteca global). image_url opcional.

-- Recetas asignadas a cada cliente (las gestiona su entrenador).
CREATE TABLE IF NOT EXISTS `client_recipes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `meal_type` VARCHAR(40) NOT NULL,
  `image_url` VARCHAR(500) DEFAULT NULL,
  `description` VARCHAR(800) NOT NULL,
  `ingredients` VARCHAR(1500) NOT NULL,
  `preparation_steps` TEXT DEFAULT NULL,
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_recipe_client` (`client_id`),
  CONSTRAINT `fk_recipe_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Receta por cliente (sin biblioteca global). image_url y preparation_steps opcionales.

-- Seed demo. Contraseña de todos: "password" (mismo hash bcrypt).

INSERT INTO `users` (`email`, `password_hash`, `role`) VALUES
('admin@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin'),
('entrenador1@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer'),
('cliente1@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client'),
('cliente2@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client');

-- Entrenador demo (user_id 2)
INSERT INTO `trainers` (`user_id`, `name`, `phone`) VALUES
(2, 'Sergio Entrenador', '+34 669 692 243');

-- Dos clientes del trainer 1
INSERT INTO `clients` (`user_id`, `trainer_id`, `name`, `phone`) VALUES
(3, 1, 'Ana Cliente', '+34 669 693 243'),
(4, 1, 'Luis Cliente', '+34 600 555 666');

-- Histórico de peso de ejemplo (client_id 1 = Ana, 2 = Luis)
INSERT INTO `client_progress` (`client_id`, `measured_at`, `weight_kg`, `notes`) VALUES
(1, '2025-10-01', 69.50, 'Registro inicial'),
(1, '2025-11-01', 68.20, NULL),
(1, '2025-12-01', 67.00, NULL),
(1, '2026-01-15', 66.40, NULL),
(1, '2026-02-01', 65.80, NULL),
(2, '2025-11-10', 82.00, 'Inicio plan'),
(2, '2026-01-10', 80.50, NULL);

-- Ejercicios demo (image_url opcional)
INSERT INTO `client_exercises`
  (`client_id`, `name`, `muscle_group`, `image_url`, `series_count`, `reps`, `rest_seconds`, `notes`)
VALUES
(1, 'Sentadilla', 'Piernas',
 'https://picsum.photos/seed/sentadilla/400/400',
 4, 10, 90, 'Bajar controlando, espalda recta'),
(1, 'Press banca', 'Pecho',
 'https://picsum.photos/seed/pressbanca/400/400',
 4, 8, 120, NULL),
(2, 'Peso muerto', 'Espalda',
 NULL,
 3, 6, 120, 'Activar core antes de cada serie');

-- Recetas demo (pasos en preparation_steps, un paso por línea con \n)
INSERT INTO `client_recipes`
  (`client_id`, `name`, `meal_type`, `image_url`, `description`, `ingredients`, `preparation_steps`, `notes`)
VALUES
(1, 'Avena con frutos rojos', 'Desayuno',
 'https://picsum.photos/seed/avena/800/450',
 'Mezcla la avena con la leche caliente, añade los frutos rojos y la miel por encima.',
 '60g de avena; 250ml de leche; 80g de frutos rojos; 1 cucharadita de miel',
 'Calienta la leche en un cazo a fuego medio.\nAñade la avena y cocina 3 minutos removiendo.\nSirve en un bol y reparte los frutos rojos por encima.\nTermina con una cucharadita de miel.',
 'Ideal antes de entrenar'),
(1, 'Pollo al horno con verduras', 'Comida',
 'https://picsum.photos/seed/pollo/800/450',
 'Hornea el pollo con sal, pimienta y aceite de oliva. Acompaña con verduras asadas.',
 '200g de pechuga de pollo; 150g de calabacín; 100g de pimiento rojo; aceite de oliva; sal; pimienta',
 'Precalienta el horno a 200ºC.\nSalpimienta el pollo y rocía con un chorro de aceite de oliva.\nColoca las verduras alrededor en una bandeja y hornea 25 minutos.\nDeja reposar 5 minutos antes de servir.',
 NULL),
(2, 'Tortilla de claras con espinacas', 'Cena',
 'https://picsum.photos/seed/tortilla/800/450',
 'Saltea las espinacas, añade las claras batidas y cuaja la tortilla a fuego medio.',
 '4 claras de huevo; 100g de espinacas; aceite de oliva; sal',
 'Saltea las espinacas con un poco de aceite de oliva.\nBate las claras con sal en un bol.\nVierte las claras sobre las espinacas y cuaja a fuego medio.\nDobla la tortilla y sirve caliente.',
 'Cena ligera con alta proteína');
