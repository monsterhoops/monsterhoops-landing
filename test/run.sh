#!/bin/sh
# 사용법: sh test/run.sh md   (test/md.test.tsx를 묶어서 돌려요)
npx esbuild test/$1.test.ts* --bundle --platform=node --format=esm --packages=external --jsx=automatic --alias:@=. --outfile=node_modules/.cache/$1.mjs --log-level=error && node node_modules/.cache/$1.mjs
