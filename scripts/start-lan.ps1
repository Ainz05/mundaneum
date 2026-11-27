# Compile le front, le copie dans l'API et lance le site sur le réseau local (Wi-Fi).
# À lancer depuis la racine du dépôt :  powershell -ExecutionPolicy Bypass -File scripts\start-lan.ps1
# Ajoutez -OpenFirewall (dans un PowerShell administrateur) la première fois pour ouvrir le port 5000.

param(
    [int]$Port = 5000,
    [switch]$OpenFirewall
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

if ($OpenFirewall) {
    $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
    if (-not $isAdmin) {
        Write-Host "Pare-feu non modifié : ouvrez PowerShell en tant qu'administrateur (clic droit > Exécuter en tant qu'administrateur) pour utiliser -OpenFirewall." -ForegroundColor Yellow
        Write-Host 'Le site démarre quand même : il fonctionnera sur ce PC, mais peut-être pas encore depuis les autres appareils.' -ForegroundColor Yellow
    }
    elseif (-not (Get-NetFirewallRule -DisplayName 'Apres-Rideau' -ErrorAction SilentlyContinue)) {
        New-NetFirewallRule -DisplayName 'Apres-Rideau' -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -Profile Private | Out-Null
        Write-Host "Pare-feu : port $Port ouvert sur les réseaux privés." -ForegroundColor Green
    }
    else {
        Write-Host "Pare-feu : la règle Apres-Rideau existe déjà." -ForegroundColor Green
    }
}

Write-Host '1/3 Installation et compilation du front React...' -ForegroundColor Cyan
Push-Location "$root\client"
if (-not (Test-Path node_modules)) { npm install }
npm run build
Pop-Location

Write-Host "2/3 Copie du front dans l'API..." -ForegroundColor Cyan
$www = "$root\server\wwwroot"
if (Test-Path $www) { Remove-Item $www -Recurse -Force }
Copy-Item "$root\client\dist" $www -Recurse

$ips = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -ExpandProperty IPAddress

Write-Host '3/3 Démarrage du serveur. Adresse à partager sur le même Wi-Fi :' -ForegroundColor Cyan
foreach ($ip in $ips) { Write-Host "    http://${ip}:$Port" -ForegroundColor Yellow }
Write-Host '(Ctrl+C pour arrêter)'

Push-Location "$root\server"
dotnet run --urls "http://0.0.0.0:$Port"
Pop-Location
