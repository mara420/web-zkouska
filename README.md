# KAIRO Abyss 300 – ukázkový 3D web

Produktová prezentace fiktivních hodinek ve stylu „scroll + 3D“.

- **3D hodinky**: potápěčské hodinky vymodelované přímo v kódu (three.js, žádné externí modely). Ručky ukazují skutečný čas, luneta mění barvu, při scrollu se hodinky rozloží na pojmenované součástky.
- **Pozadí**: podmořská scéna (shader) se světelnými paprsky a částicemi, s hloubkou scrollu tmavne.
- **Scroll animace** (GSAP ScrollTrigger + Lenis): hodinky stojí uprostřed, kamera kolem nich krouží, karty s textem plynule najíždějí.
- Bez sestavování (žádný build): stačí `index.html`, `style.css`, `main.js`.
- Přístupnost: zoom povolený, popis 3D modelu pro čtečky, respektuje „omezit pohyb“, text je čitelný i bez 3D.

## Spuštění u sebe

```
python3 -m http.server
```
a otevřít http://localhost:8000

## Nasazení

Po sloučení do `main` se web sám nasadí na GitHub Pages (workflow v `.github/workflows/pages.yml`).
Jednorázově je potřeba v repozitáři zapnout: **Settings → Pages → Source: GitHub Actions**.

KAIRO je fiktivní značka, texty jsou ukázkové.
