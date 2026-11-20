#!/usr/bin/env bash
# wt-db.sh — asigna una base descartable del pool a este worktree (B-01).
#
# Corre desde PREPARAR de slices.conf, con cwd = raiz del worktree y RAIZ =
# checkout principal. Hace, en orden:
#   1. Toma el primer numero libre de .slices/db-pool/NN.lock (01..04).
#   2. Vacía esa base (schema public) y corre las migraciones.
#   3. Escribe backend/.env mínimo: PORT + DATABASE_URL_TEST del pool.
#      Nunca escribe DATABASE_URL ni DATABASE_URL_PROD.
# Si no hay slot libre o la base no responde, sale con error y slices
# descarta el worktree.
set -euo pipefail

WT="$(basename "$PWD")"
POOL_DIR="$RAIZ/.slices/db-pool"
PSQL="/c/Program Files/PostgreSQL/18/bin/psql"
[[ -x "$PSQL" ]] || PSQL="$(command -v psql)"

PASS="$(grep -E '^JUJUYGO_WT_PASSWORD=' "$RAIZ/backend/.env" | head -1 | cut -d= -f2- | tr -d '\r' || true)"
[[ -n "$PASS" ]] || { echo "wt-db: falta JUJUYGO_WT_PASSWORD en backend/.env raiz"; exit 1; }

mkdir -p "$POOL_DIR"
NN=""
for n in 01 02 03 04; do
  if mkdir "$POOL_DIR/$n.lock" 2>/dev/null; then
    echo "$WT" > "$POOL_DIR/$n.lock/owner"
    NN="$n"; break
  fi
done
[[ -n "$NN" ]] || { echo "wt-db: no hay bases libres en el pool (01-04)"; exit 1; }
echo "wt-db: $WT -> jujuygo_test_wt_$NN"

DB="jujuygo_test_wt_$NN"
URL="postgres://jujuygo_wt:${PASS}@localhost:5432/${DB}"
export PGPASSWORD="$PASS"

# Vaciar la base (jujuygo_wt es duena). El schema descartable queda intacto.
"$PSQL" -w -U jujuygo_wt -h localhost -d "$DB" -v ON_ERROR_STOP=1 \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" >/dev/null

# .env minimo del worktree: solo lo que los tests necesitan.
# Se escribe ANTES de migrar y se pasa la URL explicita a migrate.js por si
# quedara un .env viejo con DATABASE_URL.
cat > "$PWD/backend/.env" <<EOF
PORT=3000
DATABASE_URL_TEST=${URL}
EOF

# Migraciones (el trabajo del worktree puede agregarlas despues en su rama;
# aca queda el esquema de master para los tests).
(cd "$PWD/backend" && node src/migrate.js "$URL" >/dev/null)

echo "wt-db: $WT listo con $DB"
