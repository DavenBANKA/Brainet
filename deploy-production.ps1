$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
docker compose -f infra/docker-compose.yml up -d --build
if ($LASTEXITCODE -ne 0) { throw 'Le déploiement Docker a échoué.' }
