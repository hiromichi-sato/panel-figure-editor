$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$installedFonts = New-Object System.Drawing.Text.InstalledFontCollection
try {
    $fontNames = @($installedFonts.Families | ForEach-Object { $_.Name } | Where-Object { $_ -and -not $_.StartsWith('@') } | Sort-Object -Unique)
    $fontJson = ConvertTo-Json -InputObject $fontNames -Compress
    $fontScript = 'window.WINDOWS_FONTS = ' + $fontJson + ';'
    [System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'windows-fonts.js'), $fontScript, (New-Object System.Text.UTF8Encoding($false)))
    Write-Output ('Updated font list: ' + $fontNames.Count + ' families')
} finally {
    $installedFonts.Dispose()
}
