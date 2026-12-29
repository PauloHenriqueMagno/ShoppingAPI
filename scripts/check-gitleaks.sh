#!/usr/bin/env bash
# Scan git history with the same pinned Gitleaks CLI used in CI.
set -euo pipefail

GITLEAKS_VERSION="8.30.1"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CACHE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/shopping-api-gitleaks/${GITLEAKS_VERSION}"
BIN="$CACHE_DIR/gitleaks"

os="$(uname -s)"
arch="$(uname -m)"

case "$os" in
  Linux) platform="linux" ;;
  Darwin) platform="darwin" ;;
  *)
    echo "Unsupported OS for Gitleaks: $os" >&2
    exit 1
    ;;
esac

case "$arch" in
  x86_64|amd64) archive_arch="x64" ;;
  aarch64|arm64) archive_arch="arm64" ;;
  *)
    echo "Unsupported architecture for Gitleaks: $arch" >&2
    exit 1
    ;;
esac

archive="gitleaks_${GITLEAKS_VERSION}_${platform}_${archive_arch}.tar.gz"
ARCHIVE_PATH="$CACHE_DIR/$archive"

case "$archive" in
  gitleaks_8.30.1_linux_x64.tar.gz)
    checksum="551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb"
    ;;
  gitleaks_8.30.1_linux_arm64.tar.gz)
    checksum="e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080"
    ;;
  gitleaks_8.30.1_darwin_x64.tar.gz)
    checksum="dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709"
    ;;
  gitleaks_8.30.1_darwin_arm64.tar.gz)
    checksum="b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5"
    ;;
  *)
    echo "No pinned checksum for $archive" >&2
    exit 1
    ;;
esac

verify_checksum() {
  local file="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    echo "$checksum  $file" | sha256sum -c -
  else
    echo "$checksum  $file" | shasum -a 256 -c -
  fi
}

mkdir -p "$CACHE_DIR"

if [ ! -f "$ARCHIVE_PATH" ]; then
  tmp_download="$(mktemp -d)"
  curl -fsSL "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/${archive}" -o "$tmp_download/$archive"
  verify_checksum "$tmp_download/$archive"
  mv "$tmp_download/$archive" "$ARCHIVE_PATH"
  rm -rf "$tmp_download"
fi

# Re-check the pinned archive on every run. Do not trust a cached binary by itself.
verify_checksum "$ARCHIVE_PATH"

tmp_extract="$(mktemp -d)"
trap 'rm -rf "$tmp_extract"' EXIT
tar -xzf "$ARCHIVE_PATH" -C "$tmp_extract" gitleaks
chmod +x "$tmp_extract/gitleaks"
mv "$tmp_extract/gitleaks" "$BIN"
chmod +x "$BIN"

cd "$ROOT"
"$BIN" git --redact
