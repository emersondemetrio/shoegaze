#!/bin/sh
# Starts PocketBase in a plain Alpine container. The program is the official one. It is checked, and kept in the volume.
# PocketBase left GitHub in October 2026. New versions: https://ganigeorgiev.com/pocketbase/pocketbase/releases
# To update: read the changelog, change V and SUM (checksums.txt next to the zip), run db/test.mjs, restart.
set -e
V=0.44.0
SUM=0faf1f63189a89603050739ae7242db383112c076a7fb40edeb5cea052e41bd0
if [ ! -x /pb/bin/pocketbase-$V ]; then
  mkdir -p /pb/bin /tmp/pb && cd /tmp/pb
  wget -qO pb.zip https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v$V/pocketbase_${V}_linux_amd64.zip
  echo "$SUM  pb.zip" | sha256sum -c -
  unzip -oq pb.zip pocketbase && mv pocketbase /pb/bin/pocketbase-$V && chmod +x /pb/bin/pocketbase-$V
fi
# A copy of everything before the tables change. Nothing runs yet, so the files are whole.
M=$(ls /pb/code/pb_migrations | md5sum | cut -c1-8)
if [ -f /pb/data/data.db ] && [ ! -d /pb/before-$M ]; then cp -r /pb/data /pb/copying && mv /pb/copying /pb/before-$M; fi
exec /pb/bin/pocketbase-$V serve --http=0.0.0.0:8090 --dir=/pb/data --hooksDir=/pb/code/pb_hooks --migrationsDir=/pb/code/pb_migrations --automigrate=false --hooksWatch=false --origins="${ORIGINS:-https://shoegaze.io}"
