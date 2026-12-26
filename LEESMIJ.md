# Je site

- **Bekijk de site.command**: dubbelklik, je browser opent de site op je eigen Mac.
- **nieuw werk/**: zet hier kopieën in van werk dat erbij moet.
  Dubbelklik daarna op **Zet nieuw werk op de site.command**.

## Naamgeving
- Los werk: `Titel_2026.jpg`
- Reeks: een map `Titel_2026` met de beelden erin (`1.jpg`, `2.jpg`…). Het tweede beeld verschijnt als je over het werk gaat
- Soort erachter mag: `Titel_2026_painting.jpg`. Soorten: drawing, painting, collage, digital, landscape, film, photo, rap, poetry, concept.
- In een map mag ook een `.txt` (tekst bij het werk) en een `.mp3`. Er moet altijd minstens één beeld bij.

## Aanpassen
- `site/content/works.json`: titels, jaartallen, teksten. `color` bepaalt de plek in de kleurvolgorde en wordt vanzelf berekend. Weghalen zonder te wissen: zet `"hidden": true,` bij het werk.
- `site/content/site.json`: teksten van About, e-mail en Instagram (leeg = niet zichtbaar).
- `site/css/style.css`: bovenaan staan de kleuren, lijnen en maten.
- `site/js/grid.js`: het raster van vier blokken breed, de stapels. Een werk krijgt alleen een dubbel blok als er `"double": 1` bij staat in `works.json`; het getal is het beeld uit de stapel dat breed of hoog genoeg is.
- `site/js/boy.js`: de jongen van korrels: de stroming, de kunst in hem, de kleurgolven en het vooroverbuigen.
- `site/js/spill.js`: het overgeven, het schilderij dat het logo eraf tikt, en het vloeien naar het raster.
- Link bij een werk (bijvoorbeeld een film): `"link": ["Watch the film", "https://..."]` in `works.json`.

Online hoort alleen de map `site`. De rest van deze map blijft op je eigen Mac.

## Versies
- `versies/versie-1/`: een complete kopie van de eerste site, alleen op je Mac.
- `versies/versie-2/`: de tweede, met 209 losse werken.
- `versies/versie-3/`: de derde, met BABY in zijn ogen.
- `versies/versie-4/`: de vierde, met de reus en de bakstenen muur vol kunst.
- `versies/versie-5/` en `versies/versie-6/`: de rustige kleurbal en de snelle versie.
- `versies/versie-7/`: met de getekende draak als einde. Die staat niet online.
- In GitHub Desktop, onder **Current Branch**: `main` is wat online staat, de andere takken zijn de bewaarde versies.

## Series
Eén regel in `works.json` is één blok. Alle beelden onder `images` vormen samen de stapel; het eerste ligt bovenop.

## Adres
- De site staat op `foebeltje.com` (gekocht bij OVHcloud, verlengt in december 2027). OVH wijst naar GitHub Pages; bij GitHub staat het adres onder Settings, Pages.

## Logo
- `site/art/rune.svg`: het logo (ontwerp "9man opgezwolgen", met het oog, gespiegeld zodat hij je naam uitspuugt, met alle spikkels). Het neemt vanzelf de kleur van de tekst aan.
- `site/art/icon.svg`, `icon-*.png` en `site/favicon.ico`: het vereenvoudigde icoontje voor het tabblad en het beginscherm van je telefoon.
