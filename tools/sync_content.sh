#!/bin/bash
# 데이터셋 저장소(iching-daily-dataset) → 앱 content/ 동기화 (D12)
# 해설 수정은 데이터셋 저장소에서 하고, 앱 릴리즈 전에 이 스크립트로 가져온다.
# 사용법: tools/sync_content.sh [데이터셋 경로]   (기본: ../iching-daily-dataset)
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DATASET_DIR="${1:-$APP_DIR/../iching-daily-dataset}"

if [ ! -f "$DATASET_DIR/data/hexagrams.base.json" ]; then
  echo "데이터셋을 찾을 수 없습니다: $DATASET_DIR" >&2
  echo "사용법: tools/sync_content.sh /path/to/iching-daily-dataset" >&2
  exit 1
fi

cp "$DATASET_DIR/data/hexagrams.base.json" "$APP_DIR/content/hexagrams.base.json"
cp "$DATASET_DIR"/data/ko/*.json "$APP_DIR/content/ko/hexagrams/"
cp "$DATASET_DIR"/data/en/*.json "$APP_DIR/content/en/hexagrams/"

node "$APP_DIR/tools/validate.js"
echo "동기화 완료: $DATASET_DIR → content/ (검증 통과)"
