$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$outDir = Join-Path (Get-Location) "src\assets\workshop\croquis"
$views = @("front", "top", "rear", "left", "right")
foreach ($v in $views) {
  $src = Join-Path $outDir ("view-$v-source.png")
  if (-not (Test-Path $src)) { throw "Missing $src" }
  $im = [System.Drawing.Bitmap]::FromFile($src)
  $maxW = 480
  $scale = [Math]::Min(1.0, $maxW / [double]$im.Width)
  $nw = [int][Math]::Round($im.Width * $scale)
  $nh = [int][Math]::Round($im.Height * $scale)
  $bmp = New-Object System.Drawing.Bitmap $nw, $nh, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  for ($y = 0; $y -lt $nh; $y++) {
    for ($x = 0; $x -lt $nw; $x++) {
      $sx = [int]($x / $scale)
      $sy = [int]($y / $scale)
      if ($sx -ge $im.Width) { $sx = $im.Width - 1 }
      if ($sy -ge $im.Height) { $sy = $im.Height - 1 }
      $c = $im.GetPixel($sx, $sy)
      $lum = ($c.R + $c.G + $c.B) / 3.0
      if ($lum -lt 28 -and [Math]::Abs([int]$c.R - [int]$c.G) -lt 12 -and [Math]::Abs([int]$c.G - [int]$c.B) -lt 12) {
        $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
      } else {
        $bmp.SetPixel($x, $y, $c)
      }
    }
  }
  $im.Dispose()
  $png = Join-Path $outDir ("view-$v.png")
  $bmp.Save($png, [System.Drawing.Imaging.ImageFormat]::Png)
  $jpgBmp = New-Object System.Drawing.Bitmap $nw, $nh
  $g = [System.Drawing.Graphics]::FromImage($jpgBmp)
  $g.Clear([System.Drawing.Color]::White)
  $g.DrawImage($bmp, 0, 0, $nw, $nh)
  $g.Dispose()
  $jpg = Join-Path $outDir ("view-$v.jpg")
  $codecs = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()
  $jpegCodec = $codecs | Where-Object { $_.MimeType -eq "image/jpeg" }
  $ep = New-Object System.Drawing.Imaging.EncoderParameters 1
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, 88L)
  $jpgBmp.Save($jpg, $jpegCodec, $ep)
  $jpgBmp.Dispose()
  $bmp.Dispose()
  $pngLen = (Get-Item $png).Length
  $jpgLen = (Get-Item $jpg).Length
  Write-Output "$v ${nw}x${nh} png=$pngLen jpg=$jpgLen"
}
