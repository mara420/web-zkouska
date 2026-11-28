# KAIRO Terra 01 – ukázkový 3D web

Produktová prezentace fiktivních hodinek ve stylu „scroll + 3D“.

- **3D hodinky**: skutečný model chronografu (`assets/chronograph.glb`, 2,2 MB, komprimovaný meshopt + WebP). Ručky ukazují skutečný čas, barvy se přepínají přes varianty materiálů.
- **Pozadí**: animovaná topografická mapa (shader), barva se mění podle sekce.
- **Scroll animace** (GSAP ScrollTrigger + Lenis): kamera létá k detailům, sekce 360° s popisky.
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

## Licence 3D modelu

[Chronograph Watch](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ChronographWatch) – Eric Chadwick, Darmstadt Graphics Group, podle „Chronograph Watch Mudmaster“ od graphiccompressor, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Upraveno: komprese, loga na přezce a víku nahrazena čistým kovem.
