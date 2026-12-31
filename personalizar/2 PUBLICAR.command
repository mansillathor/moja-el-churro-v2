#!/bin/bash
# Doble clic: sube los cambios de la carpeta "personalizar" a la web. Pregunta antes
cd "$(dirname "$0")/.." || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
CUENTA=mansillathor
WEB=https://mansillathor.github.io/moja-el-churro-v2/
fin() { echo; echo "$1"; echo; read -r -p "Pulsa Enter para cerrar."; exit "$2"; }
clear 2>/dev/null
echo "REVISANDO LA CARPETA..."
node comprobar.mjs --limpiar || fin "NO SE HA PUBLICADO NADA. Arregla lo de arriba y vuelve a intentarlo." 1
[ -d node_modules ] || npm ci
npm run build >/tmp/moja-v2-build.log 2>&1 || { tail -20 /tmp/moja-v2-build.log; fin "NO SE HA PUBLICADO NADA: el juego no compila." 1; }

[ "$(git branch --show-current)" = main ] || fin "NO SE HA PUBLICADO NADA: el proyecto no está en la rama main." 1
git diff --cached --quiet || fin "NO SE HA PUBLICADO NADA: hay otros cambios a medias en el proyecto." 1
[ -z "$(git status --porcelain -- src public index.html package.json package-lock.json vite.config.ts propias.mjs)" ] || fin "NO SE HA PUBLICADO NADA: hay cambios del código sin terminar. Pide que se publiquen antes." 1
git add personalizar
if git diff --cached --quiet && [ -z "$(git log origin/main..main --oneline)" ]; then fin "No hay cambios que publicar." 0; fi
echo; echo "SE VA A PUBLICAR:"; git -c core.quotepath=off diff --cached --name-status | sed 's/^M/  cambiado /;s/^A/  nuevo    /;s/^D/  borrado  /'
git log origin/main..main --format='  pendiente de antes: %s'

# Ni archivos .env, ni claves, ni correos
if git diff --cached --name-only | grep -iE '\.env|\.pem$|\.key$' || git diff --cached | grep -iE '^\+.*(password|contraseña|ghp_|gho_|github_pat_|[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,})'; then
  git reset -q; fin "NO SE HA PUBLICADO NADA: lo de arriba parece una contraseña o un correo." 1
fi
echo; echo "La web y los archivos son públicos: usa solo imágenes y sonidos tuyos o con permiso."
read -r -p "¿Publicar? Escribe s y pulsa Enter: " R
[[ "$R" =~ ^[sS] ]] || { git reset -q; fin "Cancelado. Tus cambios siguen en la carpeta, sin publicar." 0; }

git diff --cached --quiet || git commit -q -m "Cambios de personalización" || fin "NO SE HA PUBLICADO: no se ha podido guardar." 1
# Cambia a la cuenta personal y, pase lo que pase, vuelve a la que estaba activa
ANTES=$(gh api user --jq .login 2>/dev/null)
trap '[ -n "$ANTES" ] && [ "$ANTES" != "$CUENTA" ] && gh auth switch -u "$ANTES" >/dev/null 2>&1' EXIT
gh auth switch -u "$CUENTA" >/dev/null 2>&1
git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main || fin "GUARDADO EN TU MAC, PERO NO PUBLICADO. Vuelve a intentarlo más tarde." 1
fin "PUBLICADO. En un par de minutos estará en $WEB" 0
