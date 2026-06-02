-- Comprueba si un texto con tilde está guardado bien en UTF-8.
-- HEX correcto para "Chía": 436869C3AD61  (í = C3 AD en UTF-8)
-- Si ves 3F3F (??) en HEX, los datos ya están corruptos: reimporta con database/tools/import-utf8mb4.ps1

SET NAMES utf8mb4;

SELECT 'client_recipes' AS tbl, id, name, HEX(name) AS name_hex
FROM client_recipes
WHERE name LIKE '%Ch%' OR name LIKE '%?%'
LIMIT 10;

SELECT 'client_exercises' AS tbl, id, name, HEX(name) AS name_hex
FROM client_exercises
WHERE name LIKE '%?%'
LIMIT 10;
