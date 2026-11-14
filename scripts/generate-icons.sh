#!/usr/bin/env bash
# Regenera los PNG del icono y del splash desde los SVG de design/.
# Requiere rsvg-convert e ImageMagick, y la fuente Liberation Sans Bold
# (o DejaVu Sans Bold como reemplazo) para el "Bs" de la moneda.
set -euo pipefail

cd "$(dirname "$0")/.."

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Icono principal: debe quedar opaco, sin canal alfa.
rsvg-convert -w 1024 -h 1024 design/icon.svg -o "$tmp/icon.png"
magick "$tmp/icon.png" -background '#0B3B2A' -alpha remove -alpha off -define png:color-type=2 assets/icon.png

# Capas del icono adaptativo de Android.
rsvg-convert -w 1024 -h 1024 design/icon-foreground.svg -o assets/android-icon-foreground.png
rsvg-convert -w 1024 -h 1024 design/icon-monochrome.svg -o assets/android-icon-monochrome.png

# Splash: PNG transparente, como exige expo-splash-screen.
rsvg-convert -w 1024 -h 1024 design/icon-splash.svg -o assets/splash-icon.png

# Favicon web: opaco para que no se vea el fondo del navegador.
rsvg-convert -w 48 -h 48 design/icon-favicon.svg -o "$tmp/favicon.png"
magick "$tmp/favicon.png" -background '#0B3B2A' -alpha remove -alpha off -define png:color-type=2 assets/favicon.png
