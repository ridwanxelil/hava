# images ve icons klasorlerini okur, js\klasor.js dosyasini yazar ve programi acar.
# (Bu dosya bilerek Turkce karakter icermez: eski PowerShell surumleri yanlis okur.)
$ErrorActionPreference = 'Stop'
$types = @{ '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.png'='image/png'; '.webp'='image/webp'; '.webm'='video/webm'; '.mp4'='video/mp4'; '.mp3'='audio/mpeg' }

$out = New-Object System.IO.StreamWriter((Join-Path $PSScriptRoot 'js\klasor.js'), $false, (New-Object System.Text.UTF8Encoding($false)))
try {
    $out.WriteLine('window.KLASOR = [];')
    foreach ($dir in 'images', 'icons') {
        $path = Join-Path $PSScriptRoot $dir
        if (-not (Test-Path -LiteralPath $path)) { continue }
        $count = 0
        foreach ($file in Get-ChildItem -LiteralPath $path -File) {
            $type = $types[$file.Extension.ToLower()]
            if (-not $type) { continue }
            $name = ConvertTo-Json $file.Name
            $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($file.FullName))
            $out.WriteLine("window.KLASOR.push({dir:'$dir',name:$name,type:'$type',data:'$data'});")
            $count++
        }
        Write-Host "$dir : $count dosya"
    }
} finally {
    $out.Close()
}

# Jenerik videolari ve muzik
$media = New-Object System.IO.StreamWriter((Join-Path $PSScriptRoot 'js\medya.js'), $false, (New-Object System.Text.UTF8Encoding($false)))
try {
    $media.WriteLine('window.MEDYA = [];')
    foreach ($name in 'z.mp4', 'k.mp4', 'm.mp3') {
        $file = Join-Path $PSScriptRoot "assets\$name"
        if (-not (Test-Path -LiteralPath $file)) { Write-Host "EKSIK: assets\$name"; continue }
        $type = $types[[IO.Path]::GetExtension($name)]
        $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($file))
        $media.WriteLine("window.MEDYA.push({name:'$name',type:'$type',data:'$data'});")
    }
} finally {
    $media.Close()
}

if (-not $env:HAVA_TEST) { Start-Process (Join-Path $PSScriptRoot 'index.html') }
