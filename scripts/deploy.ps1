<#
.SYNOPSIS
  Deploy Fitness Center to a remote Docker host over SSH.

.EXAMPLE
  .\scripts\deploy.ps1 -SshHost myserver -RemoteDir "~/docker/fitness-center"
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$SshHost,

  [string]$RemoteDir = "~/docker/fitness-center",

  [string]$Branch = "main",

  [switch]$SeedDb
)

$ErrorActionPreference = "Stop"

Write-Host "==> Pushing local commits to origin/$Branch..." -ForegroundColor Cyan
git push origin $Branch

$remoteRepoUrl = git remote get-url origin
# Convert git@github.com:user/repo.git -> https://github.com/user/repo.git for read-only server pull
$httpsRepoUrl = $remoteRepoUrl -replace "^git@github\.com:", "https://github.com/"

$seedCmd = if ($SeedDb) { "docker compose exec -T app npm run db:seed" } else { "true" }

$remoteScript = @"
set -e
if [ ! -d $RemoteDir/.git ]; then
  mkdir -p $(dirname $RemoteDir)
  git clone $httpsRepoUrl $RemoteDir
fi
cd $RemoteDir
git fetch origin $Branch
git checkout $Branch
git pull --ff-only origin $Branch
if [ ! -f .env ]; then
  echo 'ERROR: .env not found in $RemoteDir. Copy .env.example to .env and fill in secrets first.'
  exit 1
fi
docker compose up -d --build
docker compose exec -T app npx drizzle-kit push --force
$seedCmd
docker compose ps
"@

Write-Host "==> Deploying to $SshHost ($RemoteDir)..." -ForegroundColor Cyan
ssh $SshHost $remoteScript
Write-Host "==> Deployment complete!" -ForegroundColor Green
