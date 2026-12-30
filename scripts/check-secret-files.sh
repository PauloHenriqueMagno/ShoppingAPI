#!/usr/bin/env bash
# Fail if a tracked file uses a secret filename. Contents are scanned separately by Gitleaks.
set -euo pipefail

failed=0

if ! tracked_files="$(git ls-files)"; then
  echo "Failed to list tracked files." >&2
  exit 1
fi

while IFS= read -r file; do
  [ -n "$file" ] || continue
  base="$(basename "$file")"
  case "$base" in
    .env|.env.local|.env.test|.env.production|.shopping_api_db_pass)
      echo "Tracked secret file: $file"
      failed=1
      ;;
    .env.*)
      if [ "$base" != ".env.example" ]; then
        echo "Tracked secret file: $file"
        failed=1
      fi
      ;;
  esac
done <<< "$tracked_files"

if [ "$failed" -ne 0 ]; then
  echo "Secret files must not be tracked."
  exit 1
fi

echo "No tracked secret files found."
