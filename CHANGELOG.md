# Changelog

Alle releases van **HomeContext** (`PhysicalMagic/ha-homecontext`).

## [1.1.0] — 2026-12-23

Grote kwaliteits- en workflow-update voor **HomeContext** met negeerlijst voor ongebruikte items, volledige schermbreedte in de hele app en de grafische 2D-studio altijd direct geopend.

### Nieuw in v1.1.0
- **Negeerlijst (`Genegeerd`) voor samenvattingen**: zet ongebruikte automations, scripts of scenes (zoals oude Tuya-items) met één klik op **Negeer** in **Beheer**. Genegeerde items tellen niet langer mee als *ontbrekend* in **Beheer**, **Start** en batchprompts, en zijn in het filter **Genegeerd (N)** of onder **Opgeslagen** met één klik terug te zetten via **Terugzetten**.
- **Full-width one-page studio**: de hele HomeContext-plugin benut nu de volledige breedte van je Home Assistant-dashboard voor een rustige, ruimtelijke wizard-ervaring.
- **3-koloms 2D-editor altijd direct open**: de **2D Plattegrond** toont nu direct — ook buiten volledig scherm — de linker zijbalk (**Structuur** & **Invoegen**), het schaalcanvas met **Passend**- en zoombalk onderin, en de rechter zijbalk (**Selectie** & **Apparaten**). Met de knop **Volledig** schakel je indien gewenst nog verder naar volledig scherm.
- **Stabiele Start-wizard**: kritieke vastloper bij het laden van Home Assistant-entiteiten in de **Start**-wizard opgelost (en prompt-opbouw verplaatst naar pas wanneer stap 3/4 wordt geopend).
- **Geverifieerde release-ZIP**: de download wordt per release automatisch opgebouwd en gecontroleerd zodat je direct kunt uploaden naar GitHub.

### Installatie / Update (HACS of handmatig)
1. Upload de inhoud van de release naar de `main`-branch van `https://github.com/PhysicalMagic/ha-homecontext`.
2. Herstart Home Assistant en ververs de browser hard (`Ctrl+Shift+R`).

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
