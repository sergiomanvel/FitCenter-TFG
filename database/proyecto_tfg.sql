--
-- Base de datos: `proyecto_tfg`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clients`
--

CREATE TABLE `clients` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `trainer_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Datos para la tabla `clients`
--

INSERT INTO `clients` (`id`, `user_id`, `trainer_id`, `name`, `phone`, `created_at`) VALUES
(1, 3, 2, 'Ana Cliente', '+34 669 693 243', '2026-03-27 00:24:13'),
(2, 4, 1, 'Luis Cliente', '+34 600 555 666', '2026-03-27 00:24:13'),
(3, 6, 2, 'Sergio Manuel', '+34 666 545 333', '2026-04-07 21:21:59'),
(4, 7, 1, 'Rocio Gonzalez', '+34 666 999 333', '2026-04-09 17:19:30');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `client_progress`
--

CREATE TABLE `client_progress` (
  `id` int(10) UNSIGNED NOT NULL,
  `client_id` int(10) UNSIGNED NOT NULL,
  `measured_at` date NOT NULL,
  `weight_kg` decimal(5,2) NOT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `upper_arm_cm` decimal(5,1) DEFAULT NULL,
  `chest_cm` decimal(5,1) DEFAULT NULL,
  `stomach_cm` decimal(5,1) DEFAULT NULL,
  `waist_cm` decimal(5,1) DEFAULT NULL,
  `hip_cm` decimal(5,1) DEFAULT NULL,
  `glute_cm` decimal(5,1) DEFAULT NULL,
  `thigh_cm` decimal(5,1) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Datos para la tabla `client_progress`
--

INSERT INTO `client_progress` (`id`, `client_id`, `measured_at`, `weight_kg`, `notes`, `upper_arm_cm`, `chest_cm`, `stomach_cm`, `waist_cm`, `hip_cm`, `glute_cm`, `thigh_cm`, `created_at`) VALUES
(1, 1, '2025-10-01', 69.50, 'Registro inicial', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:24:13'),
(2, 1, '2025-11-01', 68.20, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:24:13'),
(3, 1, '2025-12-01', 67.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:24:13'),
(4, 1, '2026-01-15', 66.40, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:24:13'),
(5, 1, '2026-02-01', 65.80, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:24:13'),
(6, 2, '2025-11-10', 82.00, 'Inicio plan', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:24:13'),
(7, 2, '2026-01-10', 80.50, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:24:13'),
(8, 1, '2026-03-26', 74.00, 'Primera medicion', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-27 00:32:19'),
(9, 1, '2026-04-08', 73.00, 'No he cumplido con la dieta al 100%', 31.5, 100.0, 82.5, 78.5, 94.5, 104.0, 64.0, '2026-04-09 17:13:46'),
(10, 4, '2026-04-08', 72.00, 'Faltaron las meriendas durante 3 dias', 32.0, 100.0, 80.6, 77.5, 95.0, 104.0, 65.0, '2026-04-09 17:21:10'),
(11, 4, '2026-04-08', 73.00, NULL, 33.0, 99.0, 81.5, 77.2, 95.0, 105.0, 67.0, '2026-04-09 17:36:02');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `client_recipes`
--

CREATE TABLE `client_recipes` (
  `id` int(10) UNSIGNED NOT NULL,
  `client_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `meal_type` varchar(40) NOT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `description` varchar(800) NOT NULL,
  `ingredients` varchar(1500) NOT NULL,
  `preparation_steps` text DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Datos para la tabla `client_recipes`
--

INSERT INTO `client_recipes` (`id`, `client_id`, `name`, `meal_type`, `image_url`, `description`, `ingredients`, `preparation_steps`, `notes`, `created_at`) VALUES
(1, 1, 'Avena con frutos rojos', 'Desayuno',
 'https://picsum.photos/seed/avena/800/450',
 'Mezcla la avena con la leche caliente, añade los frutos rojos y la miel por encima.',
 '60g de avena; 250ml de leche; 80g de frutos rojos; 1 cucharadita de miel',
 'Calienta la leche en un cazo a fuego medio.\nAñade la avena y cocina 3 minutos removiendo.\nSirve en un bol y reparte los frutos rojos por encima.\nTermina con una cucharadita de miel.',
 'Ideal antes de entrenar', '2026-04-09 17:13:46'),
(2, 1, 'Pollo al horno con verduras', 'Comida',
 'https://picsum.photos/seed/pollo/800/450',
 'Hornea el pollo con sal, pimienta y aceite de oliva. Acompaña con verduras asadas.',
 '200g de pechuga de pollo; 150g de calabacín; 100g de pimiento rojo; aceite de oliva; sal; pimienta',
 'Precalienta el horno a 200ºC.\nSalpimienta el pollo y rocía con un chorro de aceite de oliva.\nColoca las verduras alrededor en una bandeja y hornea 25 minutos.\nDeja reposar 5 minutos antes de servir.',
 NULL, '2026-04-09 17:13:46'),
(3, 2, 'Tortilla de claras con espinacas', 'Cena',
 'https://picsum.photos/seed/tortilla/800/450',
 'Saltea las espinacas, añade las claras batidas y cuaja la tortilla a fuego medio.',
 '4 claras de huevo; 100g de espinacas; aceite de oliva; sal',
 'Saltea las espinacas con un poco de aceite de oliva.\nBate las claras con sal en un bol.\nVierte las claras sobre las espinacas y cuaja a fuego medio.\nDobla la tortilla y sirve caliente.',
 'Cena ligera con alta proteína', '2026-04-09 17:13:46');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `trainers`
--

CREATE TABLE `trainers` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Datos para la tabla `trainers`
--

INSERT INTO `trainers` (`id`, `user_id`, `name`, `phone`, `created_at`) VALUES
(1, 2, 'Sergio Entrenador', '+34 669 692 243', '2026-03-27 00:24:13'),
(2, 5, 'Felipe Martinez', '+34 667 335 785', '2026-04-07 21:16:04');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','trainer','client') NOT NULL DEFAULT 'client',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Datos para la tabla `users`
--

-- Usuarios demo: contraseña "password" (mismo hash bcrypt que en schema.sql).
INSERT INTO `users` (`id`, `email`, `password_hash`, `role`, `created_at`) VALUES
(1, 'admin@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '2026-03-27 00:24:13'),
(2, 'entrenador1@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '2026-03-27 00:24:13'),
(3, 'cliente1@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '2026-03-27 00:24:13'),
(4, 'cliente2@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '2026-03-27 00:24:13'),
(5, 'entrenador2@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'trainer', '2026-04-07 21:16:04'),
(6, 'cliente3@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '2026-04-07 21:21:59'),
(7, 'cliente4@plataforma.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', '2026-04-09 17:19:30');


--
-- Indices de la tabla `clients`
--
ALTER TABLE `clients`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_user_id` (`user_id`),
  ADD KEY `idx_trainer_id` (`trainer_id`);

--
-- Indices de la tabla `client_progress`
--
ALTER TABLE `client_progress`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_client_measured` (`client_id`,`measured_at`);

--
-- Indices de la tabla `client_recipes`
--
ALTER TABLE `client_recipes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_recipe_client` (`client_id`);

--
-- Indices de la tabla `trainers`
--
ALTER TABLE `trainers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_user_id` (`user_id`);

--
-- Indices de la tabla `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_email` (`email`);



--
-- AUTO_INCREMENT de la tabla `clients`
--
ALTER TABLE `clients`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `client_progress`
--
ALTER TABLE `client_progress`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT de la tabla `client_recipes`
--
ALTER TABLE `client_recipes`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `trainers`
--
ALTER TABLE `trainers`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;


--
-- Filtros para la tabla `clients`
--
ALTER TABLE `clients`
  ADD CONSTRAINT `fk_clients_trainer` FOREIGN KEY (`trainer_id`) REFERENCES `trainers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_clients_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `client_progress`
--
ALTER TABLE `client_progress`
  ADD CONSTRAINT `fk_progress_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `client_recipes`
--
ALTER TABLE `client_recipes`
  ADD CONSTRAINT `fk_recipe_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `trainers`
--
ALTER TABLE `trainers`
  ADD CONSTRAINT `fk_trainers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;