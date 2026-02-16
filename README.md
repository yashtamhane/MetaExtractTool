# MetaExtract

A CLI tool that analyzes and strips metadata from images and videos. Everything runs locally — no uploads, no servers.

## Setup

**Requirements:** [Node.js](https://nodejs.org/) 18+ and optionally [FFmpeg](https://ffmpeg.org/) for video support.

```bash
git clone https://github.com/yashtamhane/MetaExtractTool.git
cd MetaExtractTool
npm install
```

For video cleaning, install FFmpeg:
```bash
brew install ffmpeg        # macOS
sudo apt install ffmpeg    # Ubuntu/Debian
choco install ffmpeg       # Windows
```

## Usage

### Interactive mode

Run without arguments to get a menu-driven interface:

```
$ node bin/metaextract.js

  ╔╦╗╔═╗╔╦╗╔═╗╔═╗═╗ ╦╔╦╗╦═╗╔═╗╔═╗╔╦╗
  ║║║║╣  ║ ╠═╣║╣ ╔╩╦╝ ║ ╠╦╝╠═╣║   ║   v1.0.0
  ╩ ╩╚═╝ ╩ ╩ ╩╚═╝╩ ╚═ ╩ ╩╚═╩ ╩╚═╝ ╩   Privacy-first metadata CLI

  ────────────────────────────────────────────────────────
  [1] Analyze metadata
  [2] Clean metadata
  [3] Compare files
  [0] Exit
  ────────────────────────────────────────────────────────

  Select >
```

### Direct commands

```bash
# Analyze metadata
node bin/metaextract.js analyze photo.jpg
node bin/metaextract.js analyze photo.jpg --verbose
node bin/metaextract.js analyze photo.jpg --json

# Clean metadata (creates clean_photo.jpg)
node bin/metaextract.js clean photo.jpg
node bin/metaextract.js clean photo.jpg --output ./cleaned/
node bin/metaextract.js clean photo.jpg --overwrite

# Compare original vs cleaned
node bin/metaextract.js compare photo.jpg clean_photo.jpg
```

## Supported Formats

| Type | Formats |
|------|---------|
| Images | JPEG, PNG, WebP, TIFF, HEIC/HEIF, AVIF |
| Videos | MP4, MOV, AVI, MKV, WebM (requires FFmpeg) |

## How It Works

- **Analyze** — Parses EXIF, XMP, IPTC metadata using [ExifReader](https://github.com/mattiasw/exifreader) and assigns a privacy risk score (GPS = high risk, camera serial/lens = medium, timestamps = low)
- **Clean** — Re-encodes images via [Sharp](https://sharp.pixelplumbing.com/) to produce a fresh file with zero metadata. Videos are processed with FFmpeg's `-map_metadata -1`
- **Compare** — Shows a side-by-side breakdown of metadata before and after cleaning

## Note for macOS users

If you get `EPERM: operation not permitted` errors, your terminal needs file access permissions. Go to **System Settings → Privacy & Security → Full Disk Access** and enable your terminal app, then restart it.

## License

[MIT](LICENSE)
