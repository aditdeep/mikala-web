#!/bin/bash
# Deploy satu app ke server Mikala: ./deploy-vps.sh mgm|mga|klien|mitra|internal
# Build di laptop (RAM server kecil), kirim hasil standalone, restart service mikala-<app>.
set -euo pipefail
APP=${1:?pakai: ./deploy-vps.sh <mgm|mga|klien|mitra|internal>}
SERVER=ubuntu@43.133.129.215
cd "$(dirname "$0")/apps/$APP"

export NEXT_STANDALONE=1
export NEXT_PUBLIC_API_URL=https://api.mikalaglobalmedika.com/api
export NEXT_PUBLIC_PUSHER_APP_KEY=86f1a3b50427fd013312   # key publik (sama dgn backend), bukan secret
export NEXT_PUBLIC_PUSHER_APP_CLUSTER=ap1

rm -rf .next
npx next build
S=.next/standalone
cp -R .next/static "$S/apps/$APP/.next/static"
cp -R public "$S/apps/$APP/public"

# rsync --delete: file lama yg sudah tidak ada ikut dibuang
rsync -az --delete "$S/" "$SERVER:/var/www/mikala-$APP/"
ssh "$SERVER" "sudo systemctl restart mikala-$APP && sleep 2 && systemctl is-active mikala-$APP"
