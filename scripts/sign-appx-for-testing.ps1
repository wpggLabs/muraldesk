# Self-sign the Store .appx with a throwaway certificate and install it for
# LOCAL TESTING ONLY.
#
# The .appx you upload to the Microsoft Store must stay UNSIGNED (the Store
# signs it at ingestion). This script signs a *copy* so you can sideload and
# smoke-test the overlay in the MSIX sandbox.
#
# Run in an ELEVATED PowerShell (cert import + package install need admin):
#   pwsh -File scripts\sign-appx-for-testing.ps1
#
# It is idempotent: it removes any previously installed muraldesk package and
# any stale test certs (same subject) before re-signing and re-installing, so
# repeated test builds don't collide on version/identity/certificate.

$ErrorActionPreference = 'Stop'

# Must EXACTLY match build.appx.publisher in package.json.
$publisher = 'CN=549D3BFC-F951-4FB6-B1ED-53A90C7E7487'

# Pick the newest unsigned Store appx in release\ (version read from
# package.json so this script never goes stale on a release bump).
$version = (Get-Content (Join-Path $PSScriptRoot '..\package.json') | ConvertFrom-Json).version
$src    = (Resolve-Path (Join-Path $PSScriptRoot "..\release\muraldesk-$version-x64.appx")).Path
$signed = Join-Path (Split-Path $src) "muraldesk-$version-x64-TEST-SIGNED.appx"
$pfx    = Join-Path $env:TEMP 'muraldesk-test.pfx'
$pwd    = ConvertTo-SecureString 'test' -AsPlainText -Force

Write-Host 'STEP 1/6  Removing any installed muraldesk package...' -ForegroundColor Cyan
Get-AppxPackage *muraldesk* | ForEach-Object {
  Write-Host "  removing $($_.PackageFullName)"
  Remove-AppxPackage $_.PackageFullName -ErrorAction SilentlyContinue
}

Write-Host 'STEP 2/6  Removing stale test certs (same subject)...' -ForegroundColor Cyan
foreach ($store in 'Cert:\CurrentUser\My', 'Cert:\LocalMachine\Root', 'Cert:\LocalMachine\TrustedPeople') {
  Get-ChildItem $store -ErrorAction SilentlyContinue |
    Where-Object { $_.Subject -eq $publisher } |
    ForEach-Object { Remove-Item $_.PSPath -Force -ErrorAction SilentlyContinue }
}

Write-Host "STEP 3/6  Creating throwaway self-signed cert ($publisher)..." -ForegroundColor Cyan
$cert = New-SelfSignedCertificate -Type Custom -Subject $publisher `
  -KeyUsage DigitalSignature -FriendlyName 'muraldesk test signing' `
  -CertStoreLocation 'Cert:\CurrentUser\My' `
  -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
Export-PfxCertificate -Cert $cert -FilePath $pfx -Password $pwd | Out-Null

Write-Host 'STEP 4/6  Trusting the cert (LocalMachine Root + TrustedPeople)...' -ForegroundColor Cyan
Import-PfxCertificate -FilePath $pfx -Password $pwd -CertStoreLocation 'Cert:\LocalMachine\Root'         | Out-Null
Import-PfxCertificate -FilePath $pfx -Password $pwd -CertStoreLocation 'Cert:\LocalMachine\TrustedPeople' | Out-Null

Write-Host 'STEP 5/6  Signing the test copy...' -ForegroundColor Cyan
$signtool = Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin\*\x64\signtool.exe' |
  Sort-Object FullName -Descending | Select-Object -First 1
if (-not $signtool) { throw 'signtool.exe not found (install the Windows 10/11 SDK).' }
Copy-Item $src $signed -Force
& $signtool.FullName sign /fd SHA256 /a /f $pfx /p 'test' $signed
if ($LASTEXITCODE -ne 0) { throw "signtool failed ($LASTEXITCODE)" }

Write-Host 'STEP 6/6  Installing the signed package...' -ForegroundColor Cyan
Add-AppxPackage -Path $signed

Write-Host ''
Write-Host 'DONE. muraldesk installed from the signed test package.' -ForegroundColor Green
Write-Host 'Launch it from the Start menu.'
Write-Host 'NOTE: upload the ORIGINAL unsigned muraldesk-<version>-x64.appx to the Store.'
