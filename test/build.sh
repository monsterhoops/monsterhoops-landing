#!/bin/sh
# 저장 공간이 연결된 상태처럼 빌드해요(빈 폴더). 그래야 페이지에 '글이 바뀌면 새로 만들기' 표시가 붙어요
rm -rf .next/server .next/cache/fetch-cache; mkdir -p /tmp/mh-empty && ADMIN_TEST_DIR=/tmp/mh-empty npx next build
