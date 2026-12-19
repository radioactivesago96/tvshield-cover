<#
  TVShield Cover - one-step installer for an LG webOS TV (uses Developer Mode).

  Before the first run, on the TV (this part cannot be automated - LG shows the passphrase on screen):
    1. Install "Developer Mode" from the LG Content Store, open it, sign in with an LG developer account.
    2. Turn "Dev Mode Status" ON and "Key Server" ON. The TV restarts. Open the app again and note the passphrase.

  Then double-click install-to-tv.bat (or run this script). It will:
    find the TV on your network -> fetch its key -> register it -> install the app -> launch it.

  Usage:  .\install-to-tv.ps1                                   (finds the TV, asks for the passphrase)
          .\install-to-tv.ps1 -Ip 192.168.1.50 -Passphrase ABC123
#>
param(
  [string]$Ip,
  [string]$Passphrase,
  [string]$Ipk,
  [string]$DeviceName = 'tvshield-lg',
  [switch]$NoLaunch
)

$ErrorActionPreference = 'Stop'
$root   = Split-Path -Parent $MyInvocation.MyCommand.Path
$appId  = 'com.sago.tvshieldcover'
if (-not $Ipk) { $Ipk = Join-Path $root 'dist\com.sago.tvshieldcover_1.0.0_all.ipk' }

function Say($m)  { Write-Host "  $m" }
function Step($m) { Write-Host ""; Write-Host "== $m" -ForegroundColor Cyan }
function Fail($m) { Write-Host ""; Write-Host "FAILED: $m" -ForegroundColor Red; exit 1 }

function Ares {
  # runs a webOS CLI tool through npx (downloaded once, then cached)
  param([string]$Tool, [string[]]$ToolArgs)
  & npx.cmd --yes -p '@webos-tools/cli' $Tool @ToolArgs
  if ($LASTEXITCODE -ne 0) { throw "$Tool exited with code $LASTEXITCODE" }
}

function Test-Port([string]$Hostname, [int]$Port, [int]$TimeoutMs = 3000) {
  $c = New-Object System.Net.Sockets.TcpClient
  try {
    $iar = $c.BeginConnect($Hostname, $Port, $null, $null)
    if (-not $iar.AsyncWaitHandle.WaitOne($TimeoutMs)) { return $false }
    $c.EndConnect($iar); return $true
  } catch { return $false } finally { $c.Close() }
}

function Find-LgTv {
  # SSDP search for webOS TVs on the local network
  $found = @{}
  $udp = New-Object System.Net.Sockets.UdpClient
  $udp.Client.ReceiveTimeout = 1000
  $msg = "M-SEARCH * HTTP/1.1`r`nHOST: 239.255.255.250:1900`r`nMAN: `"ssdp:discover`"`r`nMX: 3`r`nST: urn:lge-com:service:webos-second-screen:1`r`n`r`n"
  $bytes = [Text.Encoding]::ASCII.GetBytes($msg)
  $target = New-Object System.Net.IPEndPoint ([System.Net.IPAddress]::Parse('239.255.255.250')), 1900
  1..2 | ForEach-Object { [void]$udp.Send($bytes, $bytes.Length, $target) }
  $deadline = (Get-Date).AddSeconds(6)
  while ((Get-Date) -lt $deadline) {
    try {
      $from = New-Object System.Net.IPEndPoint ([System.Net.IPAddress]::Any), 0
      $text = [Text.Encoding]::ASCII.GetString($udp.Receive([ref]$from))
      if ($text -match '(?i)lge|webos') { $found[$from.Address.ToString()] = $true }
    } catch { }
  }
  $udp.Close()
  return @($found.Keys)
}

Write-Host ""
Write-Host "TVShield Cover - install to LG TV" -ForegroundColor White

# ---- 0. checks -------------------------------------------------------------
Step '0/5  Checking this PC'
if (-not (Get-Command npx.cmd -ErrorAction SilentlyContinue)) { Fail 'Node.js (npx) was not found. Install Node.js from nodejs.org, then run this again.' }
if (-not (Test-Path $Ipk)) { Fail "Package not found: $Ipk" }
Say "Package: $Ipk"

# ---- 1. find the TV --------------------------------------------------------
Step '1/5  Finding the TV'
if (-not $Ip) {
  Say 'Searching the network (about 6 seconds)...'
  $tvs = Find-LgTv
  if ($tvs.Count -eq 1)     { $Ip = $tvs[0]; Say "Found an LG TV at $Ip" }
  elseif ($tvs.Count -gt 1) { Say ('Found several: ' + ($tvs -join ', ')); $Ip = Read-Host 'Type the IP of the TV to use' }
  else {
    Say 'No TV answered. (Same Wi-Fi/network? TV on? A VPN on this PC can block the search.)'
    $Ip = Read-Host 'Type the TV IP address (TV: Settings > Network > Wi-Fi/Ethernet > Advanced)'
  }
}
if (-not $Ip) { Fail 'No TV address given.' }

if (-not (Test-Port $Ip 9922)) {
  Fail "Cannot reach $Ip on port 9922. On the TV, open the Developer Mode app and make sure 'Dev Mode Status' is ON (the TV restarts when you switch it on), and that the TV is on the same network."
}
Say 'Developer Mode is answering on the TV.'

# ---- 2. key ----------------------------------------------------------------
Step '2/5  Fetching the TV key'
if (-not $Passphrase) { $Passphrase = Read-Host 'Passphrase shown in the TV''s Developer Mode app (6 characters, case sensitive)' }
if (-not $Passphrase) { Fail 'No passphrase given.' }

$sshDir = Join-Path $env:USERPROFILE '.ssh'
New-Item -ItemType Directory -Force $sshDir | Out-Null
$keyName = 'tvshield_webos_rsa'
$keyPath = Join-Path $sshDir $keyName
try {
  Invoke-WebRequest -UseBasicParsing -Uri "http://${Ip}:9991/webos_rsa" -OutFile $keyPath -TimeoutSec 10
} catch {
  Fail "Could not download the key from http://${Ip}:9991/webos_rsa. In the Developer Mode app turn 'Key Server' ON."
}
Say "Key saved to $keyPath"

# ---- 3. register the TV ----------------------------------------------------
Step '3/5  Registering the TV with the webOS tools'
$info = "{'host':'$Ip','port':'9922','username':'prisoner','privateKey':'$keyName','passphrase':'$Passphrase'}"
try { Ares 'ares-setup-device' @('--modify', $DeviceName, '--info', $info) }
catch { Ares 'ares-setup-device' @('--add', $DeviceName, '--info', $info) }

# ---- 4. install ------------------------------------------------------------
Step '4/5  Installing the app'
try { Ares 'ares-install' @('--device', $DeviceName, $Ipk) }
catch { Fail "Install failed ($($_.Exception.Message)). The most common cause is a wrong passphrase (it is case sensitive) or a Developer Mode session that has expired - open the Developer Mode app on the TV." }

# ---- 5. launch -------------------------------------------------------------
if (-not $NoLaunch) {
  Step '5/5  Launching it on the TV'
  try { Ares 'ares-launch' @('--device', $DeviceName, $appId) }
  catch { Say "Installed, but could not auto-launch ($($_.Exception.Message)). Open 'TVShield Cover' from the TV's app list." }
}

Write-Host ""
Write-Host "DONE - TVShield Cover is installed on $Ip." -ForegroundColor Green
Write-Host ""
Say 'Remember: the Developer Mode session expires (reportedly after about 50 hours) and the TV then'
Say 'removes developer apps. Open the Developer Mode app on the TV and press "Extend" now and then;'
Say 'the remaining time is shown on its screen. To reinstall afterwards, just run this again.'
