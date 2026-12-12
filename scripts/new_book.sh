#!/usr/bin/env bash
# Usage: scripts/new_book.sh <slug>   — scaffold books/<slug> from books/_template
set -euo pipefail
slug="${1:?usage: new_book.sh <slug>}"
root="$(cd "$(dirname "$0")/.." && pwd)"
[ -e "$root/books/$slug" ] && { echo "books/$slug already exists" >&2; exit 1; }
cp -R "$root/books/_template" "$root/books/$slug"
sed -i '' "s/book_template_progress_v1/${slug}_progress_v1/" "$root/books/$slug/index.ts"
echo "Created books/$slug. Next: python3 scripts/epub_to_raw.py <epub> $slug, then follow docs/PIPELINE.md"
