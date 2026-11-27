<#
  Menjalankan website lokal (Vite, 127.0.0.1:5173) dengan login Direktur sintetis.
  - Backend/DB tidak dipakai: rute /api disediakan middleware demo (MOCK, data fiktif) dan hanya loopback.
  - Password tidak disimpan di repo. Beri lewat variabel proses TAI_DEMO_PASSWORD atau ketik saat diminta.
  - Hanya hash SHA-256 yang diteruskan ke proses Vite; tidak ada nilai rahasia yang dicetak.
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$plain = $env:TAI_DEMO_PASSWORD
if (-not $plain) {
  $secure = Read-Host -AsSecureString 'Password Direktur demo (minimal 8 karakter)'
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}
if ($plain.Length -lt 8) { throw 'Password minimal 8 karakter.' }
$bytes = [Text.Encoding]::UTF8.GetBytes($plain)
$sha = [Security.Cryptography.SHA256]::Create()
$hash = -join ($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') })
Remove-Item Env:TAI_DEMO_PASSWORD -ErrorAction SilentlyContinue
$env:TAI_APP_ENV = 'local-dev'
$env:TAI_PUBLIC_DEMO = '1'
$env:TAI_DEMO_PASSWORD_SHA256 = $hash
Set-Location (Join-Path $root 'frontend')
npm run dev
