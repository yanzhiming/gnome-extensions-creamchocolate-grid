#!/usr/bin/env bash
# SPDX-License-Identifier: LicenseRef-MITNC-1.0
set -euo pipefail

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
extension_dir="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/cream-chocolate@yanzhiming.com"
schema=org.gnome.shell.extensions.cream-chocolate.gschema.xml

for file in extension.js prefs.js metadata.json stylesheet-light.css stylesheet-dark.css; do
  install -Dm644 "$project_dir/$file" "$extension_dir/$file"
done

install -Dm644 "$project_dir/schemas/$schema" "$extension_dir/schemas/$schema"
glib-compile-schemas --strict "$extension_dir/schemas"

printf '已安装 Cream & Chocolate Grid。重新登录后可在 GNOME 扩展中启用。\n'
