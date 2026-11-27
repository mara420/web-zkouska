# KAIRO Meridian 01 – ukázkový 3D web

Produktová prezentace fiktivních hodinek ve stylu „scroll + 3D“.

- **3D hodinky** jsou vymodelované přímo v kódu (three.js), žádné stahování velkých modelů. Ručky ukazují skutečný čas.
- **Scroll animace** (GSAP ScrollTrigger): hodinky se otáčejí, přesouvají a v sekci „Uvnitř“ se rozloží na vrstvy.
- **Výběr barvy ciferníku** přímo na modelu.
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
