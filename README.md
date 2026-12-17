# HomeContext

[![HACS & Hassfest](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)
[![Version](https://img.shields.io/badge/release-v1.0.0-0284c7.svg)](custom_components/homecontext/manifest.json)

**HomeContext** is een Home Assistant Custom Integration met een ingebouwd Sidebar-paneel, speciaal ontworpen als een **Zero-API Context Engine voor externe LLM's** (zoals de gratis browserversies van Google Gemini en ChatGPT).

Zonder API-sleutels of externe koppelingen verzamel je gericht apparaten, relevante mogelijkheden, YAML-definities, AI-beschrijvingen en exacte **2D-verdiepingsposities (`m`/`cm` + `X/Y`)** om razendsnel complete, foutloze prompts te kopiëren.

---

## Kernprincipes

* **Zero-API / Zero-Cost:** Geen API-sleutels of betaalde MCP-servers nodig; werkt 100% lokaal via copy-paste naar je browser-LLM.
* **Selectieve & Rijke Context:** Alleen relevante entiteiten met hun echte `capabilities` (`supported_color_modes`, `min_temp`/`max_temp`, `hvac_modes`, `options`) en read-only YAML voor automations, scripts, scenes en dashboard views.
* **Native Home Assistant Uitstraling:** Gebouwd als dependency-vrije Web Component met native HA CSS-variabelen — werkt direct in Light mode, Dark mode en elke custom theme.
* **Automatische Privacy-masking:** Redacteert standaard GPS-coördinaten (`latitude`/`longitude`), IPv4-adressen en tokens/secrets (ook `!secret`-tags in YAML).

---

## Overzicht van de 3 tabbladen

### 1. Context Studio (Modules A & B)
Een stapsgewijze flow geïnspireerd op de moderne Home Assistant Automation-editor:
1. **Prompt Presets ("Slimme Recepten")** met gerichte selectie-tips (*Automations samenvoegen*, *Apparaten aan dashboard toevoegen*, *Dashboard opschonen*, *Oude YAML moderniseren*, *Automation met ruimtelijke logica*, *Foutopsporing*).
2. **Categorie- & Domein-selectie** (*Devices & Entiteiten*, *Automations*, *Scripts*, *Scenes*, *Dashboards & Views*) met snelle domeinfilters (*Lampen*, *Schakelaars*, *Sensoren*, *Klimaat*, *Media*) en **"Selecteer hele kamer / alle zichtbare"**.
3. **Live Bewerkbare Output** met systeeminstructies, custom card-voorkeuren, ruimtelijke indeling, token-teller + waarschuwing (`>16.000` tokens) en **1-klik Kopieer-knop**.

### 2. 2D Verdiepings-editor (Module D)
Geef externe LLM's echt ruimtelijk begrip van jouw woning:
* **Echte Verdiepingsmaten & Verhoudingen:** Stel breedte en diepte in **meters (`m`)** of **centimeters (`cm`)** in per verdieping (ideaal voor zowel brede als smalle/langgerekte woningen).
* **Magnetisch Snappen & Maatraster:** Kamer-rechthoeken snappen tijdens het slepen of schalen automatisch op het raster (`10 / 25 / 50 cm`) én naadloos tegen aangrenzende kamers met visuele uitlijnlijnen.
* **Vergrendeling tegen ongelukjes:** Kies tussen *Kamers bewerken*, *Apparaten plaatsen (kamers vast)* of *Alles vergrendeld*, en vergrendel individuele kamers apart met één klik.
* **Hoofdzone-groepering:** Koppel meerdere opgesplitste Home Assistant Areas (bijv. *Zolder voor* + *Zolder midden*) onder één logische hoofdzone (*"Zolder"*).
* **Oriëntatie & Prompt-integratie:** Geef de voor-/raamkant aan en plaats apparaten op exacte plekken; HomeContext stuurt automatisch verdieping, hoofdzone, HA-kamer, `xy (0–100)` en afstanden in meters mee naar je LLM.

### 3. Beheer & AI-Feedbackloop (Modules C & E)
* **Zero-API AI-Feedbackloop:** Exporteer nog onbeschreven *Automations*, *Scripts* of *Scenes* in overzichtelijke batches naar Gemini of ChatGPT, plak het strikte JSON-antwoord terug, valideer direct en sla de beschrijvingen duurzaam op in `.storage`.
* **Custom Cards Checklist:** Selecteer *Mushroom*, *Bubble Card*, *Card-Mod*, *ApexCharts* of voeg eigen custom cards toe zodat LLM's direct de juiste kaartsyntax schrijven.
* **Standaard Ruis- & Privacy-instellingen:** Beheer centraal of `update.*`/`linkquality`-entiteiten verborgen blijven en of verrijkte beschrijvingen standaard worden meegestuurd.

---

## Installatie

### Via HACS (Aanbevolen)
1. Open **HACS** in Home Assistant → **Integrations**.
2. Klik rechtsboven op het menu (`⋮`) en kies **Custom repositories**.
3. Voeg de URL van deze GitHub-repository toe als categorie **Integration**.
4. Zoek en installeer **HomeContext** en herstart Home Assistant.
5. Ga naar **Instellingen → Apparaten & diensten → Integratie toevoegen** en voeg **HomeContext** toe.
6. **HomeContext** verschijnt nu direct in je Home Assistant zijbalk.

### Handmatige installatie
Kopieer de map `custom_components/homecontext/` naar `<jouw-ha-config>/custom_components/homecontext/` en herstart Home Assistant.

---

## WebSocket API & Privacy

Alle communicatie blijft lokaal binnen jouw Home Assistant-instantie via geregistreerde WebSocket-commando's (`homecontext/get_entities_context`, `get_dashboards`, `get_item_yaml`, `get_storage_data`, `save_descriptions`, `delete_description`, `save_settings`, `save_floorplans`).

* Split-YAML configuraties (`!include_dir_merge_list`, `!include_dir_named`, `packages/`) en `!secret`-tags worden veilig geparsed zonder dat geheimen worden blootgelegd.
* Opgeslagen AI-beschrijvingen, voorkeuren en 2D-plattegronden worden duurzaam bewaard in `.storage/homecontext.data`.

---

## Roadmap

* [x] **Fase 1:** Fundament & Werkende MVP (Context Studio, WebSockets, Privacy-masking)
* [x] **Fase 2:** Beheer-tab, `.storage` persistentie & Zero-API AI-Feedbackloop
* [x] **Fase 3:** 2D Verdiepings-editor (verhoudingen, `m`/`cm`, snapping, vergrendeling & zones)
* [x] **Fase 4:** Edge-case hardening (`!secret` / split-YAML, tests, HACS CI) & `v1.0.0` Release
