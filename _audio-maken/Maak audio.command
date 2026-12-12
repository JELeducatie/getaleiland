#!/bin/bash
# Spreekt alle teksten van de uitlegfilms in met de Nederlandse Mac-stem (Xander, Verbeterd).
# Dubbelklik dit bestand. Alleen nieuwe of gewijzigde zinnen worden opnieuw ingesproken.
cd "$(dirname "$0")" || exit 1
UIT="../audio"; mkdir -p "$UIT"
STEM=$(say -v '?' | grep -i '^Xander' | grep -iE 'Verbeterd|Enhanced|Premium' | head -1 | sed -E 's/ +nl_NL.*//')
[ -z "$STEM" ] && STEM=$(say -v '?' | grep -i 'nl_NL' | head -1 | sed -E 's/ +nl_NL.*//')
if [ -z "$STEM" ]; then echo "Geen Nederlandse stem gevonden. Download Xander in Systeeminstellingen > Toegankelijkheid > Gesproken materiaal."; read -p "Druk op Enter om te sluiten"; exit 1; fi
SNELHEID=${SNELHEID:-175}
echo "Stem: $STEM  (snelheid $SNELHEID)"
TOTAAL=$(wc -l < teksten.tsv | tr -d ' '); N=0; NIEUW=0
TMP=$(mktemp -d)
while IFS=$'\t' read -r KEY TEKST; do
  [ -z "$KEY" ] && continue; N=$((N+1))
  if [ ! -s "$UIT/$KEY.m4a" ]; then
    printf '\r%s/%s  ' "$N" "$TOTAAL"
    say -v "$STEM" -r "$SNELHEID" -o "$TMP/z.aiff" -- "$TEKST" && afconvert -f m4af -d aac -c 1 -b 48000 "$TMP/z.aiff" "$UIT/$KEY.m4a" && NIEUW=$((NIEUW+1))
  fi
done < teksten.tsv
rm -rf "$TMP"
# Oude bestanden die niet meer bij een tekst horen opruimen
for F in "$UIT"/*.m4a; do K=$(basename "$F" .m4a); grep -q "^$K	" teksten.tsv || rm -f "$F"; done
# Lijst voor de website
{ printf 'window.OEFEN_AUDIO={'; cut -f1 teksten.tsv | while read -r K; do [ -s "$UIT/$K.m4a" ] && printf '"%s":1,' "$K"; done; printf '};\n'; } > "$UIT/klaar.js"
# Ook in ASCEND zetten
ASC="$HOME/Documents/Codex/2026-11-06/referenced-chatgpt-conversation-this-is-an/ASCEND/app/src/oefenen"
if [ -d "$ASC" ]; then rm -rf "$ASC/audio"; cp -R "$UIT" "$ASC/audio"; echo; echo "Ook gekopieerd naar ASCEND."; fi
echo; echo "Klaar: $NIEUW nieuwe zinnen ingesproken, $TOTAAL in totaal."
read -p "Druk op Enter om te sluiten"
