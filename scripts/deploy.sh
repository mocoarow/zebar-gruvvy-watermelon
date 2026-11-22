#!/usr/bin/env bash
set -euo pipefail

pack_name="bar-gruvvy-claude"
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
win_home="$(wslpath "$(cmd.exe /c 'echo %USERPROFILE%' 2>/dev/null | tr -d '\r')")"
dest="$win_home/.glzr/zebar/$pack_name"

if command -v mise >/dev/null 2>&1; then
	mise -C "$repo" exec -- pnpm -C "$repo" build
else
	pnpm -C "$repo" build
fi

rm -rf "$dest"
mkdir -p "$dest"
cp -r "$repo/zpack.json" "$repo/LICENSE" "$repo/dist" "$repo/scripts" "$dest/"
echo "deployed to $dest"
