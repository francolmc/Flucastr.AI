#!/usr/bin/env bash
# Install the Flucastr kit: copy this kit to a fixed place and link its commands into the PATH.
#
# Usage: kit/install.sh
# Env:   FLUCASTR_HOME  where the kit is copied   (default: ~/.flucastr)
#        FLUCASTR_BIN   where commands are linked (default: ~/.local/bin)
#
# Safe to run again: it replaces the installed kit, including models.conf (edit it in the source kit).
set -euo pipefail

src="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"
home_dir="${FLUCASTR_HOME:-$HOME/.flucastr}"
bin_dir="${FLUCASTR_BIN:-$HOME/.local/bin}"
dest="$home_dir/kit"

if [ "$(readlink -f "$src")" = "$(readlink -f "$dest" 2> /dev/null || true)" ]; then
  echo "install: the source and the destination are the same folder: $dest" >&2
  exit 1
fi

mkdir -p "$home_dir" "$bin_dir"

rm -rf "$dest"
cp -R "$src" "$dest"
rm -f "$dest/install.sh"

for cmd in claude-flucastr codex-flucastr pi-flucastr; do
  ln -sf "$dest/bin/$cmd" "$bin_dir/$cmd"
done

echo "Kit installed in $dest"
echo "Commands linked in $bin_dir: claude-flucastr, codex-flucastr, pi-flucastr"
case ":$PATH:" in
  *":$bin_dir:"*) ;;
  *) echo "Warning: $bin_dir is not in your PATH." >&2 ;;
esac
