// the complete, fixed allowlist of read-only powershell probes vigilo is able to run.
// nothing outside this file can ever be executed: the ui can only ask for "run a scan",
// never for a specific command, and no user input is ever placed inside a script.
// every probe only reads state. none of them write to the registry, files or services,
// and none of them contact the network.

/** a single read-only probe: an id, a human description and the script body. */
export interface ProbeDefinition {
  id: string;
  description: string;
  script: string;
}

// note: each script body returns one powershell object. the runner converts it to json.

const SYSTEM = String.raw`
$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
$principal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
$os = Get-CimInstance -ClassName Win32_OperatingSystem
[pscustomobject]@{
  hostname = [string]$env:COMPUTERNAME
  username = [string]$env:USERNAME
  userProfile = [string]$env:USERPROFILE
  caption = [string]$os.Caption
  build = [string]$cv.CurrentBuild
  ubr = [string]$cv.UBR
  displayVersion = [string]$cv.DisplayVersion
  isAdmin = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}`;

const UPDATES = String.raw`
$hotfixes = @(Get-HotFix -ErrorAction SilentlyContinue | Where-Object { $_.InstalledOn } | Sort-Object InstalledOn -Descending | Select-Object -First 3 | ForEach-Object {
  [pscustomobject]@{ id = [string]$_.HotFixID; installedOn = $_.InstalledOn.ToString('yyyy-MM-dd') }
})
$svc = Get-Service -Name wuauserv -ErrorAction SilentlyContinue
$ux = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings' -ErrorAction SilentlyContinue
[pscustomobject]@{
  hotfixes = $hotfixes
  rebootRequired = (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired')
  cbsRebootPending = (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending')
  serviceStartType = $(if ($svc) { [string]$svc.StartType } else { 'Missing' })
  pausedUntil = [string]$ux.PauseUpdatesExpiryTime
  today = (Get-Date).ToString('yyyy-MM-dd')
}`;

const FIREWALL = String.raw`
[pscustomobject]@{
  profiles = @(Get-NetFirewallProfile -PolicyStore ActiveStore | ForEach-Object {
    [pscustomobject]@{ name = [string]$_.Name; enabled = [string]$_.Enabled; inbound = [string]$_.DefaultInboundAction }
  })
}`;

const BITLOCKER = String.raw`
$drive = $env:SystemDrive
$out = [ordered]@{ drive = $drive; cmdlet = $null; cmdletError = $null; shell = $null }
try {
  $v = Get-BitLockerVolume -MountPoint $drive -ErrorAction Stop
  $out.cmdlet = [pscustomobject]@{ protection = [string]$v.ProtectionStatus; volumeStatus = [string]$v.VolumeStatus; percent = [int]$v.EncryptionPercentage; method = [string]$v.EncryptionMethod }
} catch { $out.cmdletError = [string]$_.Exception.Message }
try { $out.shell = (New-Object -ComObject Shell.Application).NameSpace($drive + '\').Self.ExtendedProperty('System.Volume.BitLockerProtection') } catch { }
[pscustomobject]$out`;

const DEFENDER = String.raw`
$out = [ordered]@{ mp = $null; mpError = $null; av = @(); avError = $null }
try {
  $m = Get-MpComputerStatus -ErrorAction Stop
  $out.mp = [pscustomobject]@{
    serviceEnabled = $m.AMServiceEnabled; antivirusEnabled = $m.AntivirusEnabled; realTime = $m.RealTimeProtectionEnabled
    tamper = $m.IsTamperProtected; signatureAge = $m.AntivirusSignatureAge; runningMode = [string]$m.AMRunningMode
  }
} catch { $out.mpError = [string]$_.Exception.Message }
try {
  $out.av = @(Get-CimInstance -Namespace 'root/SecurityCenter2' -ClassName AntiVirusProduct -ErrorAction Stop | ForEach-Object {
    [pscustomobject]@{ name = [string]$_.displayName; state = [int]$_.productState }
  })
} catch { $out.avError = [string]$_.Exception.Message }
[pscustomobject]$out`;

const SMB = String.raw`
$out = [ordered]@{ cmdlet = $null; cmdletError = $null }
try {
  $c = Get-SmbServerConfiguration -ErrorAction Stop
  $out.cmdlet = [pscustomobject]@{ smb1 = $c.EnableSMB1Protocol; requireSigning = $c.RequireSecuritySignature }
} catch { $out.cmdletError = [string]$_.Exception.Message }
$p = Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\LanmanServer\Parameters' -ErrorAction SilentlyContinue
$client = Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\mrxsmb10' -ErrorAction SilentlyContinue
$server = Get-Service -Name LanmanServer -ErrorAction SilentlyContinue
$out.registry = [pscustomobject]@{ smb1 = $p.SMB1; requireSigning = $p.RequireSecuritySignature }
$out.smb1ClientStart = $(if ($client) { [string]$client.Start } else { 'Missing' })
$out.serverRunning = $(if ($server) { [string]$server.Status -eq 'Running' } else { $false })
[pscustomobject]$out`;

const ACCOUNTS = String.raw`
$out = [ordered]@{ guest = $null; guestError = $null; minPasswordLength = $null; lockoutThreshold = $null; policyError = $null }
try {
  $g = Get-LocalUser -ErrorAction Stop | Where-Object { $_.SID.Value -like 'S-1-5-21-*-501' } | Select-Object -First 1
  if ($g) { $out.guest = [pscustomobject]@{ name = [string]$g.Name; enabled = [bool]$g.Enabled } }
} catch { $out.guestError = [string]$_.Exception.Message }
try {
  # net accounts prints the effective local policy without needing administrator rights.
  # labels are translated on non english windows, so each value falls back to its fixed line position.
  $lines = @(& (Join-Path $env:SystemRoot 'System32\net.exe') accounts 2>$null | Where-Object { $_ -match ':' })
  if ($lines.Count -lt 6) { throw 'Unexpected net accounts output' }
  $min = $lines | Where-Object { $_ -like 'Minimum password length*' } | Select-Object -First 1
  if (-not $min) { $min = $lines[3] }
  $lock = $lines | Where-Object { $_ -like 'Lockout threshold*' } | Select-Object -First 1
  if (-not $lock) { $lock = $lines[5] }
  $out.minPasswordLength = ($min -split ':', 2)[1].Trim()
  $out.lockoutThreshold = ($lock -split ':', 2)[1].Trim()
} catch { $out.policyError = [string]$_.Exception.Message }
[pscustomobject]$out`;

const STARTUP = String.raw`
[pscustomobject]@{
  entries = @(Get-CimInstance -ClassName Win32_StartupCommand -ErrorAction Stop | ForEach-Object {
    [pscustomobject]@{ name = [string]$_.Name; command = [string]$_.Command; location = [string]$_.Location; user = [string]$_.User }
  })
}`;

const RDP = String.raw`
$ts = Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server' -ErrorAction SilentlyContinue
$tcp = Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -ErrorAction SilentlyContinue
$pol = Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services' -ErrorAction SilentlyContinue
[pscustomobject]@{ deny = $ts.fDenyTSConnections; nla = $tcp.UserAuthentication; port = $tcp.PortNumber; policyDeny = $pol.fDenyTSConnections; policyNla = $pol.UserAuthentication }`;

const UAC = String.raw`
$p = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -ErrorAction SilentlyContinue
[pscustomobject]@{ enableLua = $p.EnableLUA; consentPromptAdmin = $p.ConsentPromptBehaviorAdmin; secureDesktop = $p.PromptOnSecureDesktop }`;

/** the frozen allowlist. object.freeze stops any code from adding or swapping scripts at runtime. */
export const PROBES: readonly ProbeDefinition[] = Object.freeze([
  { id: 'system', description: 'Reads the computer name, Windows version and whether Vigilo runs as administrator.', script: SYSTEM },
  { id: 'updates', description: 'Reads the latest installed updates, pending restarts, paused updates and the Windows Update service state.', script: UPDATES },
  { id: 'firewall', description: 'Reads the effective state of the Domain, Private and Public firewall profiles.', script: FIREWALL },
  { id: 'bitlocker', description: 'Reads BitLocker protection status for the system drive.', script: BITLOCKER },
  { id: 'defender', description: 'Reads Microsoft Defender status and any antivirus registered with Windows Security Center.', script: DEFENDER },
  { id: 'smb', description: 'Reads SMBv1 and SMB signing settings for file sharing.', script: SMB },
  { id: 'accounts', description: 'Reads the Guest account state, and the minimum password length and lockout threshold from net accounts.', script: ACCOUNTS },
  { id: 'startup', description: 'Reads programs that start automatically at sign in.', script: STARTUP },
  { id: 'rdp', description: 'Reads Remote Desktop and Network Level Authentication settings.', script: RDP },
  { id: 'uac', description: 'Reads User Account Control settings.', script: UAC },
].map((p) => Object.freeze(p)));

/** looks up a probe by id. returns undefined for anything that is not on the allowlist. */
export function getProbe(id: string): ProbeDefinition | undefined {
  return PROBES.find((p) => p.id === id);
}
