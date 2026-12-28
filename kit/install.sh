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
# The kit path is the replacement text of sed "s|{{KIT}}|…|g": escape \, & and | so they stay literal.
escape_sed_repl() { printf '%s' "$1" | sed 's/[\\&|]/\\&/g'; }
dest_repl="$(escape_sed_repl "$dest")"

if [ "$(readlink -f "$src")" = "$(readlink -f "$dest" 2> /dev/null || true)" ]; then
  echo "install: the source and the destination are the same folder: $dest" >&2
  exit 1
fi

home_existed=0
if [ -e "$home_dir" ]; then
  home_existed=1
fi
mkdir -p "$home_dir" "$bin_dir"

# The usage store requires the kit folder to be private. The default folder and any folder this run creates become 700;
# an existing custom folder is left as it is, and a warning names it when it is not private.
if [ "$home_dir" = "$HOME/.flucastr" ] || [ "$home_existed" = 0 ]; then
  chmod 700 "$home_dir"
else
  home_mode="$(ls -ld "$home_dir" | cut -c2-10)"
  if [ "$home_mode" != "rwx------" ]; then
    echo "Warning: $home_dir is not private (mode $home_mode); the usage store needs it at 700 (chmod 700 $home_dir)." >&2
  fi
fi

# Build the new copy beside the installed kit; the installed kit stays untouched until the copy is complete.
stage="$home_dir/kit.new.$$"
prev="$home_dir/kit.prev"
trap 'rm -rf "$stage"' EXIT

cp -R "$src" "$stage"
rm -f "$stage/install.sh"
# Resolve the builder's kit paths so a separately launched subagent can follow them.
sed -i "s|{{KIT}}|$dest_repl|g" "$stage/agents/builder.md"

# Swap in the complete copy. If the second move fails, put the previous kit back.
if [ -e "$dest" ]; then
  rm -rf "$prev"
  mv "$dest" "$prev"
fi
if ! mv "$stage" "$dest"; then
  if [ -e "$prev" ]; then
    mv "$prev" "$dest"
  fi
  echo "install: could not put the new kit in $dest; the previous kit was restored" >&2
  exit 1
fi
rm -rf "$prev"

# pi-subagents discovers agent definitions from Pi's agents directory.
pi_agent_dir="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
pi_agents="$pi_agent_dir/agents"
pi_builder="$pi_agents/flucastr-builder.md"
mkdir -p "$pi_agents"
# Preserve the caller's temporary directory when it is usable; fall back to
# mktemp's default only when TMPDIR cannot be used. Do not create TMPDIR.
expected="$(mktemp 2>/dev/null)" || expected="$(unset TMPDIR; mktemp)"
sed "s|{{KIT}}|$dest_repl|g" "$dest/agents/flucastr-builder.md" > "$expected"
# A file is a published version when, with the kit path put back to {{KIT}}, its cksum is listed in the shipped list.
# The fingerprint is not a security check: it only tells an unedited published copy from an edited or foreign file.
shipped="$dest/agents/flucastr-builder.shipped"
is_shipped_version() {
  # B139.2: the subagentOnlyExtensions line of the Pi agent holds the kit's guard path (a path may contain spaces).
  fingerprint="$(sed -e 's|`[^`]*/agents/builder.md`|`{{KIT}}/agents/builder.md`|g' -e 's|`[^`]*/directives/handoff.md`|`{{KIT}}/directives/handoff.md`|g' -e 's|^subagentOnlyExtensions: .*/extensions/builder-write-guard\.ts$|subagentOnlyExtensions: {{KIT}}/extensions/builder-write-guard.ts|' "$1" | cksum | awk '{print $1, $2}')"
  grep -qxF "$fingerprint" "$shipped" 2> /dev/null
}
if [ -e "$pi_builder" ] || [ -L "$pi_builder" ]; then
  if [ -f "$pi_builder" ] && cmp -s "$expected" "$pi_builder"; then
    echo "pi-subagents agent already installed: $pi_builder"
  elif [ -f "$pi_builder" ] && [ ! -L "$pi_builder" ] && is_shipped_version "$pi_builder"; then
    cp "$expected" "$pi_builder"
    echo "pi-subagents agent updated: $pi_builder"
  else
    echo "Warning: pi-subagents agent conflict; leaving existing $pi_builder unchanged." >&2
    echo "It may be outdated: delete it and reinstall to take the kit's version." >&2
  fi
else
  cp "$expected" "$pi_builder"
  echo "pi-subagents agent installed: $pi_builder"
fi
rm -f "$expected"

# A link is ours when it points to …/kit/bin/<command>, from this install or another one.
is_our_link() {
  [ -L "$1" ] && case "$(readlink "$1")" in */kit/bin/"$2") return 0 ;; esac
  return 1
}

linked=""
for cmd in claude-flucastr codex-flucastr pi-flucastr; do
  link="$bin_dir/$cmd"
  if [ -e "$link" ] || [ -L "$link" ]; then
    if ! is_our_link "$link" "$cmd"; then
      echo "Warning: $link already exists and is not a Flucastr link; leaving it unchanged." >&2
      continue
    fi
  fi
  ln -sf "$dest/bin/$cmd" "$link"
  linked="$linked${linked:+, }$cmd"
done

echo "Kit installed in $dest"
if [ -n "$linked" ]; then
  echo "Commands linked in $bin_dir: $linked"
else
  echo "No commands linked in $bin_dir"
fi
case ":$PATH:" in
  *":$bin_dir:"*) ;;
  *) echo "Warning: $bin_dir is not in your PATH." >&2 ;;
esac

# A reinstall leaves only this version: remove what the previous one left outside the kit folder.
if command -v node > /dev/null; then
  node "$src/remove-previous.mjs" "$bin_dir" || echo "Warning: could not remove the previous version's leftovers." >&2
else
  echo "Warning: Node.js not found; the previous version's leftovers were not removed." >&2
fi
