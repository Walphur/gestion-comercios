/**
 * Copia los PNG originales del usuario y genera JPG/PNG con fondo negro → transparente.
 * No inventa dibujos: solo limpia el fondo para integrar en claro/oscuro.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const outDir = path.join(root, "src/assets/workshop/croquis");
fs.mkdirSync(outDir, { recursive: true });

const srcMap = {
  front:
    "C:/Users/User/.grok/agent-host-daemon/projects/f-Juan-Archivos-Apps-de-gestion-Kiosco-y-comercios/assets/01-frente-9b7c7340-a01b-41aa-97f0-30fda6cf0252.png",
  top: "C:/Users/User/.grok/agent-host-daemon/projects/f-Juan-Archivos-Apps-de-gestion-Kiosco-y-comercios/assets/02-superior-5a330255-4c93-485b-9b92-a0257a5e6dbd.png",
  rear: "C:/Users/User/.grok/agent-host-daemon/projects/f-Juan-Archivos-Apps-de-gestion-Kiosco-y-comercios/assets/03-trasera-86224425-a545-474c-a1d8-2045b958f433.png",
  left: "C:/Users/User/.grok/agent-host-daemon/projects/f-Juan-Archivos-Apps-de-gestion-Kiosco-y-comercios/assets/04-lateral-izquierdo-ffe211ae-533e-49e4-a6fe-61906eb94a27.png",
  right:
    "C:/Users/User/.grok/agent-host-daemon/projects/f-Juan-Archivos-Apps-de-gestion-Kiosco-y-comercios/assets/05-lateral-derecho-b8a36789-74d4-4af9-99d5-d801268b43b1.png",
};

for (const [view, src] of Object.entries(srcMap)) {
  if (!fs.existsSync(src)) throw new Error("Missing " + src);
  const dest = path.join(outDir, `view-${view}-source.png`);
  fs.copyFileSync(src, dest);
  console.log("copied", view, "→", dest);
}

// PowerShell .NET: black → alpha, resize max 480, save PNG + white-bg JPG for phone data-uri size
const ps = `
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$outDir='${outDir.replace(/'/g, "''")}'
$views=@('front','top','rear','left','right')
foreach($v in $views){
  $src=Join-Path $outDir ("view-$v-source.png")
  $im=[System.Drawing.Bitmap]::FromFile($src)
  $maxW=480
  $scale=[Math]::Min(1.0, $maxW / [double]$im.Width)
  $nw=[int][Math]::Round($im.Width*$scale)
  $nh=[int][Math]::Round($im.Height*$scale)
  $bmp=New-Object System.Drawing.Bitmap $nw,$nh,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb
  for($y=0;$y -lt $nh;$y++){
    for($x=0;$x -lt $nw;$x++){
      $sx=[int]($x/$scale); $sy=[int]($y/$scale)
      if($sx -ge $im.Width){$sx=$im.Width-1}; if($sy -ge $im.Height){$sy=$im.Height-1}
      $c=$im.GetPixel($sx,$sy)
      # Near-black background → transparent (keep car body white / glass / lines)
      $lum=($c.R+$c.G+$c.B)/3.0
      if($lum -lt 28 -and [Math]::Abs([int]$c.R-[int]$c.G) -lt 12 -and [Math]::Abs([int]$c.G-[int]$c.B) -lt 12){
        $bmp.SetPixel($x,$y,[System.Drawing.Color]::FromArgb(0,0,0,0))
      } else {
        $bmp.SetPixel($x,$y,$c)
      }
    }
  }
  $im.Dispose()
  $png=Join-Path $outDir ("view-$v.png")
  $bmp.Save($png,[System.Drawing.Imaging.ImageFormat]::Png)
  # JPG on white for compact phone embed
  $jpgBmp=New-Object System.Drawing.Bitmap $nw,$nh
  $g=[System.Drawing.Graphics]::FromImage($jpgBmp)
  $g.Clear([System.Drawing.Color]::White)
  $g.DrawImage($bmp,0,0,$nw,$nh)
  $g.Dispose()
  $jpg=Join-Path $outDir ("view-$v.jpg")
  $codecs=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()
  $jpegCodec=$codecs | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $ep=New-Object System.Drawing.Imaging.EncoderParameters 1
  $ep.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, 88L)
  $jpgBmp.Save($jpg,$jpegCodec,$ep)
  $jpgBmp.Dispose(); $bmp.Dispose()
  Write-Output ("$v ${nw}x${nh} png=$((Get-Item $png).Length) jpg=$((Get-Item $jpg).Length)")
}
`;
const r = spawnSync("powershell", ["-NoProfile", "-Command", ps], {
  encoding: "utf8",
  maxBuffer: 20 * 1024 * 1024,
});
if (r.status !== 0) {
  console.error(r.stdout, r.stderr);
  process.exit(r.status || 1);
}
console.log(r.stdout);

// data URIs from JPG (compact) for phone worker
const views = ["front", "rear", "top", "left", "right"];
const out = {};
let total = 0;
for (const v of views) {
  const buf = fs.readFileSync(path.join(outDir, `view-${v}.jpg`));
  out[v] = "data:image/jpeg;base64," + buf.toString("base64");
  total += out[v].length;
  console.log(v, Math.round(buf.length / 1024) + "KB");
}
fs.writeFileSync(path.join(outDir, "croquis-data-uris.json"), JSON.stringify(out));
console.log("total b64", Math.round(total / 1024) + "KB");
