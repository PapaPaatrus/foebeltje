# Je site

- **Bekijk de site.command**: dubbelklik, je browser opent de site op je eigen Mac.
- **nieuw werk/**: zet hier kopieën in van werk dat erbij moet.
  Dubbelklik daarna op **Zet nieuw werk op de site.command**.

## Naamgeving
- Los werk: `Titel_2026.jpg`
- Reeks: een map `Titel_2026` met de beelden erin (`1.jpg`, `2.jpg`…). Het tweede beeld verschijnt als je over het werk gaat
- Soort erachter mag: `Titel_2026_painting.jpg`. Soorten: drawing, painting, collage, digital, landscape, photo, rap, poetry, concept.
- In een map mag ook een `.txt` (tekst bij het werk) en een `.mp3`. Er moet altijd minstens één beeld bij.

## Aanpassen
- `site/content/works.json`: titels, jaartallen, teksten. `color` bepaalt de plek in de kleurvolgorde en wordt vanzelf berekend. Weghalen zonder te wissen: zet `"hidden": true,` bij het werk.
- `site/content/site.json`: teksten van About, e-mail en Instagram (leeg = niet zichtbaar).
- `site/css/style.css`: bovenaan staan de kleuren, lijnen en maten.
- `site/js/grid.js`: het raster van vier blokken breed, de stapels en het oneindig scrollen. `RHYTHM` bepaalt waar een blok twee breed of twee hoog is.
- `site/js/boy.js`: de jongen van korrels: de stroming, de kunst in hem, het trillen en zijn ogen. `WORD` is het woord in zijn ogen.
- `site/js/spill.js`: het overgeven: klappen, druipen en landen in het raster.

Online hoort alleen de map `site`. De rest van deze map blijft op je eigen Mac.

## Versies
- `versies/versie-1/`: een complete kopie van de eerste site, alleen op je Mac.
- `versies/versie-2/`: de tweede, met 209 losse werken.
- In GitHub Desktop, onder **Current Branch**: `main` is wat online staat, `versie-3` is de nieuwste.

## Series
Eén regel in `works.json` is één blok. Alle beelden onder `images` vormen samen de stapel; het eerste ligt bovenop.
