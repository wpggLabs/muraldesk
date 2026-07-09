# Self-sign the Store .appx with a throwaway certificate for LOCAL TESTING ONLY.
#
# The .appx you upload to the Microsoft Store must stay UNSIGNED (the Store
# signs it at ingestion). This script signs a *copy* so you can sideload and
# smoke-test the overlay in the MSIX sandbox.
#
# Run in an ELEVATED PowerShell (importing the cert to LocalMachine needs admin).
#   pwsh -File scripts\sign-appx-for-testing.ps1

$ErrorActionPreference = 'Stop'

# Must EXACTLY match build.appx.publisher in package.json.
$publisher = 'CN=549D3BFC-F951-4FB6-B1ED-53A90C7E7487'

$src    = Join-Path $PSScriptRoot '..\release\muraldesk-1.2.0-x64.appx' | Resolve-Path
$signed = Join-Path (Split-Path $src) 'muraldesk-1.2.0-x64-TEST-SIGNED.appx'
$pfx    = Join-Path $env:TEMP 'muraldesk-test.pfx'
$pwd    = ConvertTo-SecureString 'test' -AsPlainText -Force

Write-Host "Creating throwaway self-signed cert ($publisher)..."
$cert = New-SelfSignedCertificate -Type Custom -Subject $publisher `
  -KeyUsage DigitalSignature -FriendlyName 'muraldesk test signing' `
  -CertStoreLocation 'Cert:\CurrentUser\My' `
  -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')

Export-PfxCertificate -Cert $cert -FilePath $pfx -Password $pwd | Out-Null

# Trust it so Windows will install the package.
Write-Host 'Importing cert into LocalMachine Trusted Root + Trusted People...'
Import-PfxCertificate -FilePath $pfx -Password $pwd -CertStoreLocation 'Cert:\LocalMachine\Root'         | Out-Null
Import-PfxCertificate -FilePath $pfx -Password $pwd -CertStoreLocation 'Cert:\LocalMachine\TrustedPeople' | Out-Null

# Find signtool from the Windows SDK.
$signtool = Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin\*\x64\signtool.exe' |
  Sort-Object FullName -Descending | Select-Object -First 1
if (-not $signtool) { throw 'signtool.exe not found (install the Windows 10/11 SDK).' }

Copy-Item $src $signed -Force
Write-Host 'Signing the test copy...'
& $signtool.FullName sign /fd SHA256 /a /f $pfx /p 'test' $signed
if ($LASTEXITCODE -ne 0) { throw "signtool failed ($LASTEXITCODE)" }

Write-Host ''
Write-Host "Signed test package: $signed" -ForegroundColor Green
Write-Host 'Install with:  Add-AppxPackage -Path .\release\muraldesk-1.2.0-x64-TEST-SIGNED.appx'
Write-Host ''
Write-Host 'NOTE: upload the ORIGINAL unsigned muraldesk-1.2.0-x64.appx to the Store.'
