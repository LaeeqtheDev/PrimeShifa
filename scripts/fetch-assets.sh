#!/usr/bin/env bash
# Downloads the original images/icons from the reference design into public/images,
# replacing the placeholder files that ship with this project.
# Usage:  npm run fetch-assets
set -u
BASE="${1:-https://physiotherapy-care-clinic.vercel.app/images}"
DEST="$(cd "$(dirname "$0")/.." && pwd)/public/images"
mkdir -p "$DEST"

files=(
  loader.svg logo.svg footer-logo.svg
  icon-phone.svg icon-mail.svg icon-location.svg icon-phone-header-btn.svg
  icon-benefits-{1..3}.svg icon-about-list-{1..3}.svg about-circle-logo.svg
  icon-service-{1..6}.svg icon-rehab-benefits-{1..6}.svg
  arrow-readmore-btn.svg arrow-long-white.svg
  hero-bg.jpg hero-bg-2.jpg
  about-us-img-{1..4}.jpg about-trusted-customer-img.png
  service-img-{1..6}.jpg how-work-img-{1..4}.jpg
  quality-treatment-img.jpg pricing-bg.jpg
  team-{1..4}.jpg author-{1..4}.jpg post-{1..3}.jpg
)

ok=0; fail=0
for f in "${files[@]}"; do
  if curl -fsSL --retry 2 -o "$DEST/$f.tmp" "$BASE/$f"; then
    mv "$DEST/$f.tmp" "$DEST/$f"; ok=$((ok+1))
  else
    rm -f "$DEST/$f.tmp"; echo "  ! could not fetch $f (placeholder kept)"; fail=$((fail+1))
  fi
done
echo "Fetched $ok files, $fail failed."
