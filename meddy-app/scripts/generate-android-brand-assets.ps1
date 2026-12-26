# generate-android-brand-assets.ps1 - builds Android launcher icons and splash screens
# from the repository brand sources. ASCII-only so Windows PowerShell 5 parses it reliably.
#
# Sources:
#   public/icons/icon-512.png           app icon (white frame + Meddy cloud)
#   public/icons/icon-512-maskable.png  maskable variant with #EAF3FF background
#   SVG mascot adapted from brand-source Meddy_Buddy_Brand_Identity_Kit.zip
#
# Run from meddy-app:
#   powershell -ExecutionPolicy Bypass -File scripts/generate-android-brand-assets.ps1
# Requires Windows, System.Drawing, and Chrome or Edge for transparent SVG rendering.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$res = Join-Path $root 'android\app\src\main\res'
if (-not (Test-Path $res)) { throw "Android res folder not found: $res" }

$iconSource = Join-Path $root 'public\icons\icon-512.png'
$maskableSource = Join-Path $root 'public\icons\icon-512-maskable.png'
$splashBg = [System.Drawing.ColorTranslator]::FromHtml('#EAF3FF')

function Save-ResizedPng {
  param([string]$SourcePath, [string]$TargetPath, [int]$Width, [int]$Height, [System.Drawing.Color]$Background)
  $src = [System.Drawing.Image]::FromFile($SourcePath)
  try {
    $bmp = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      try {
        $g.Clear($Background)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $g.DrawImage($src, 0, 0, $Width, $Height)
      } finally { $g.Dispose() }
      $bmp.Save($TargetPath, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $bmp.Dispose() }
  } finally { $src.Dispose() }
}

function Save-SplashImage {
  param([string]$LogoPath, [string]$TargetPath, [int]$Width, [int]$Height)
  $src = [System.Drawing.Image]::FromFile($LogoPath)
  try {
    $bmp = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      try {
        $g.Clear($splashBg)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $size = [int]([Math]::Round([Math]::Min($Width, $Height) * 0.32))
        $x = [int](($Width - $size) / 2)
        $y = [int](($Height - $size) / 2)
        $g.DrawImage($src, $x, $y, $size, $size)
      } finally { $g.Dispose() }
      $bmp.Save($TargetPath, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $bmp.Dispose() }
  } finally { $src.Dispose() }
}

# 1) Adaptive icon foreground: transparent SVG mascot inside the 66/108 safe zone.
$tmp = Join-Path $env:TEMP 'meddy-adaptive-icon'
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
$svgPath = Join-Path $tmp 'ic_launcher_foreground.svg'
$masterPng = Join-Path $tmp 'ic_launcher_foreground_432.png'
$svg = @'
<svg xmlns="http://www.w3.org/2000/svg" width="432" height="432" viewBox="0 0 108 108">
  <defs>
    <linearGradient id="cloudFill" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F3F8FF"/>
    </linearGradient>
    <linearGradient id="blueFill" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7AB7FF"/><stop offset="1" stop-color="#428CF0"/>
    </linearGradient>
  </defs>
  <g transform="translate(54 54) scale(0.0806) translate(-595 -525)">
    <g transform="translate(135 190) scale(1.05)">
      <path d="M210 480 C126 480 72 423 72 346 C72 273 123 220 193 212 C207 128 277 76 361 76 C444 76 505 128 519 210 C594 219 648 277 648 347 C648 425 588 480 507 480 Z" fill="url(#cloudFill)" stroke="#5BA4FF" stroke-width="18" stroke-linejoin="round"/>
      <ellipse cx="272" cy="320" rx="23" ry="29" fill="#0F1F3D"/><ellipse cx="458" cy="320" rx="23" ry="29" fill="#0F1F3D"/>
      <circle cx="279" cy="311" r="7" fill="#FFFFFF"/><circle cx="465" cy="311" r="7" fill="#FFFFFF"/>
      <ellipse cx="205" cy="370" rx="28" ry="16" fill="#FFC0D6"/><ellipse cx="526" cy="370" rx="28" ry="16" fill="#FFC0D6"/>
      <path d="M330 366 Q365 404 400 366" fill="none" stroke="#0F1F3D" stroke-width="15" stroke-linecap="round"/>
      <path d="M170 378 C155 460 193 518 275 520 L365 520 C448 520 490 470 476 378" fill="none" stroke="#173F78" stroke-width="19" stroke-linecap="round"/>
      <circle cx="170" cy="378" r="19" fill="#173F78"/><circle cx="476" cy="378" r="19" fill="#173F78"/>
      <circle cx="365" cy="520" r="43" fill="#5BA4FF" stroke="#173F78" stroke-width="12"/>
      <circle cx="365" cy="520" r="20" fill="#EAF3FF" stroke="#FFFFFF" stroke-width="7"/>
    </g>
    <g transform="translate(690 115) scale(.32)">
      <path d="M725 95 Q725 55 765 55 H865 Q905 55 905 95 V165 Q905 205 865 205 H805 L765 238 L770 205 Q725 201 725 165 Z" fill="url(#blueFill)" stroke="#428CF0" stroke-width="7"/>
      <path d="M815 88 V172 M773 130 H857" stroke="#FFFFFF" stroke-width="19" stroke-linecap="round"/>
    </g>
  </g>
</svg>
'@
Set-Content -LiteralPath $svgPath -Value $svg -Encoding UTF8

$chrome = @(
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
  'C:\Program Files\Microsoft\Edge\Application\msedge.exe'
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { throw 'Chrome or Edge is required to render the SVG icon.' }

if (Test-Path $masterPng) { Remove-Item -LiteralPath $masterPng -Force }
$url = 'file:///' + ($svgPath -replace '\\', '/')
# Chrome writes render progress to stderr; ignore exit code and verify the file exists.
$oldPref = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
& $chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=432,432 "--screenshot=$masterPng" $url 2>$null | Out-Null
$ErrorActionPreference = $oldPref
if (-not (Test-Path $masterPng)) { throw 'Failed to render the adaptive SVG icon.' }

$densities = @(
  @{ Name = 'mdpi';    Foreground = 108; Launcher = 48;  Round = 48 },
  @{ Name = 'hdpi';    Foreground = 162; Launcher = 72;  Round = 72 },
  @{ Name = 'xhdpi';   Foreground = 216; Launcher = 96;  Round = 96 },
  @{ Name = 'xxhdpi';  Foreground = 324; Launcher = 144; Round = 144 },
  @{ Name = 'xxxhdpi'; Foreground = 432; Launcher = 192; Round = 192 }
)
foreach ($d in $densities) {
  $dir = Join-Path $res "mipmap-$($d.Name)"
  Save-ResizedPng -SourcePath $masterPng -TargetPath (Join-Path $dir 'ic_launcher_foreground.png') -Width $d.Foreground -Height $d.Foreground -Background ([System.Drawing.Color]::Transparent)
  Save-ResizedPng -SourcePath $iconSource -TargetPath (Join-Path $dir 'ic_launcher.png') -Width $d.Launcher -Height $d.Launcher -Background ([System.Drawing.Color]::Transparent)
  Save-ResizedPng -SourcePath $maskableSource -TargetPath (Join-Path $dir 'ic_launcher_round.png') -Width $d.Round -Height $d.Round -Background $splashBg
}

# 2) Splash screens: brand ice-blue background + centered app icon.
$splashes = @(
  @{ Path = 'drawable\splash.png';                    W = 480;  H = 320 },
  @{ Path = 'drawable-land-mdpi\splash.png';          W = 480;  H = 320 },
  @{ Path = 'drawable-land-hdpi\splash.png';          W = 800;  H = 480 },
  @{ Path = 'drawable-land-xhdpi\splash.png';         W = 1280; H = 720 },
  @{ Path = 'drawable-land-xxhdpi\splash.png';        W = 1600; H = 960 },
  @{ Path = 'drawable-land-xxxhdpi\splash.png';       W = 1920; H = 1280 },
  @{ Path = 'drawable-port-mdpi\splash.png';          W = 320;  H = 480 },
  @{ Path = 'drawable-port-hdpi\splash.png';          W = 480;  H = 800 },
  @{ Path = 'drawable-port-xhdpi\splash.png';         W = 720;  H = 1280 },
  @{ Path = 'drawable-port-xxhdpi\splash.png';        W = 960;  H = 1600 },
  @{ Path = 'drawable-port-xxxhdpi\splash.png';       W = 1280; H = 1920 }
)
foreach ($s in $splashes) {
  $target = Join-Path $res $s.Path
  Save-SplashImage -LogoPath $iconSource -TargetPath $target -Width $s.W -Height $s.H
}

Write-Output "Generated Android adaptive/legacy icons and $($splashes.Count) splash screens."
