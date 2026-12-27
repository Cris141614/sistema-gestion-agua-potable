#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Misma version y huella que fija package-lock.json
entry=$(grep -A 3 '"node_modules/@supabase/cli-linux-x64": {' package-lock.json)
field() { sed -n "s/.*\"$1\": \"\([^\"]*\)\".*/\1/p" <<<"$entry"; }
version=$(field version)
home="$HOME/.local/share/supabase-cli"
cli="$home/$version/supabase"

# Las imagenes son publicas: evita el ayudante de credenciales de Docker Desktop, que puede fallar en WSL
export DOCKER_CONFIG="$home/docker"
mkdir -p "$DOCKER_CONFIG"

if ! docker info >/dev/null 2>&1; then
  echo 'Ubuntu no puede usar Docker. Abre Docker Desktop y revisa Settings, Resources, WSL integration.' >&2
  exit 1
fi

if [ ! -x "$cli" ]; then
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  echo "Descargando Supabase CLI $version..." >&2
  curl -fsSL -o "$tmp/cli.tgz" "$(field resolved)"
  hash=$(field integrity | sed 's/^sha512-//' | base64 -d | od -An -tx1 -v | tr -d ' \n')
  echo "$hash  $tmp/cli.tgz" | sha512sum -c --quiet
  tar -xzf "$tmp/cli.tgz" -C "$tmp"
  mkdir -p "$home/$version"
  mv "$tmp/package/bin/supabase" "$cli"
fi

"$cli" "$@"
