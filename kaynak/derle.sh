#!/bin/bash
# Linux'ta kurulum dosyalarını üretir. Gerekenler: npm i, sesler/ klasörü, rcodesign (RC).
set -e; V=$(node -p "require('./package.json').dependencies['sherpa-onnx-node']"); rm -rf cikti
hazirla(){ rm -rf node_modules/sherpa-onnx-{linux,win,darwin}-*; (cd /tmp && npm pack sherpa-onnx-$1@$V >/dev/null 2>&1 && rm -rf x && mkdir x && tar xzf sherpa-onnx-$1-$V.tgz -C x); mv /tmp/x/package node_modules/sherpa-onnx-$1; }
hazirla win-x64; npx electron-builder --win dir --x64 -c.directories.output=cikti/win >/tmp/b1 2>&1
export NSISDIR=$(ls -d ~/.cache/electron-builder/nsis-3.0.4.1/*/ | head -1); NSISDIR=${NSISDIR%/}; "$NSISDIR/linux/makensis" -INPUTCHARSET UTF8 -V2 build/kur.nsi
for a in arm64:mac-arm64:Apple-Silicon x64:mac:Intel; do IFS=: read k d n <<<"$a"; hazirla darwin-$k; npx electron-builder --mac dir --$k -c.directories.output=cikti/mac >/tmp/b2 2>&1; "$RC" sign "cikti/mac/$d/Soru Anlatici.app" >/dev/null 2>&1; (cd cikti/mac/$d && zip -qry9 ../../Soru-Anlatici-Mac-$n.zip "Soru Anlatici.app"); done
