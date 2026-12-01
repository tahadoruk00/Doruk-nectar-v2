$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$iconDir = Join-Path $root "src-tauri\icons"

function New-DorukPng([int]$size) {
    $bitmap = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.ScaleTransform($size / 1024.0, $size / 1024.0)

    $outer = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $outer.StartFigure()
    $outer.AddLine(160, 160, 500, 160)
    $outer.AddBezier(500, 160, 760, 160, 900, 300, 900, 512)
    $outer.AddBezier(900, 512, 900, 724, 760, 864, 500, 864)
    $outer.AddLine(500, 864, 160, 864)
    $outer.CloseFigure()

    $inner = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $inner.StartFigure()
    $inner.AddLine(310, 310, 500, 310)
    $inner.AddBezier(500, 310, 700, 310, 770, 390, 770, 512)
    $inner.AddBezier(770, 512, 770, 634, 700, 714, 500, 714)
    $inner.AddLine(500, 714, 310, 714)
    $inner.CloseFigure()

    $mark = [System.Drawing.Drawing2D.GraphicsPath]::new([System.Drawing.Drawing2D.FillMode]::Alternate)
    $mark.AddPath($outer, $false)
    $mark.AddPath($inner, $false)
    $gradient = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        [System.Drawing.Point]::new(160, 160),
        [System.Drawing.Point]::new(900, 864),
        [System.Drawing.Color]::FromArgb(255, 239, 250, 255),
        [System.Drawing.Color]::FromArgb(255, 105, 223, 235)
    )
    $graphics.FillPath($gradient, $mark)

    $peak = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $points = [System.Drawing.Point[]]@(
        [System.Drawing.Point]::new(420, 610),
        [System.Drawing.Point]::new(500, 450),
        [System.Drawing.Point]::new(570, 535),
        [System.Drawing.Point]::new(665, 465),
        [System.Drawing.Point]::new(750, 610)
    )
    $peak.AddLines($points)
    $pen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 75, 218, 232), 26)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $graphics.DrawPath($pen, $peak)

    $stream = [System.IO.MemoryStream]::new()
    $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
    $bytes = $stream.ToArray()
    $stream.Dispose(); $pen.Dispose(); $peak.Dispose(); $gradient.Dispose(); $mark.Dispose(); $inner.Dispose(); $outer.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
    return ,$bytes
}

$svg = @'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-labelledby="title">
  <title id="title">Doruk</title>
  <defs>
    <linearGradient id="doruk" x1="160" y1="160" x2="900" y2="864" gradientUnits="userSpaceOnUse">
      <stop stop-color="#effaff"/><stop offset="1" stop-color="#69dfeb"/>
    </linearGradient>
  </defs>
  <path fill="url(#doruk)" fill-rule="evenodd" d="M160 160h340c260 0 400 140 400 352S760 864 500 864H160z M310 310h190c200 0 270 80 270 202s-70 202-270 202H310z"/>
  <path d="m420 610 80-160 70 85 95-70 85 145" fill="none" stroke="#4bdae8" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
'@
[System.IO.File]::WriteAllText((Join-Path $root "public\doruk.svg"), $svg.Trim() + "`n", [System.Text.UTF8Encoding]::new($false))

$pngSizes = @{
    "public\doruk.png" = 512
    "src-tauri\icons\1024x1024.png" = 1024
    "src-tauri\icons\512x512.png" = 512
    "src-tauri\icons\256x256.png" = 256
    "src-tauri\icons\128x128.png" = 128
    "src-tauri\icons\128x128@2x.png" = 256
    "src-tauri\icons\64x64.png" = 64
    "src-tauri\icons\32x32.png" = 32
    "src-tauri\icons\32x32@2x.png" = 64
    "src-tauri\icons\icon.png" = 512
    "src-tauri\icons\Square30x30Logo.png" = 30
    "src-tauri\icons\Square44x44Logo.png" = 44
    "src-tauri\icons\Square71x71Logo.png" = 71
    "src-tauri\icons\Square89x89Logo.png" = 89
    "src-tauri\icons\Square107x107Logo.png" = 107
    "src-tauri\icons\Square142x142Logo.png" = 142
    "src-tauri\icons\Square150x150Logo.png" = 150
    "src-tauri\icons\Square284x284Logo.png" = 284
    "src-tauri\icons\Square310x310Logo.png" = 310
    "src-tauri\icons\StoreLogo.png" = 50
}
foreach ($entry in $pngSizes.GetEnumerator()) {
    $destination = Join-Path $root $entry.Key
    [System.IO.File]::WriteAllBytes($destination, (New-DorukPng $entry.Value))
}

$icoSizes = @(256, 128, 64, 48, 32, 16)
$icoImages = foreach ($size in $icoSizes) { @{ Size = $size; Bytes = (New-DorukPng $size) } }
$icoStream = [System.IO.MemoryStream]::new()
$writer = [System.IO.BinaryWriter]::new($icoStream)
$writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]$icoImages.Count)
$offset = 6 + (16 * $icoImages.Count)
foreach ($item in $icoImages) {
    $dimension = if ($item.Size -eq 256) { 0 } else { $item.Size }
    $writer.Write([byte]$dimension); $writer.Write([byte]$dimension); $writer.Write([byte]0); $writer.Write([byte]0)
    $writer.Write([uint16]1); $writer.Write([uint16]32); $writer.Write([uint32]$item.Bytes.Length); $writer.Write([uint32]$offset)
    $offset += $item.Bytes.Length
}
foreach ($item in $icoImages) { $writer.Write([byte[]]$item.Bytes) }
$writer.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $iconDir "icon.ico"), $icoStream.ToArray())
$writer.Dispose(); $icoStream.Dispose()
