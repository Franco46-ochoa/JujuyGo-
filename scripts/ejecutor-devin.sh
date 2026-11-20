#!/usr/bin/env bash
# Ejecutor local para ./slices: Devin CLI en modo no interactivo.
# Recibe el prompt completo en $SLICES_PROMPT (lo arma slices).
# Modelo por defecto: swe-2-high (Free). Se puede pisar con SLICES_DEVIN_MODEL.
set -euo pipefail

f="$(mktemp "${TMPDIR:-/tmp}/slices-prompt-XXXXXX")"
printf '%s' "${SLICES_PROMPT:-}" > "$f"

devin --prompt-file "$f" --print \
  --model "${SLICES_DEVIN_MODEL:-swe-2-high}" \
  --permission-mode dangerous \
  --respect-workspace-trust false

rc=$?
rm -f "$f"
exit $rc
