# KAIRO Abyss 300 – ukázkový web

Produktová prezentace fiktivních hodinek ve stylu „scroll + 3D“.

- **Skutečná fotografie hodinek** rozdělená na vrstvy (náramek, pouzdro, korunka, luneta, kroužek, ciferník). Při scrollu stojí uprostřed, přibližují se k detailům a v sekci „Uvnitř“ se ve 3D rozloží na pojmenované součástky.
- Animace: GSAP + Lenis (plynulý scroll), odlesky světla, kroužící údaje, posouvající se nápis v pozadí, bublinky.
- Bez sestavování (žádný build): stačí `index.html`, `style.css`, `main.js` a složka `assets/`.

## Fotografie

Zdroj: [Steeldive SD8205-1 Diving watch (edited, without background)](https://commons.wikimedia.org/wiki/File:Steeldive_SD8205-1_Diving_watch_(edited,_without_background).jpg),
autor Francis Flinch, úprava Pittigrilli, Wikimedia Commons, **CC0** (volné dílo).
Upraveno: zelená luneta, odstraněné původní logo a nahrazené fiktivním KAIRO, průhledné pozadí, rozdělení na vrstvy.

## Spuštění u sebe

```
python3 -m http.server
```
a otevřít http://localhost:8000

## Nasazení

Po sloučení do `main` se web sám nasadí na GitHub Pages (workflow v `.github/workflows/pages.yml`).

KAIRO je fiktivní značka, texty jsou ukázkové.
