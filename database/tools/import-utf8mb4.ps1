# Importa proyecto_tfg.sql con charset utf8mb4 (tildes, ñ).
# Desde la raíz: .\database\tools\import-utf8mb4.ps1
#
# Railway (cambia host, puerto, user, password y database):
#   .\database\tools\import-utf8mb4.ps1 -Host ... -Port ... -User root -Password "..." -Database railway

param(
    [string]$Host = "127.0.0.1",
    [int]$Port = 3306,
    [string]$User = "root",
    [string]$Password = "",
    [string]$Database = "proyecto_tfg"
)

$ErrorActionPreference = "Stop"
$scriptDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$databaseDir = Split-Path -Parent $scriptDir
$sqlFile     = Join-Path $databaseDir "proyecto_tfg.sql"

if (-not (Test-Path -LiteralPath $sqlFile)) {
    throw "No encuentro $sqlFile"
}

$mysqlArgs = @(
    "--default-character-set=utf8mb4",
    "-h", $Host,
    "-P", $Port,
    "-u", $User,
    $Database
)

Write-Host "Importando (utf8mb4): $sqlFile -> $Database @ ${Host}:${Port}"
if ($Password) {
    $env:MYSQL_PWD = $Password
}

Get-Content -LiteralPath $sqlFile -Encoding UTF8 | & mysql @mysqlArgs
if ($LASTEXITCODE -ne 0) {
    throw "mysql terminó con código $LASTEXITCODE"
}
Write-Host "Importación completada."
