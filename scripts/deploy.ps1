<#
.SYNOPSIS
  Deploy Fitness Center to the remote Linux Docker host via git + SSH.

.EXAMPLE
  # Standard deploy (pull + build + up):
  .\scripts\deploy.ps1 -SshHost myserver

  # First deploy or after schema changes (also runs one-off migrate + seed):
  .\scripts\deploy.ps1 -SshHost myserver -Migrate
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$SshHost,

  [string]$RemoteDir = "/mnt/samsung_ssd/development/fitness-center",

  [string]$Branch = "main",

  [switch]$Migrate
)

$ErrorActionPreference = "Stop"

function Invoke-Checked {
  param(
    [string]$Description,
    [scriptblock]$Command
  )
  Write-Host "==> $Description" -ForegroundColor Cyan
  & $Command
  if ($LASTEXITCODE -ne 0) {
    throw "Failed ($LASTEXITCODE): $Description"
  }
}

Invoke-Checked "Pushing local commits to origin/$Branch" {
  git push origin $Branch
}

$deployCmd = "cd $RemoteDir && git pull --ff-only && docker compose up -d --build"
Invoke-Checked "Updating and starting containers on $SshHost" {
  ssh $SshHost $deployCmd
}

if ($Migrate) {
  $migrateCmd = "cd $RemoteDir && docker compose --profile tools run --rm migrate"
  Invoke-Checked "Running one-off database schema push and seed on $SshHost" {
    ssh -t $SshHost $migrateCmd
  }
}

Write-Host "==> Deployment complete!" -ForegroundColor Green
