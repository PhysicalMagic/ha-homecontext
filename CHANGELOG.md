# Changelog

Alle releases van **HomeContext** (`PhysicalMagic/ha-homecontext`).

## [1.0.0] — 2026-12-23

Eerste volwaardige release van **HomeContext** — lokaal, zonder API-sleutels en ontworpen voor zowel desktop als mobiel.

### Nieuw in v1.0.0
- **Fullscreen 2D-plattegrondeditor**: vernieuwde grafische werkruimte met een vaste linker zijbalk (**Structuur** & **Invoegen** voor kamers, deuren, ramen en optioneel meubilair), een rustig midden-canvas met exacte **Passend**- en zoombalk onderin (`50%–300%`), en een rechter zijbalk voor **Selectie**, **Apparaten** en **Weergave**.
- **2-ronde begeleide AI-wizard**: op **Start** kiest de AI in ronde 1 eerst welke lampen, sensoren, scenes of automations nodig zijn voor jouw globale wens. Jij controleert en verfijnt de vinkjes en vult daarna de precieze detailvraag in voor ronde 2 met alle volledige context.
- **Huiscontext opbouwen met vragenlijst**: duidelijke voortgangskaart op **Start** die je helpt eerst je lampen, apparaten, sensoren, scenes, scripts en automations in kaart te brengen — inclusief optionele velden voor kamer en functie.
- **Kopieer-eerst AI-workflow**: knoppen voor **Gemini**, **ChatGPT** en **Claude** kopiëren de prompt eerst gegarandeerd volledig, openen daarna pas het AI-tabblad en zetten automatisch de plakstap klaar met `Plak uit klembord`, voorbeeld-diff, `Verifieer & pas toe` en `Herstel vorige`.
- **Één codeblok als antwoord**: alle JSON- en YAML-prompts vragen expliciet om één apart codeblok zodat je het AI-antwoord in één klik kunt overnemen.
- **Gecentreerde navigatie**: vernieuwde, rustige hoofdbalk die exact aansluit op je Home Assistant-thema (licht en donker).

### Installatie / Update (HACS of handmatig)
1. Upload de inhoud van de release naar de `main`-branch van `https://github.com/PhysicalMagic/ha-homecontext`.
2. Herstart Home Assistant en ververs de browser hard (`Ctrl+Shift+R`).

## [0.5.0-beta] — 2026-12-22
- Gecentreerde 3-koloms navigatiebalk passend bij het Home Assistant-thema.
- Verbeterde **Passend**-weergave en onbeperkte zoom (`50%–300%`) in de 2D-plattegrondeditor.
- Nieuwe **Start**-tab met directe snelkoppelingen naar alle onderdelen.
