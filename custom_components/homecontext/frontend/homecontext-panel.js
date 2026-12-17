/**
 * HomeContext - Sidebar Custom Panel (Phase 3)
 * Tabs:
 * 1. Context Studio (4-step HA Automation-Editor style flow + enriched descriptions, custom cards & 2D spatial context)
 * 2. 2D Plattegrond (Module D: floors, draggable/resizable rooms, HA Area + logical zone grouping, drag/drop devices)
 * 3. Beheer & AI-Feedbackloop (Module C batch JSON enrichment + Module E settings & custom cards)
 */

const SOURCE_CATEGORIES = [
  { id: "entities", label: "Devices & Entiteiten", sub: "Lampen, sensoren, klimaat, schakelaars" },
  { id: "automations", label: "Automations", sub: "Bestaande triggers & acties (YAML)" },
  { id: "scripts", label: "Scripts", sub: "Herbruikbare actiereeksen (YAML)" },
  { id: "scenes", label: "Scenes", sub: "Opgeslagen kamersferen (YAML)" },
  { id: "dashboards", label: "Dashboards & Views", sub: "Lovelace weergaves & kaarten (YAML)" },
];

const DOMAIN_FILTERS = [
  { id: "all", label: "Alle apparaten", domains: null },
  { id: "light", label: "Lampen", domains: ["light"] },
  { id: "switch", label: "Schakelaars", domains: ["switch", "input_boolean"] },
  { id: "sensor", label: "Sensoren", domains: ["sensor", "binary_sensor"] },
  { id: "climate", label: "Klimaat", domains: ["climate", "fan", "humidifier"] },
  { id: "media", label: "Media", domains: ["media_player"] },
];

const AVAILABLE_CUSTOM_CARDS = [
  "Mushroom",
  "Bubble Card",
  "Card-Mod",
  "ApexCharts",
  "Mini Graph Card",
  "Button Card",
  "Auto-Entities",
  "Layout Card",
];

const PROMPT_PRESETS = [
  {
    id: "none",
    label: "Alleen schone context",
    summary: "Exporteer alleen geselecteerde context zonder vaste opdracht.",
    tip: "Kies hieronder de categorieën die je wilt meenemen.",
    prompt: "",
    sources: ["entities"],
  },
  {
    id: "merge_automations",
    label: "Automations samenvoegen",
    summary: "Combineer losse automations tot één slimme automation.",
    tip: "Tip: Selecteer 2 of meer automations die je wilt samenvoegen.",
    prompt:
      "Voeg de geselecteerde automations samen tot één overzichtelijke, moderne Home Assistant automation met trigger-ID's en choose-blokken. Behoud alle functionaliteit en voorkom conflicten.",
    sources: ["automations"],
  },
  {
    id: "add_to_dashboard",
    label: "Apparaten aan dashboard toevoegen",
    summary: "Plaats nieuwe apparaten netjes in een bestaande dashboard view.",
    tip: "Tip: Selecteer zowel de doel-view onder Dashboards als de gewenste apparaten.",
    prompt:
      "Voeg de geselecteerde apparaten op een logische en visueel consistente manier toe aan de meegestuurde dashboard view YAML. Houd rekening met de bestaande stijl en indeling.",
    sources: ["dashboards", "entities"],
  },
  {
    id: "cleanup_dashboard",
    label: "Dashboard opschonen",
    summary: "Spoor niet-bestaande of unavailable entiteiten op.",
    tip: "Tip: Selecteer een of meerdere dashboard views.",
    prompt:
      "Controleer de geselecteerde dashboard view(s) en spoor entiteiten op die unavailable zijn, niet meer bestaan of opgeschoond kunnen worden. Geef de opgeschoonde YAML terug.",
    sources: ["dashboards"],
  },
  {
    id: "modernize_yaml",
    label: "Oude YAML moderniseren",
    summary: "Zet device_id om naar schone entity_id-syntax.",
    tip: "Tip: Selecteer automations of scripts met oudere syntax.",
    prompt:
      "Zet oude device_id triggers/condities/acties om naar schone, leesbare entity_id-syntax volgens de nieuwste Home Assistant YAML-standaard.",
    sources: ["automations", "scripts"],
  },
  {
    id: "debug_issue",
    label: "Foutopsporing / Debugging",
    summary: "Vind waarom een automation of sensor anders reageert.",
    tip: "Tip: Selecteer de automation/script én de betrokken sensoren.",
    prompt:
      "Analyseer waarom de geselecteerde automation of script niet naar verwachting werkt op basis van de huidige states en YAML, en geef een concrete oplossing.",
    sources: ["automations", "entities"],
  },
  {
    id: "spatial_automation",
    label: "Automation met ruimtelijke logica",
    summary: "Gebruik kamers, hoofdzones en X/Y-coördinaten uit de 2D plattegrond.",
    tip: "Tip: Selecteer geplaatste apparaten uit een kamer of hoofdzone om op basis van X/Y-posities te automatiseren.",
    prompt:
      "Maak een slimme Home Assistant automation die gebruikmaakt van de ruimtelijke indeling en X/Y-posities (0–100) van de geselecteerde apparaten — bijvoorbeeld van voor naar achter of oplopend van links naar rechts.",
    sources: ["entities"],
  },
  {
    id: "creative_ideas",
    label: "Creatieve ideeën verzinnen",
    summary: "Laat je AI slimme scenario's bedenken voor jouw apparaten.",
    tip: "Tip: Selecteer een kamer of groep apparaten.",
    prompt:
      "Bedenk 5 praktische en creatieve automation-ideeën die gebruikmaken van precies deze geselecteerde apparaten en sensoren.",
    sources: ["entities"],
  },
];

const ROOM_COLORS = ["#0284c7", "#0d9488", "#6366f1", "#d97706", "#e11d48", "#059669"];
const FRONT_EDGE_LABELS = {
  bottom: "Onderzijde = Voorzijde / Raamkant",
  top: "Bovenzijde = Voorzijde / Raamkant",
  left: "Linkerzijde = Voorzijde / Raamkant",
  right: "Rechterzijde = Voorzijde / Raamkant",
};

const SYSTEM_INSTRUCTION =
  "Instructies: Gebruik altijd leesbare entity_id's (geen device_id's) en moderne Home Assistant YAML-syntax (triggers/actions/conditions in meervoud waar van toepassing). Geef complete, direct plakbare YAML.";

const TOKEN_WARNING_THRESHOLD = 16000;
const FEEDBACK_BATCH_LIMIT = 15;

class HomeContextPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._narrow = false;
    this._activeTab = "studio"; // "studio" | "manage"

    // Studio state
    this._activeSources = new Set(["entities"]);
    this._domainFilter = "all";
    this._search = "";
    this._areaFilter = "all";
    this._includeNoise = false;
    this._maskSensitive = true;
    this._includeEnriched = true;
    this._entities = [];
    this._areas = [];
    this._dashboards = [];
    this._selectedIds = new Set();
    this._yamlCache = new Map();
    this._selectedPreset = "none";
    this._customQuestion = "";
    this._outputText = "";
    this._outputDirty = false;
    this._loading = false;
    this._copied = false;

    // Phase 2 & 3 storage / Module C, D & E state
    this._descriptions = {};
    this._customCards = [];
    this._customCardInput = "";
    this._feedbackCategory = "automations";
    this._feedbackOnlyMissing = true;
    this._feedbackBatchIndex = 0;
    this._feedbackExportPrompt = "";
    this._feedbackExportCopied = false;
    this._feedbackGenerating = false;
    this._feedbackJsonInput = "";
    this._feedbackParseResult = null;
    this._statusMessage = "";
    this._editingDescriptionId = null;
    this._editingDescriptionText = "";

    // Phase 3 / Module D Floorplan state
    this._floorplans = [];
    this._activeFloorId = null;
    this._selectedRoomId = null;
    this._editorMode = "rooms"; // "rooms" | "devices" | "locked"
    this._activeGuides = [];
    this._armedEntityId = null;
    this._newFloorName = "";
    this._devicePaletteSearch = "";
    this._savingFloorplans = false;
    this._floorplansDirty = false;
    this._dragState = null;
  }

  set hass(hass) {
    const firstLoad = !this._hass;
    this._hass = hass;
    if (firstLoad) {
      this._initialLoad();
    }
  }

  set narrow(value) {
    this._narrow = Boolean(value);
    this._render();
  }

  connectedCallback() {
    this._render();
  }

  async _initialLoad() {
    if (!this._hass) return;
    this._loading = true;
    this._render();
    try {
      const storageRes = await this._hass.callWS({
        type: "homecontext/get_storage_data",
      });
      this._descriptions = storageRes.descriptions || {};
      this._floorplans = Array.isArray(storageRes.floorplans) ? storageRes.floorplans : [];
      if (this._floorplans.length > 0) {
        this._activeFloorId = this._floorplans[0].id;
        this._selectedRoomId = this._floorplans[0].rooms?.[0]?.id || null;
      }
      const settings = storageRes.settings || {};
      this._customCards = Array.isArray(settings.custom_cards) ? settings.custom_cards : [];
      this._includeNoise = settings.hide_diagnostic_entities === false;
      this._maskSensitive = settings.mask_sensitive_attributes !== false;
      this._includeEnriched = settings.include_enriched_descriptions !== false;

      await this._loadHaEntitiesAndDashboards();
    } catch (err) {
      console.error("HomeContext initial load failed:", err);
      this._loading = false;
      this._render();
    }
  }

  async _loadHaEntitiesAndDashboards() {
    if (!this._hass) return;
    this._loading = true;
    this._render();
    try {
      const [entityRes, dashRes] = await Promise.all([
        this._hass.callWS({
          type: "homecontext/get_entities_context",
          include_noise: this._includeNoise,
          mask_sensitive: this._maskSensitive,
        }),
        this._hass.callWS({
          type: "homecontext/get_dashboards",
        }),
      ]);
      this._entities = entityRes.entities || [];
      this._areas = entityRes.areas || [];
      this._dashboards = dashRes.dashboards || [];
    } catch (err) {
      console.error("HomeContext load failed:", err);
    } finally {
      this._loading = false;
      this._rebuildOutput();
      this._render();
    }
  }

  async _saveSettings(patch) {
    if (!this._hass) return;
    try {
      const res = await this._hass.callWS({
        type: "homecontext/save_settings",
        ...patch,
      });
      const settings = res.settings || {};
      this._customCards = Array.isArray(settings.custom_cards) ? settings.custom_cards : this._customCards;
      this._includeNoise = settings.hide_diagnostic_entities === false;
      this._maskSensitive = settings.mask_sensitive_attributes !== false;
      this._includeEnriched = settings.include_enriched_descriptions !== false;
      this._statusMessage = "Instellingen opgeslagen in Home Assistant.";
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    } catch (err) {
      console.error("Saving settings failed:", err);
    }
  }

  async _fetchYamlForMeta(key, itemMeta) {
    if (
      !itemMeta ||
      !["automation", "script", "scene", "dashboard_view"].includes(itemMeta.kind) ||
      this._yamlCache.has(key)
    ) {
      return;
    }
    try {
      const res = await this._hass.callWS({
        type: "homecontext/get_item_yaml",
        item_type: itemMeta.kind,
        item_id: itemMeta.itemId,
        dashboard_path: itemMeta.dashboardPath || "lovelace",
        mask_sensitive: this._maskSensitive,
      });
      this._yamlCache.set(key, res);
    } catch (err) {
      console.error("YAML fetch failed:", err);
    }
  }

  async _toggleSelection(key, itemMeta) {
    if (this._selectedIds.has(key)) {
      this._selectedIds.delete(key);
    } else {
      this._selectedIds.add(key);
      await this._fetchYamlForMeta(key, itemMeta);
    }
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  async _selectAllItems(items) {
    for (const item of items) {
      this._selectedIds.add(item.key);
    }
    await Promise.all(items.map((item) => this._fetchYamlForMeta(item.key, item)));
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  _deselectAllItems(items) {
    for (const item of items) {
      this._selectedIds.delete(item.key);
    }
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  _getDescription(entityId) {
    return this._descriptions[entityId] || null;
  }

  _summarizeEntity(e) {
    const stored = this._getDescription(e.entity_id) || e.enriched_description;
    if (stored) {
      return stored;
    }
    const caps = e.capabilities || {};
    if (e.domain === "light") {
      const modes = Array.isArray(caps.supported_color_modes) ? caps.supported_color_modes : [];
      const parts = ["Lamp"];
      if (modes.includes("xy") || modes.includes("rgb")) parts.push("Kleur");
      if (modes.includes("color_temp")) parts.push("Kleurtemperatuur");
      if (modes.includes("brightness") || modes.length > 0) parts.push("Dimbaar");
      return parts.join(" · ");
    }
    if (e.domain === "climate") {
      const min = caps.min_temp ?? "?";
      const max = caps.max_temp ?? "?";
      return `Thermostaat (${min}–${max}°C)`;
    }
    if (e.domain === "sensor" || e.domain === "binary_sensor") {
      const dc = caps.device_class || e.domain;
      const unit = caps.unit_of_measurement ? ` (${caps.unit_of_measurement})` : "";
      return `Sensor: ${dc}${unit}`;
    }
    if (e.domain === "automation") return "Automation · YAML triggers & acties";
    if (e.domain === "script") return "Script · Herbruikbare actiereeks";
    if (e.domain === "scene") return "Scene · Opgeslagen statussen";
    return `${e.domain} · ${e.state}`;
  }

  _roundTwo(val) {
    return Math.round(Number(val) * 100) / 100;
  }

  _clampCoord(val, min = 0, max = 100) {
    const n = Number(val);
    if (!Number.isFinite(n)) return this._roundTwo(min);
    return this._roundTwo(Math.max(min, Math.min(max, n)));
  }

  _clampFloorDim(val, min = 2, max = 50) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 10;
    return this._roundTwo(Math.max(min, Math.min(max, n)));
  }

  _getFloorDims(floor) {
    return {
      width_m: this._clampFloorDim(floor?.width_m ?? 10),
      depth_m: this._clampFloorDim(floor?.depth_m ?? 8),
      unit: floor?.unit === "cm" ? "cm" : "m",
      snap_enabled: floor?.snap_enabled !== false,
      snap_step_cm: Number(floor?.snap_step_cm) > 0 ? Math.round(Number(floor.snap_step_cm)) : 25,
    };
  }

  _pctToPhys(pct, totalMeters, unit) {
    const m = (Number(pct) / 100) * this._clampFloorDim(totalMeters);
    return unit === "cm" ? Math.round(m * 100) : this._roundTwo(m);
  }

  _physToPct(physVal, totalMeters, unit) {
    const raw = Number(physVal);
    if (!Number.isFinite(raw)) return 0;
    const m = unit === "cm" ? raw / 100 : raw;
    return this._clampCoord((m / this._clampFloorDim(totalMeters)) * 100, 0, 100);
  }

  _formatPhysSpan(pct, totalMeters, unit) {
    const val = this._pctToPhys(pct, totalMeters, unit);
    return unit === "cm" ? `${val} cm` : `${val.toFixed(2)} m`;
  }

  _snapVal(val, targets, tol) {
    let best = null;
    let bestDist = tol;
    for (const t of targets) {
      const d = Math.abs(val - t);
      if (d <= bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best !== null ? { snapped: this._roundTwo(best), guide: this._roundTwo(best) } : { snapped: val, guide: null };
  }

  _snapGrid(val, stepPct) {
    if (!Number.isFinite(stepPct) || stepPct <= 0) return this._roundTwo(val);
    return this._roundTwo(Math.round(val / stepPct) * stepPct);
  }

  _snapRoomBounds(cand, otherRooms, dims, mode) {
    if (!dims.snap_enabled) {
      return { bounds: cand, guides: [] };
    }
    const tol = 2.2;
    const xStep = (dims.snap_step_cm / (dims.width_m * 100)) * 100;
    const yStep = (dims.snap_step_cm / (dims.depth_m * 100)) * 100;
    const xTargets = [0, 100];
    const yTargets = [0, 100];
    for (const r of otherRooms) {
      xTargets.push(r.x, this._roundTwo(r.x + r.width));
      yTargets.push(r.y, this._roundTwo(r.y + r.height));
    }
    const guides = [];

    if (mode === "resize") {
      const rightSnap = this._snapVal(cand.x + cand.width, xTargets, tol);
      let nextW = this._snapGrid(cand.width, xStep);
      if (rightSnap.guide !== null) {
        nextW = this._roundTwo(rightSnap.snapped - cand.x);
        guides.push({ axis: "x", pos: rightSnap.guide });
      }
      const bottomSnap = this._snapVal(cand.y + cand.height, yTargets, tol);
      let nextH = this._snapGrid(cand.height, yStep);
      if (bottomSnap.guide !== null) {
        nextH = this._roundTwo(bottomSnap.snapped - cand.y);
        guides.push({ axis: "y", pos: bottomSnap.guide });
      }
      return {
        bounds: {
          x: cand.x,
          y: cand.y,
          width: this._clampCoord(nextW, 6, 100 - cand.x),
          height: this._clampCoord(nextH, 6, 100 - cand.y),
        },
        guides,
      };
    }

    const leftSnap = this._snapVal(cand.x, xTargets, tol);
    const rightSnap = this._snapVal(cand.x + cand.width, xTargets, tol);
    let nextX = this._snapGrid(cand.x, xStep);
    if (
      leftSnap.guide !== null &&
      (rightSnap.guide === null || Math.abs(cand.x - leftSnap.guide) <= Math.abs(cand.x + cand.width - rightSnap.guide))
    ) {
      nextX = leftSnap.snapped;
      guides.push({ axis: "x", pos: leftSnap.guide });
    } else if (rightSnap.guide !== null) {
      nextX = this._roundTwo(rightSnap.snapped - cand.width);
      guides.push({ axis: "x", pos: rightSnap.guide });
    }

    const topSnap = this._snapVal(cand.y, yTargets, tol);
    const bottomSnap = this._snapVal(cand.y + cand.height, yTargets, tol);
    let nextY = this._snapGrid(cand.y, yStep);
    if (
      topSnap.guide !== null &&
      (bottomSnap.guide === null || Math.abs(cand.y - topSnap.guide) <= Math.abs(cand.y + cand.height - bottomSnap.guide))
    ) {
      nextY = topSnap.snapped;
      guides.push({ axis: "y", pos: topSnap.guide });
    } else if (bottomSnap.guide !== null) {
      nextY = this._roundTwo(bottomSnap.snapped - cand.height);
      guides.push({ axis: "y", pos: bottomSnap.guide });
    }

    return {
      bounds: {
        x: this._clampCoord(nextX, 0, 100 - cand.width),
        y: this._clampCoord(nextY, 0, 100 - cand.height),
        width: cand.width,
        height: cand.height,
      },
      guides,
    };
  }

  _describeRelativePosition(x, y, frontEdge) {
    const horiz = x < 34 ? "links" : x > 66 ? "rechts" : "midden";
    const vert = y < 34 ? "boven" : y > 66 ? "onder" : "midden";
    if (frontEdge === "bottom") {
      const depth = y > 66 ? "voorzijde (raamkant)" : y < 34 ? "achterzijde" : "midden";
      return horiz !== "midden" ? `${horiz}-${depth}` : depth;
    }
    if (frontEdge === "top") {
      const depth = y < 34 ? "voorzijde (raamkant)" : y > 66 ? "achterzijde" : "midden";
      return horiz !== "midden" ? `${horiz}-${depth}` : depth;
    }
    if (frontEdge === "left") {
      const depth = x < 34 ? "voorzijde (raamkant)" : x > 66 ? "achterzijde" : "midden";
      return vert !== "midden" ? `${depth}-${vert}` : depth;
    }
    if (frontEdge === "right") {
      const depth = x > 66 ? "voorzijde (raamkant)" : x < 34 ? "achterzijde" : "midden";
      return vert !== "midden" ? `${depth}-${vert}` : depth;
    }
    return horiz === "midden" && vert === "midden" ? "centraal" : `${horiz}-${vert}`;
  }

  _buildSpatialMap() {
    const map = new Map();
    for (const floor of this._floorplans) {
      const dims = this._getFloorDims(floor);
      const rooms = floor.rooms || [];
      const frontEdge = floor.front_edge || "bottom";
      for (const dev of floor.devices || []) {
        const x = this._clampCoord(dev.x, 0, 100);
        const y = this._clampCoord(dev.y, 0, 100);
        const room =
          rooms.find((r) => r.id === dev.room_id) ||
          rooms.find((r) => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) ||
          null;
        map.set(dev.entity_id, {
          floor_id: floor.id,
          floor_name: floor.name,
          front_edge: frontEdge,
          floor_width_m: dims.width_m,
          floor_depth_m: dims.depth_m,
          room_id: room ? room.id : null,
          area_name: room ? room.area_name : null,
          zone_name: room && room.zone_name ? room.zone_name.trim() : null,
          x,
          y,
          x_m: this._roundTwo((x / 100) * dims.width_m),
          y_m: this._roundTwo((y / 100) * dims.depth_m),
          position_label: this._describeRelativePosition(x, y, frontEdge),
        });
      }
    }
    return map;
  }

  _getGroupedZonesForFloor(floor) {
    const grouped = new Map();
    for (const room of floor.rooms || []) {
      const z = (room.zone_name || "").trim();
      if (!z) continue;
      const areaLabel = room.area_name || room.area_id || room.id;
      const list = grouped.get(z) || [];
      if (!list.includes(areaLabel)) list.push(areaLabel);
      grouped.set(z, list);
    }
    return Array.from(grouped.entries()).map(([zoneName, areaNames]) => ({ zoneName, areaNames }));
  }

  async _saveFloorplans() {
    if (!this._hass) return;
    this._savingFloorplans = true;
    this._render();
    try {
      const res = await this._hass.callWS({
        type: "homecontext/save_floorplans",
        floorplans: this._floorplans,
      });
      this._floorplans = Array.isArray(res.floorplans) ? res.floorplans : this._floorplans;
      this._floorplansDirty = false;
      this._statusMessage = `2D Plattegronden opgeslagen (${res.floorplans_count} verdiepingen, ${res.placed_devices_count} geplaatste apparaten).`;
      this._outputDirty = false;
      this._rebuildOutput();
    } catch (err) {
      console.error("Failed saving floorplans:", err);
      this._statusMessage = "Opslaan van plattegronden mislukt.";
    } finally {
      this._savingFloorplans = false;
      this._render();
    }
  }

  _addFloor(name) {
    const clean = (name || "").trim();
    if (!clean) return;
    const id = `floor_${Date.now()}`;
    const nextFloor = {
      id,
      name: clean,
      order: this._floorplans.length,
      front_edge: "bottom",
      width_m: 10,
      depth_m: 8,
      unit: "m",
      snap_enabled: true,
      snap_step_cm: 25,
      rooms: [],
      devices: [],
    };
    this._floorplans = [...this._floorplans, nextFloor];
    this._activeFloorId = id;
    this._selectedRoomId = null;
    this._newFloorName = "";
    this._floorplansDirty = true;
    this._render();
  }

  _addRoomToActiveFloor() {
    const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
    if (!floor) return;
    const offset = (floor.rooms.length * 8) % 45;
    const firstArea = this._areas[floor.rooms.length % Math.max(1, this._areas.length)] || null;
    const roomId = `room_${Date.now()}`;
    const newRoom = {
      id: roomId,
      area_id: firstArea ? firstArea.id : null,
      area_name: firstArea ? firstArea.name : `Kamer ${floor.rooms.length + 1}`,
      zone_name: "",
      x: 10 + offset,
      y: 12 + offset,
      width: 30,
      height: 30,
      color: ROOM_COLORS[floor.rooms.length % ROOM_COLORS.length],
      locked: false,
    };
    floor.rooms = [...floor.rooms, newRoom];
    this._selectedRoomId = roomId;
    this._editorMode = "rooms";
    this._floorplansDirty = true;
    this._render();
  }

  _placeDeviceOnActiveFloor(entityId, x, y) {
    const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
    if (!floor || !entityId) return;
    const cx = this._clampCoord(x, 0, 100);
    const cy = this._clampCoord(y, 0, 100);

    for (const f of this._floorplans) {
      f.devices = (f.devices || []).filter((d) => d.entity_id !== entityId);
    }
    const containingRoom = (floor.rooms || []).find(
      (r) => cx >= r.x && cx <= r.x + r.width && cy >= r.y && cy <= r.y + r.height
    );
    floor.devices = [
      ...(floor.devices || []),
      {
        entity_id: entityId,
        x: cx,
        y: cy,
        room_id: containingRoom ? containingRoom.id : null,
      },
    ];
    this._armedEntityId = null;
    this._floorplansDirty = true;
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  _getItemsForSource(sourceId) {
    const query = this._search.trim().toLowerCase();
    if (sourceId === "dashboards") {
      const rows = [];
      for (const dash of this._dashboards) {
        for (const view of dash.views || []) {
          const key = `dashboard:${dash.url_path}:${view.path}`;
          const label = `${dash.title} / ${view.title}`;
          if (!query || label.toLowerCase().includes(query)) {
            rows.push({
              key,
              kind: "dashboard_view",
              itemId: String(view.path),
              dashboardPath: dash.url_path,
              name: view.title,
              meta: `${dash.title} · ${view.cards_count} kaarten`,
              summary: "Dashboard view · Lovelace YAML wordt meegestuurd",
              enriched: false,
              spatialBadge: "",
            });
          }
        }
      }
      return rows;
    }

    const domainTab =
      sourceId === "automations"
        ? "automation"
        : sourceId === "scripts"
          ? "script"
          : sourceId === "scenes"
            ? "scene"
            : null;
    const activeDomainGroup = DOMAIN_FILTERS.find((d) => d.id === this._domainFilter);
    const spatialMap = this._buildSpatialMap();

    return this._entities
      .filter((e) => {
        if (domainTab) {
          if (e.domain !== domainTab) return false;
        } else {
          if (["automation", "script", "scene"].includes(e.domain)) return false;
          if (
            activeDomainGroup &&
            activeDomainGroup.domains &&
            !activeDomainGroup.domains.includes(e.domain)
          ) {
            return false;
          }
        }
        if (this._areaFilter !== "all" && e.area_id !== this._areaFilter) {
          return false;
        }
        if (query) {
          const haystack = `${e.name} ${e.entity_id} ${e.area_name || ""}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .map((e) => {
        const sp = spatialMap.get(e.entity_id);
        return {
          key: e.entity_id,
          kind: ["automation", "script", "scene"].includes(e.domain) ? e.domain : "entity",
          itemId: e.entity_id,
          name: e.name,
          meta: `${e.entity_id} · ${e.state}${e.area_name ? ` · ${e.area_name}` : ""}`,
          summary: this._summarizeEntity(e),
          enriched: Boolean(this._getDescription(e.entity_id) || e.enriched_description),
          spatialBadge: sp
            ? `2D: ${sp.floor_name}${sp.zone_name ? ` (${sp.zone_name})` : ""} · X:${sp.x}, Y:${sp.y}`
            : "",
        };
      });
  }

  _rebuildOutput() {
    if (this._outputDirty) return;
    if (this._selectedIds.size === 0 && !this._customQuestion.trim()) {
      this._outputText = "";
      return;
    }

    const spatialMap = this._buildSpatialMap();
    const sections = [SYSTEM_INSTRUCTION];
    if (this._customCards.length > 0) {
      sections.push(`Geïnstalleerde custom cards: ${this._customCards.join(", ")}`);
    }
    if (this._customQuestion.trim()) {
      sections.push(`\n## Vraag\n${this._customQuestion.trim()}`);
    }

    const spatialFloorLines = [];
    for (const floor of this._floorplans) {
      const hasSelected = (floor.devices || []).some((d) => this._selectedIds.has(d.entity_id));
      if (!hasSelected) continue;
      const dims = this._getFloorDims(floor);
      const grouped = this._getGroupedZonesForFloor(floor);
      const zonePart =
        grouped.length > 0
          ? ` | gekoppelde zones: ${grouped
              .map((g) => `"${g.zoneName}" = [${g.areaNames.join(" + ")}]`)
              .join(", ")}`
          : "";
      spatialFloorLines.push(
        `- Verdieping "${floor.name}" (${dims.width_m}m × ${dims.depth_m}m, ${FRONT_EDGE_LABELS[floor.front_edge] || "Onderzijde = Voorzijde"})${zonePart}`
      );
    }
    if (spatialFloorLines.length > 0) {
      sections.push(
        `\n## Ruimtelijke Indeling (2D Plattegrond, schaal X/Y: 0–100)\n${spatialFloorLines.join("\n")}`
      );
    }

    const entityLines = [];
    const yamlBlocks = [];

    for (const key of this._selectedIds) {
      if (key.startsWith("dashboard:")) {
        const cached = this._yamlCache.get(key);
        yamlBlocks.push(
          `### Dashboard View (${key})\n\`\`\`yaml\n${cached?.yaml || "# Laden..."}\n\`\`\``
        );
        continue;
      }

      const ent = this._entities.find((e) => e.entity_id === key);
      if (!ent) continue;

      const enriched = this._includeEnriched
        ? this._getDescription(ent.entity_id) || ent.enriched_description
        : null;

      if (["automation", "script", "scene"].includes(ent.domain)) {
        const cached = this._yamlCache.get(key);
        const descLine = enriched ? `Samenvatting: ${enriched}\n` : "";
        yamlBlocks.push(
          `### ${ent.domain.toUpperCase()}: ${ent.name} (${ent.entity_id})\n${descLine}\`\`\`yaml\n${cached?.yaml || "# Laden..."}\n\`\`\``
        );
      } else {
        const capabilities = JSON.stringify(ent.capabilities || {});
        const extraNote = enriched ? ` | beschrijving: "${enriched}"` : "";
        const sp = spatialMap.get(ent.entity_id);
        const spNote = sp
          ? ` | verdieping: "${sp.floor_name}"${sp.zone_name ? ` | hoofdzone: "${sp.zone_name}"` : ""}${sp.area_name ? ` | plattegrond-kamer: "${sp.area_name}"` : ""} | xy: (${Math.round(sp.x)}, ${Math.round(sp.y)}) | afstand: ${sp.x_m.toFixed(2)}m × ${sp.y_m.toFixed(2)}m | positie: "${sp.position_label}"`
          : "";
        entityLines.push(
          `- ${ent.entity_id} | naam: "${ent.name}" | kamer: "${ent.area_name || "Onbekend"}" | state: "${ent.state}"${extraNote}${spNote} | capabilities: ${capabilities}`
        );
      }
    }

    if (entityLines.length > 0) {
      sections.push(`\n## Geselecteerde Apparaten & Entiteiten\n${entityLines.join("\n")}`);
    }
    if (yamlBlocks.length > 0) {
      sections.push(`\n## YAML Definities\n${yamlBlocks.join("\n\n")}`);
    }

    this._outputText = sections.join("\n");
  }

  async _generateBatchExportPrompt() {
    const domain =
      this._feedbackCategory === "automations"
        ? "automation"
        : this._feedbackCategory === "scripts"
          ? "script"
          : "scene";
    let candidates = this._entities.filter((e) => e.domain === domain);
    if (this._feedbackOnlyMissing) {
      candidates = candidates.filter((e) => !this._descriptions[e.entity_id]);
    }
    if (candidates.length === 0) {
      this._feedbackExportPrompt = "";
      this._render();
      return;
    }

    const start = this._feedbackBatchIndex * FEEDBACK_BATCH_LIMIT;
    const batch = candidates.slice(start, start + FEEDBACK_BATCH_LIMIT);

    this._feedbackGenerating = true;
    this._render();

    await Promise.all(
      batch.map((item) =>
        this._fetchYamlForMeta(item.entity_id, {
          kind: domain,
          itemId: item.entity_id,
        })
      )
    );

    const yamlList = batch
      .map((item) => {
        const cached = this._yamlCache.get(item.entity_id);
        return `### ${item.entity_id} (${item.name})\n\`\`\`yaml\n${cached?.yaml || `entity_id: ${item.entity_id}`}\n\`\`\``;
      })
      .join("\n\n");

    const exampleId = batch[0].entity_id;
    this._feedbackExportPrompt = [
      "Analyseer onderstaande Home Assistant definities en schrijf voor elk item één beknopte, duidelijke Nederlandse samenvatting (max. 120 tekens) van wat het precies doet.",
      "",
      "BELANGRIJK: Geef UITSLUITEND een geldig JSON-object terug zonder extra uitleg of tekst buiten het JSON-blok, in precies dit formaat:",
      "```json",
      "{",
      `  "${exampleId}": "Korte samenvatting van de werking en trigger"`,
      "}",
      "```",
      "",
      `Te beschrijven ${this._feedbackCategory} (${batch.length} stuks):`,
      yamlList,
    ].join("\n");

    this._feedbackGenerating = false;
    this._render();
  }

  _validateFeedbackJson() {
    const raw = (this._feedbackJsonInput || "").trim();
    if (!raw) {
      this._feedbackParseResult = {
        ok: false,
        error: "Plak eerst het JSON-antwoord van ChatGPT of Gemini.",
        entries: {},
        unknownIds: [],
      };
      this._render();
      return;
    }

    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const cleaned = fenced ? fenced[1].trim() : raw;

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      this._feedbackParseResult = {
        ok: false,
        error: "Ongeldige JSON-syntax. Controleer accolades, aanhalingstekens en komma's.",
        entries: {},
        unknownIds: [],
      };
      this._render();
      return;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      this._feedbackParseResult = {
        ok: false,
        error: 'Verwacht een JSON-object met {"entity_id": "beschrijving"}.',
        entries: {},
        unknownIds: [],
      };
      this._render();
      return;
    }

    const knownIds = new Set(this._entities.map((e) => e.entity_id));
    const entries = {};
    const unknownIds = [];

    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v !== "string" || !v.trim()) continue;
      if (knownIds.size > 0 && !knownIds.has(k)) {
        unknownIds.push(k);
      }
      entries[k.trim()] = v.trim();
    }

    this._feedbackParseResult = {
      ok: Object.keys(entries).length > 0,
      error: Object.keys(entries).length === 0 ? "Geen bruikbare beschrijvingen gevonden." : null,
      entries,
      unknownIds,
    };
    this._render();
  }

  async _commitParsedDescriptions() {
    if (!this._hass || !this._feedbackParseResult?.ok) return;
    try {
      const res = await this._hass.callWS({
        type: "homecontext/save_descriptions",
        descriptions: this._feedbackParseResult.entries,
        merge: true,
      });
      this._descriptions = res.descriptions || this._descriptions;
      this._feedbackJsonInput = "";
      this._feedbackParseResult = null;
      this._statusMessage = `${res.saved_count} AI-beschrijving(en) opgeslagen in .storage.`;
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    } catch (err) {
      console.error("Failed saving descriptions:", err);
    }
  }

  async _deleteDescription(itemId) {
    if (!this._hass) return;
    try {
      const res = await this._hass.callWS({
        type: "homecontext/delete_description",
        item_id: itemId,
      });
      this._descriptions = res.descriptions || {};
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    } catch (err) {
      console.error("Delete description failed:", err);
    }
  }

  async _copyText(text, flagName) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      this[flagName] = true;
      this._render();
      setTimeout(() => {
        this[flagName] = false;
        this._render();
      }, 1800);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  }

  _clearSelection() {
    this._selectedIds.clear();
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  _renderStudioView() {
    const activePreset =
      PROMPT_PRESETS.find((p) => p.id === this._selectedPreset) || PROMPT_PRESETS[0];
    const charCount = this._outputText.length;
    const tokenEstimate = Math.ceil(charCount / 4);
    const activeSourceSections = SOURCE_CATEGORIES.filter((s) => this._activeSources.has(s.id));

    return `
      <!-- Stap 1: Doel & Presets -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">1. Wat wil je doen met je AI?</h2>
            <p class="step-sub">Kies een suggestie of laat leeg voor alleen context.</p>
          </div>
        </div>

        <div class="bar-grid">
          ${PROMPT_PRESETS.map(
            (p) => `
            <button class="wide-bar ${this._selectedPreset === p.id ? "active" : ""}" data-preset="${p.id}">
              <span class="bar-title">${this._escapeHtml(p.label)}</span>
              <span class="bar-desc">${this._escapeHtml(p.summary)}</span>
            </button>`
          ).join("")}
        </div>

        <div class="tip">${this._escapeHtml(activePreset.tip)}</div>

        <textarea id="questionInput" rows="3" placeholder="Eigen vraag (optioneel — laat leeg voor alleen schone context)...">${this._escapeHtml(this._customQuestion)}</textarea>
      </section>

      <!-- Stap 2: Bronnen kiezen -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">2. Uit welke categorieën wil je selecteren?</h2>
            <p class="step-sub">Klik één of meerdere brede blokken aan om de items te tonen.</p>
          </div>
        </div>

        <div class="bar-grid">
          ${SOURCE_CATEGORIES.map(
            (cat) => `
            <button class="wide-bar ${this._activeSources.has(cat.id) ? "active" : ""}" data-source="${cat.id}">
              <span class="bar-title">${this._escapeHtml(cat.label)}</span>
              <span class="bar-desc">${this._escapeHtml(cat.sub)}</span>
            </button>`
          ).join("")}
        </div>
      </section>

      <!-- Stap 3: Actieve secties & klikbare item-labels -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">3. Kies de apparaten, automations of views</h2>
            <p class="step-sub">Filter op kamer of type en klik op de labels om ze aan je context toe te voegen.</p>
          </div>
          <div style="display:flex;gap:12px;font-size:12px;">
            <label><input type="checkbox" id="noiseToggle" ${this._includeNoise ? "checked" : ""} /> Toon diagnostiek</label>
            <label><input type="checkbox" id="privacyToggle" ${this._maskSensitive ? "checked" : ""} /> Privacy-masking</label>
          </div>
        </div>

        <input type="text" id="searchInput" placeholder="Zoek op naam, entity_id of kamer..." value="${this._escapeHtml(this._search)}" />

        <div class="chip-row">
          <button class="chip-btn ${this._areaFilter === "all" ? "active" : ""}" data-area="all">Alle kamers</button>
          ${this._areas
            .map(
              (a) =>
                `<button class="chip-btn ${this._areaFilter === a.id ? "active" : ""}" data-area="${this._escapeHtml(a.id)}">${this._escapeHtml(a.name)}</button>`
            )
            .join("")}
        </div>

        ${
          this._activeSources.has("entities")
            ? `<div class="chip-row">
                ${DOMAIN_FILTERS.map(
                  (d) =>
                    `<button class="chip-btn ${this._domainFilter === d.id ? "active" : ""}" data-domain="${d.id}">${d.label}</button>`
                ).join("")}
              </div>`
            : ""
        }

        ${
          this._loading
            ? `<p class="meta">Gegevens laden uit Home Assistant...</p>`
            : activeSourceSections.length === 0
              ? `<p class="meta">Activeer bij stap 2 minimaal één categorie om items te kiezen.</p>`
              : activeSourceSections
                  .map((sec) => {
                    const items = this._getItemsForSource(sec.id);
                    return `
                      <div style="border-top:1px solid var(--divider-color, rgba(0,0,0,0.08));padding-top:12px;display:flex;flex-direction:column;gap:10px;">
                        <div class="actions">
                          <span style="font-size:14px;font-weight:600;">${this._escapeHtml(sec.label)} (${items.length})</span>
                          <div style="display:flex;gap:6px;">
                            <button class="btn-secondary select-src-btn" data-src="${sec.id}" ${items.length === 0 ? "disabled" : ""}>Alles selecteren (${items.length})</button>
                            <button class="btn-secondary deselect-src-btn" data-src="${sec.id}" ${items.length === 0 ? "disabled" : ""}>Deselecteer</button>
                          </div>
                        </div>
                        <div class="item-grid">
                          ${
                            items.length === 0
                              ? `<p class="meta">Geen items gevonden voor dit filter.</p>`
                              : items
                                  .map(
                                    (item) => `
                                <button class="item-tile ${this._selectedIds.has(item.key) ? "selected" : ""}" data-key="${this._escapeHtml(item.key)}" data-src="${sec.id}">
                                  <span class="bar-title">${this._selectedIds.has(item.key) ? "✓ " : ""}${this._escapeHtml(item.name)}</span>
                                  <span class="bar-desc">${item.enriched ? "★ " : ""}${this._escapeHtml(item.summary)}</span>
                                  ${item.spatialBadge ? `<span class="meta" style="color:var(--primary-color,#03a9f4);font-weight:500;">${this._escapeHtml(item.spatialBadge)}</span>` : ""}
                                  <span class="meta">${this._escapeHtml(item.meta)}</span>
                                </button>`
                                  )
                                  .join("")
                          }
                        </div>
                      </div>`;
                  })
                  .join("")
        }
      </section>

      <!-- Stap 4: Live Output onderaan -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">4. Klaar voor je AI — Output kopiëren</h2>
            <p class="step-sub">Controleer of bewerk de samengestelde context voordat je kopieert naar Gemini of ChatGPT.</p>
          </div>
          <span class="meta">${charCount.toLocaleString()} tekens · ~${tokenEstimate.toLocaleString()} tokens</span>
        </div>

        ${
          this._customCards.length > 0
            ? `<div class="tip">Meegegeven custom cards: <strong>${this._escapeHtml(this._customCards.join(", "))}</strong></div>`
            : ""
        }

        ${
          tokenEstimate > TOKEN_WARNING_THRESHOLD
            ? `<div class="warn-box">Let op: deze context is ~${tokenEstimate.toLocaleString()} tokens groot. Overweeg een subselectie per kamer of zet diagnostiek uit voor gratis web-LLM's.</div>`
            : ""
        }

        <textarea id="outputArea" class="mono" placeholder="Selecteer hierboven een of meer labels om je prompt op te bouwen...">${this._escapeHtml(this._outputText)}</textarea>

        <div class="actions">
          <button class="btn-secondary" id="clearBtn">Wis selectie</button>
          <button class="btn-primary" id="copyBtn">${this._copied ? "Gekopieerd!" : "Kopieer prompt"}</button>
        </div>
      </section>
    `;
  }

  _renderManageView() {
    const descEntries = Object.entries(this._descriptions);
    const domain =
      this._feedbackCategory === "automations"
        ? "automation"
        : this._feedbackCategory === "scripts"
          ? "script"
          : "scene";
    const totalInCat = this._entities.filter((e) => e.domain === domain);
    const missingInCat = totalInCat.filter((e) => !this._descriptions[e.entity_id]);

    return `
      ${
        this._statusMessage
          ? `<div class="tip" style="display:flex;justify-content:space-between;align-items:center;">
              <span>${this._escapeHtml(this._statusMessage)}</span>
              <button class="btn-secondary" id="dismissStatusBtn">Sluiten</button>
            </div>`
          : ""
      }

      <!-- Statusoverzicht -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">Statusoverzicht (.storage)</h2>
            <p class="step-sub">Alle verrijkingen en voorkeuren worden lokaal in Home Assistant opgeslagen.</p>
          </div>
        </div>
        <div class="bar-grid">
          <div class="stat-box">
            <span class="meta">AI-beschrijvingen opgeslagen</span>
            <strong style="font-size:20px;display:block;margin-top:4px;">${descEntries.length} items</strong>
          </div>
          <div class="stat-box">
            <span class="meta">2D Plattegrond</span>
            <strong style="font-size:20px;display:block;margin-top:4px;">${this._floorplans.reduce((acc, f) => acc + (f.devices?.length || 0), 0)} apparaten</strong>
            <span class="meta">${this._floorplans.length} verdieping(en)</span>
          </div>
          <div class="stat-box">
            <span class="meta">Actieve custom cards</span>
            <strong style="font-size:20px;display:block;margin-top:4px;">${this._customCards.length} kaarten</strong>
          </div>
          <div class="stat-box">
            <span class="meta">Privacy & Ruisfilter</span>
            <strong style="font-size:15px;display:block;margin-top:6px;">
              ${this._maskSensitive ? "Masking aan" : "Masking uit"} · ${!this._includeNoise ? "Ruis verborgen" : "Alles zichtbaar"}
            </strong>
          </div>
        </div>
        <div class="actions">
          <button class="btn-secondary" data-nav-tab="floorplan">Open 2D Plattegrond editor</button>
        </div>
      </section>

      <!-- Module C: Zero-API AI-Feedbackloop -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">Zero-API AI-Feedbackloop (Slimme Beschrijvingen)</h2>
            <p class="step-sub">Gebruik ChatGPT of Gemini één keer om je Automations, Scripts en Scenes beknopt samen te vatten.</p>
          </div>
        </div>

        <div class="chip-row">
          <button class="chip-btn ${this._feedbackCategory === "automations" ? "active" : ""}" data-fb-cat="automations">Automations</button>
          <button class="chip-btn ${this._feedbackCategory === "scripts" ? "active" : ""}" data-fb-cat="scripts">Scripts</button>
          <button class="chip-btn ${this._feedbackCategory === "scenes" ? "active" : ""}" data-fb-cat="scenes">Scenes</button>
          <label style="margin-left:auto;font-size:12px;display:flex;align-items:center;gap:6px;">
            <input type="checkbox" id="fbOnlyMissing" ${this._feedbackOnlyMissing ? "checked" : ""} />
            Alleen zonder beschrijving (${missingInCat.length}/${totalInCat.length})
          </label>
        </div>

        <div class="actions">
          <button class="btn-primary" id="generateBatchBtn" ${this._feedbackGenerating ? "disabled" : ""}>
            ${this._feedbackGenerating ? "YAML ophalen..." : "1. Genereer export-prompt"}
          </button>
          ${
            this._feedbackExportPrompt
              ? `<button class="btn-secondary" id="copyFeedbackPromptBtn">${this._feedbackExportCopied ? "Gekopieerd!" : "Kopieer export-prompt"}</button>`
              : ""
          }
        </div>

        ${
          this._feedbackExportPrompt
            ? `<textarea class="mono" readonly style="min-height:160px;">${this._escapeHtml(this._feedbackExportPrompt)}</textarea>`
            : ""
        }

        <div style="border-top:1px solid var(--divider-color, rgba(0,0,0,0.08));padding-top:12px;display:flex;flex-direction:column;gap:8px;">
          <label style="font-size:13px;font-weight:600;" for="feedbackJsonInput">2. Plak JSON-antwoord terug</label>
          <textarea id="feedbackJsonInput" class="mono" style="min-height:130px;" placeholder='{"automation.voorbeeld": "Schakelt halverlichting aan bij beweging na zonsondergang"}'>${this._escapeHtml(this._feedbackJsonInput)}</textarea>
          <div class="actions">
            <button class="btn-secondary" id="validateFeedbackBtn">Valideer JSON</button>
            ${
              this._feedbackParseResult?.ok
                ? `<button class="btn-primary" id="commitFeedbackBtn">Opslaan in HomeContext (${Object.keys(this._feedbackParseResult.entries).length})</button>`
                : ""
            }
          </div>
          ${
            this._feedbackParseResult
              ? this._feedbackParseResult.ok
                ? `<div class="tip">Geldig JSON: ${Object.keys(this._feedbackParseResult.entries).length} beschrijving(en) klaar om op te slaan.${
                    this._feedbackParseResult.unknownIds.length
                      ? ` Onbekende ID's: ${this._escapeHtml(this._feedbackParseResult.unknownIds.join(", "))}`
                      : ""
                  }</div>`
                : `<div class="warn-box">${this._escapeHtml(this._feedbackParseResult.error || "Validatie mislukt")}</div>`
              : ""
          }
        </div>
      </section>

      <!-- Module E: Custom Cards & Standaard instellingen -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">Dashboard & Custom Card Voorkeuren</h2>
            <p class="step-sub">Geselecteerde kaarten worden automatisch als instructie meegegeven bij dashboard-prompts.</p>
          </div>
        </div>

        <div class="bar-grid">
          ${AVAILABLE_CUSTOM_CARDS.map((card) => {
            const active = this._customCards.includes(card);
            return `
              <button class="wide-bar ${active ? "active" : ""}" data-card="${this._escapeHtml(card)}">
                <span class="bar-title">${active ? "✓ " : ""}${this._escapeHtml(card)}</span>
                <span class="bar-desc">${active ? "Actief in prompts" : "Klik om toe te voegen"}</span>
              </button>`;
          }).join("")}
        </div>

        <div style="display:flex;gap:8px;">
          <input type="text" id="customCardInput" placeholder="Extra custom card naam (bijv. horizon-card)..." value="${this._escapeHtml(this._customCardInput)}" />
          <button class="btn-secondary" id="addCustomCardBtn" style="white-space:nowrap;">Toevoegen</button>
        </div>

        <div style="border-top:1px solid var(--divider-color, rgba(0,0,0,0.08));padding-top:12px;display:flex;flex-direction:column;gap:8px;font-size:13px;">
          <label><input type="checkbox" id="settingHideNoise" ${!this._includeNoise ? "checked" : ""} /> Diagnostische ruis-entiteiten standaard verbergen</label>
          <label><input type="checkbox" id="settingMaskSensitive" ${this._maskSensitive ? "checked" : ""} /> Gevoelige attributen (GPS, IP, tokens) standaard maskeren</label>
          <label><input type="checkbox" id="settingIncludeEnriched" ${this._includeEnriched ? "checked" : ""} /> Opgeslagen AI-beschrijvingen standaard meesturen in context</label>
        </div>
      </section>

      <!-- Module E: Opgeslagen beschrijvingen beheren -->
      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">Opgeslagen beschrijvingen beheren (${descEntries.length})</h2>
            <p class="step-sub">Pas samenvattingen direct aan of verwijder verouderde items.</p>
          </div>
        </div>
        ${
          descEntries.length === 0
            ? `<p class="meta">Nog geen beschrijvingen opgeslagen. Start hierboven stap 1 van de AI-Feedbackloop.</p>`
            : `<div style="display:flex;flex-direction:column;gap:8px;">
                ${descEntries
                  .map(
                    ([itemId, text]) => `
                  <div class="stat-box" style="display:flex;flex-direction:column;gap:6px;">
                    <div class="actions">
                      <strong style="font-size:12px;font-family:monospace;">${this._escapeHtml(itemId)}</strong>
                      <div style="display:flex;gap:6px;">
                        <button class="btn-secondary edit-desc-btn" data-id="${this._escapeHtml(itemId)}">Bewerk</button>
                        <button class="btn-secondary del-desc-btn" data-id="${this._escapeHtml(itemId)}">Verwijder</button>
                      </div>
                    </div>
                    ${
                      this._editingDescriptionId === itemId
                        ? `<div style="display:flex;gap:6px;">
                            <input type="text" id="editDescField" value="${this._escapeHtml(this._editingDescriptionText)}" />
                            <button class="btn-primary" id="saveEditDescBtn">Opslaan</button>
                          </div>`
                        : `<span style="font-size:13px;">${this._escapeHtml(text)}</span>`
                    }
                  </div>`
                  )
                  .join("")}
              </div>`
        }
      </section>
    `;
  }

  _renderFloorplanView() {
    const activeFloor =
      this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0] || null;
    const selectedRoom = activeFloor
      ? (activeFloor.rooms || []).find((r) => r.id === this._selectedRoomId) || null
      : null;
    const groupedZones = activeFloor ? this._getGroupedZonesForFloor(activeFloor) : [];

    const placedAllIds = new Set();
    for (const fl of this._floorplans) {
      for (const d of fl.devices || []) placedAllIds.add(d.entity_id);
    }

    const q = this._devicePaletteSearch.trim().toLowerCase();
    const deviceCandidates = this._entities.filter((e) => {
      if (["automation", "script", "scene"].includes(e.domain)) return false;
      if (!q) return true;
      return `${e.name} ${e.entity_id} ${e.area_name || ""}`.toLowerCase().includes(q);
    });

    return `
      ${
        this._statusMessage
          ? `<div class="tip" style="display:flex;justify-content:space-between;align-items:center;">
              <span>${this._escapeHtml(this._statusMessage)}</span>
              <button class="btn-secondary" id="dismissFpStatusBtn">Sluiten</button>
            </div>`
          : ""
      }

      <section class="step-card">
        <div class="step-header">
          <div>
            <h2 class="step-title">2D Verdiepings-editor (Schaal, Snapping & Vergrendeling)</h2>
            <p class="step-sub">Bepaal echte verdiepingsmaten (m of cm), snap kamers strak aan elkaar en vergrendel je indeling tegen per ongeluk verschuiven.</p>
          </div>
          <button class="btn-primary" id="saveFloorplansBtn" ${this._savingFloorplans ? "disabled" : ""}>
            ${this._savingFloorplans ? "Opslaan..." : this._floorplansDirty ? "Opslaan in .storage *" : "Opslaan in .storage"}
          </button>
        </div>

        <div class="chip-row">
          ${this._floorplans
            .map((f) => {
              const fd = this._getFloorDims(f);
              return `
            <button class="chip-btn ${activeFloor?.id === f.id ? "active" : ""}" data-select-floor="${this._escapeHtml(f.id)}">
              ${this._escapeHtml(f.name)} · ${fd.width_m}×${fd.depth_m}m (${f.devices?.length || 0})
            </button>`;
            })
            .join("")}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <input type="text" id="newFloorNameInput" placeholder="Nieuwe verdieping (bijv. Eerste verdieping)..." value="${this._escapeHtml(this._newFloorName)}" style="flex:1;min-width:200px;" />
          <button class="btn-secondary" id="addFloorBtn">+ Verdieping toevoegen</button>
        </div>

        ${
          !activeFloor
            ? `<div class="tip">Nog geen verdiepingen aangemaakt. Voeg hierboven je eerste verdieping (bijv. <strong>Begane grond</strong>) toe.</div>`
            : (() => {
                const dims = this._getFloorDims(activeFloor);
                const allLocked =
                  (activeFloor.rooms || []).length > 0 &&
                  activeFloor.rooms.every((r) => Boolean(r.locked));
                const gridPctX = Math.max(2, (1 / dims.width_m) * 100);
                const gridPctY = Math.max(2, (1 / dims.depth_m) * 100);
                const ticksX = [0, 25, 50, 75, 100].map((p) => {
                  const v = this._pctToPhys(p, dims.width_m, dims.unit);
                  return dims.unit === "cm" ? `${v}cm` : `${v.toFixed(1)}m`;
                });
                const ticksY = [0, 25, 50, 75, 100].map((p) => {
                  const v = this._pctToPhys(p, dims.depth_m, dims.unit);
                  return dims.unit === "cm" ? `${v}` : `${v.toFixed(1)}`;
                });

                return `
          <div style="border-top:1px solid var(--divider-color,rgba(0,0,0,0.08));padding-top:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
            <div class="chip-row" role="group" aria-label="Bewerkingsmodus">
              <button class="chip-btn ${this._editorMode === "rooms" ? "active" : ""}" data-editor-mode="rooms">Kamers bewerken</button>
              <button class="chip-btn ${this._editorMode === "devices" ? "active" : ""}" data-editor-mode="devices">Apparaten (kamers vast)</button>
              <button class="chip-btn ${this._editorMode === "locked" ? "active" : ""}" data-editor-mode="locked">Alles vergrendeld</button>
            </div>
            <div class="chip-row">
              <button class="btn-secondary" id="addRoomBtn">+ Kamer-rechthoek</button>
              ${
                (activeFloor.rooms || []).length > 0
                  ? `<button class="btn-secondary" id="toggleAllLockBtn">${allLocked ? "Ontgrendel kamers" : "Vergrendel kamers"}</button>`
                  : ""
              }
              <button class="btn-secondary" id="deleteFloorBtn" style="color:#e11d48;">Verwijder verdieping</button>
            </div>
          </div>

          <div class="stat-box" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <div class="chip-row">
              <span class="meta">Eenheid:</span>
              <button class="chip-btn ${dims.unit === "m" ? "active" : ""}" data-unit="m">m</button>
              <button class="chip-btn ${dims.unit === "cm" ? "active" : ""}" data-unit="cm">cm</button>
            </div>
            <label style="font-size:11px;">Breedte (${dims.unit}):
              <input type="number" id="floorWidthInput" step="${dims.unit === "cm" ? 25 : 0.5}" min="${dims.unit === "cm" ? 200 : 2}" max="${dims.unit === "cm" ? 5000 : 50}" value="${dims.unit === "cm" ? Math.round(dims.width_m * 100) : dims.width_m}" style="width:76px;margin-left:4px;padding:4px 6px;" />
            </label>
            <label style="font-size:11px;">Diepte (${dims.unit}):
              <input type="number" id="floorDepthInput" step="${dims.unit === "cm" ? 25 : 0.5}" min="${dims.unit === "cm" ? 200 : 2}" max="${dims.unit === "cm" ? 5000 : 50}" value="${dims.unit === "cm" ? Math.round(dims.depth_m * 100) : dims.depth_m}" style="width:76px;margin-left:4px;padding:4px 6px;" />
            </label>
            <button class="chip-btn ${dims.snap_enabled ? "active" : ""}" id="toggleSnapBtn">Snap ${dims.snap_enabled ? "Aan" : "Uit"}</button>
            ${
              dims.snap_enabled
                ? `<select id="snapStepSelect" style="padding:5px 8px;border-radius:6px;border:1px solid var(--divider-color,rgba(0,0,0,0.18));background:var(--card-background-color,#fff);color:var(--primary-text-color);font-size:11px;">
                    <option value="10" ${dims.snap_step_cm === 10 ? "selected" : ""}>10 cm</option>
                    <option value="25" ${dims.snap_step_cm === 25 ? "selected" : ""}>25 cm</option>
                    <option value="50" ${dims.snap_step_cm === 50 ? "selected" : ""}>50 cm</option>
                  </select>`
                : ""
            }
            <select id="frontEdgeSelect" style="margin-left:auto;padding:5px 8px;border-radius:6px;border:1px solid var(--divider-color,rgba(0,0,0,0.18));background:var(--card-background-color,#fff);color:var(--primary-text-color);font-size:11px;">
              ${Object.entries(FRONT_EDGE_LABELS)
                .map(
                  ([k, lbl]) =>
                    `<option value="${k}" ${activeFloor.front_edge === k ? "selected" : ""}>${this._escapeHtml(lbl)}</option>`
                )
                .join("")}
            </select>
          </div>

          ${
            groupedZones.length > 0
              ? `<div class="tip">Actieve hoofdzones op ${this._escapeHtml(activeFloor.name)}: ${groupedZones
                  .map((g) => `<strong>${this._escapeHtml(g.zoneName)}</strong> (${this._escapeHtml(g.areaNames.join(" + "))})`)
                  .join(" · ")}</div>`
              : ""
          }

          ${
            this._armedEntityId
              ? `<div class="tip" style="display:flex;justify-content:space-between;align-items:center;">
                  <span>Klik nu op de gewenste plek in de plattegrond om <strong>${this._escapeHtml(this._armedEntityId)}</strong> te plaatsen.</span>
                  <button class="btn-secondary" id="cancelArmedBtn">Annuleren</button>
                </div>`
              : ""
          }

          <div class="fp-layout">
            <div>
              <div class="stat-box" style="padding:10px;">
                <div class="fp-ruler-x">
                  ${ticksX.map((t) => `<span>${this._escapeHtml(t)}</span>`).join("")}
                </div>
                <div style="display:flex;align-items:stretch;gap:6px;">
                  <div class="fp-ruler-y">
                    ${ticksY.map((t) => `<span>${this._escapeHtml(t)}</span>`).join("")}
                  </div>
                  <div id="floorplanCanvas" class="fp-canvas" data-front="${this._escapeHtml(activeFloor.front_edge || "bottom")}" style="flex:1;aspect-ratio:${dims.width_m}/${dims.depth_m};background-size:${gridPctX}% ${gridPctY}%;">
                    <div class="fp-front-bar fp-front-${this._escapeHtml(activeFloor.front_edge || "bottom")}">
                      Voorzijde / Raamkant
                    </div>
                    <div id="fpGuidesLayer" style="position:absolute;inset:0;pointer-events:none;z-index:5;"></div>
                    ${(activeFloor.rooms || [])
                      .map((room) => {
                        const isSel = selectedRoom?.id === room.id;
                        const label = room.area_name || room.area_id || "Kamer";
                        const isProtected = this._editorMode !== "rooms" || Boolean(room.locked);
                        const spanW = this._formatPhysSpan(room.width, dims.width_m, dims.unit);
                        const spanH = this._formatPhysSpan(room.height, dims.depth_m, dims.unit);
                        return `
                          <div
                            class="fp-room ${isSel ? "selected" : ""} ${isProtected ? "locked" : ""}"
                            data-room-id="${this._escapeHtml(room.id)}"
                            style="left:${room.x}%;top:${room.y}%;width:${room.width}%;height:${room.height}%;border-color:${this._escapeHtml(room.color || "#0284c7")};background:${this._escapeHtml(room.color || "#0284c7")}1a;"
                          >
                            <div class="fp-room-label">
                              <strong>${this._escapeHtml(label)} ${room.locked ? "🔒" : ""}</strong>
                              <span class="fp-zone-tag">${this._escapeHtml(spanW)} × ${this._escapeHtml(spanH)}</span>
                              ${room.zone_name ? `<span class="fp-zone-tag">Zone: ${this._escapeHtml(room.zone_name)}</span>` : ""}
                            </div>
                            ${
                              isProtected
                                ? ""
                                : `<div class="fp-resize-handle" data-resize-room="${this._escapeHtml(room.id)}" title="Sleep om kamer te schalen"></div>`
                            }
                          </div>`;
                      })
                      .join("")}

                    ${(activeFloor.devices || [])
                      .map((dev) => {
                        const ent = this._entities.find((e) => e.entity_id === dev.entity_id);
                        const label = ent ? ent.name : dev.entity_id;
                        const cLabel =
                          dims.unit === "cm"
                            ? `${this._pctToPhys(dev.x, dims.width_m, "cm")},${this._pctToPhys(dev.y, dims.depth_m, "cm")}`
                            : `${this._pctToPhys(dev.x, dims.width_m, "m").toFixed(1)},${this._pctToPhys(dev.y, dims.depth_m, "m").toFixed(1)}m`;
                        return `
                          <div
                            class="fp-device"
                            data-dev-id="${this._escapeHtml(dev.entity_id)}"
                            style="left:${dev.x}%;top:${dev.y}%;"
                            title="${this._escapeHtml(label)} — ${this._escapeHtml(cLabel)}"
                          >
                            <span class="fp-device-dot"></span>
                            <span class="fp-device-name">${this._escapeHtml(label)}</span>
                            <span class="fp-device-coords">${this._escapeHtml(cLabel)}</span>
                          </div>`;
                      })
                      .join("")}
                  </div>
                </div>
              </div>
              <p class="meta" style="margin-top:6px;">
                ${
                  this._editorMode === "rooms"
                    ? `Kamers bewerken · Raster 1×1m · Snap ${dims.snap_enabled ? `${dims.snap_step_cm} cm + kamer-randen` : "uit"}`
                    : this._editorMode === "devices"
                      ? "Apparatenmodus: kamers zijn beschermd tegen verschuiven."
                      : "Alles vergrendeld tegen per ongeluk verplaatsen of schalen."
                }
              </p>
            </div>

            <div class="fp-sidebar">
              ${
                selectedRoom
                  ? `<div class="stat-box" style="display:flex;flex-direction:column;gap:8px;">
                      <div class="actions">
                        <strong style="font-size:13px;">Kamer (${dims.unit})</strong>
                        <div class="chip-row">
                          <button class="btn-secondary" id="toggleRoomLockBtn" style="padding:4px 8px;">${selectedRoom.locked ? "Ontgrendel" : "Vergrendel"}</button>
                          <button class="btn-secondary" id="deleteRoomBtn" style="padding:4px 8px;color:#e11d48;">Verwijder</button>
                        </div>
                      </div>
                      <label style="font-size:11px;">Home Assistant Area (Kamer)
                        <select id="roomAreaSelect" style="width:100%;margin-top:3px;padding:7px;border-radius:6px;border:1px solid var(--divider-color,rgba(0,0,0,0.18));background:var(--card-background-color,#fff);color:var(--primary-text-color);font-size:12px;">
                          <option value="">-- Kies Area --</option>
                          ${this._areas
                            .map(
                              (a) =>
                                `<option value="${this._escapeHtml(a.id)}" ${selectedRoom.area_id === a.id ? "selected" : ""}>${this._escapeHtml(a.name)}</option>`
                            )
                            .join("")}
                        </select>
                      </label>
                      <label style="font-size:11px;">Overkoepelende hoofdzone (optioneel)
                        <input type="text" id="roomZoneInput" placeholder="Bijv. Zolder (koppelt sub-kamers)" value="${this._escapeHtml(selectedRoom.zone_name || "")}" />
                      </label>
                      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;">
                        <label>X (${dims.unit})<input type="number" id="roomXInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.x, dims.width_m, dims.unit)}" /></label>
                        <label>Y (${dims.unit})<input type="number" id="roomYInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.y, dims.depth_m, dims.unit)}" /></label>
                        <label>Breedte (${dims.unit})<input type="number" id="roomWInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.width, dims.width_m, dims.unit)}" /></label>
                        <label>Diepte (${dims.unit})<input type="number" id="roomHInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.height, dims.depth_m, dims.unit)}" /></label>
                      </div>
                    </div>`
                  : `<div class="stat-box"><span class="meta">Klik op een kamer op de plattegrond om HA Area, hoofdzone of exacte maten in ${dims.unit} aan te passen.</span></div>`
              }

              <div class="stat-box" style="display:flex;flex-direction:column;gap:8px;">
                <strong style="font-size:13px;">Apparaten plaatsen (${activeFloor.devices?.length || 0} op deze verdieping)</strong>
                <input type="text" id="paletteSearchInput" placeholder="Filter apparaten..." value="${this._escapeHtml(this._devicePaletteSearch)}" />
                <div style="max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
                  ${deviceCandidates
                    .slice(0, 40)
                    .map((ent) => {
                      const onThisFloor = (activeFloor.devices || []).find((d) => d.entity_id === ent.entity_id);
                      const placedElsewhere = !onThisFloor && placedAllIds.has(ent.entity_id);
                      return `
                        <div class="fp-palette-item" draggable="${this._editorMode !== "locked"}" data-drag-entity="${this._escapeHtml(ent.entity_id)}">
                          <div style="min-width:0;flex:1;">
                            <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._escapeHtml(ent.name)}</div>
                            <div class="meta" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                              ${
                                onThisFloor
                                  ? `Op ${this._formatPhysSpan(onThisFloor.x, dims.width_m, dims.unit)} × ${this._formatPhysSpan(onThisFloor.y, dims.depth_m, dims.unit)}`
                                  : placedElsewhere
                                    ? "Op andere verdieping"
                                    : ent.area_name || ent.domain
                              }
                            </div>
                          </div>
                          ${
                            onThisFloor
                              ? `<button class="btn-secondary remove-fp-dev-btn" data-entity="${this._escapeHtml(ent.entity_id)}" style="padding:4px 8px;">Wis</button>`
                              : `<button class="btn-secondary arm-fp-dev-btn" data-entity="${this._escapeHtml(ent.entity_id)}" style="padding:4px 8px;">Plaats</button>`
                          }
                        </div>`;
                    })
                    .join("")}
                </div>
              </div>
            </div>
          </div>`;
              })()
        }
      </section>
    `;
  }

  _render() {
    if (!this.shadowRoot) return;
    const tokenEstimate = Math.ceil(this._outputText.length / 4);

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          min-height: 100vh;
          background: var(--primary-background-color, #f4f6f8);
          color: var(--primary-text-color, #1e293b);
          font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif);
        }
        .toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding: 12px 20px;
          background: var(--app-header-background-color, var(--primary-color, #03a9f4));
          color: var(--app-header-text-color, #ffffff);
        }
        .nav-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .nav-tab {
          padding: 6px 12px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          background: transparent;
          color: inherit;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
        }
        .nav-tab.active {
          background: rgba(255, 255, 255, 0.22);
          border-color: rgba(255, 255, 255, 0.6);
          font-weight: 600;
        }
        .flow {
          max-width: 1040px;
          margin: 0 auto;
          padding: 18px 16px 40px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .step-card {
          background: var(--card-background-color, #ffffff);
          border-radius: var(--ha-card-border-radius, 14px);
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.1));
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .step-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .step-title {
          font-size: 16px;
          font-weight: 600;
          margin: 0;
        }
        .step-sub {
          font-size: 13px;
          color: var(--secondary-text-color, #64748b);
          margin: 2px 0 0;
        }
        .bar-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 8px;
        }
        .stat-box {
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.1));
          background: var(--secondary-background-color, #f8fafc);
        }
        .wide-bar {
          text-align: left;
          padding: 11px 14px;
          border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
          background: var(--secondary-background-color, #f8fafc);
          color: var(--primary-text-color);
          cursor: pointer;
          transition: border-color 0.15s, background 0.15s;
        }
        .wide-bar.active {
          border-color: var(--primary-color, #03a9f4);
          background: rgba(3, 169, 244, 0.1);
        }
        .bar-title {
          font-size: 13px;
          font-weight: 600;
          display: block;
        }
        .bar-desc {
          font-size: 12px;
          color: var(--secondary-text-color, #64748b);
          display: block;
          margin-top: 2px;
        }
        .chip-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-items: center;
        }
        .chip-btn {
          padding: 6px 12px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.14));
          background: transparent;
          color: var(--primary-text-color);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
        }
        .chip-btn.active {
          background: var(--primary-color, #03a9f4);
          border-color: var(--primary-color, #03a9f4);
          color: #ffffff;
        }
        .item-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 8px;
        }
        .item-tile {
          text-align: left;
          padding: 11px 13px;
          border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
          background: var(--card-background-color, #ffffff);
          color: var(--primary-text-color);
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .item-tile.selected {
          border-color: var(--primary-color, #03a9f4);
          background: rgba(3, 169, 244, 0.1);
        }
        input[type="text"], textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.18));
          background: var(--secondary-background-color, #f8fafc);
          color: var(--primary-text-color);
          font-family: inherit;
          font-size: 13px;
        }
        textarea.mono {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px;
          line-height: 1.5;
          min-height: 220px;
          resize: vertical;
        }
        .tip {
          padding: 10px 12px;
          border-radius: 8px;
          background: rgba(3, 169, 244, 0.08);
          font-size: 13px;
        }
        .warn-box {
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid rgba(217, 119, 6, 0.4);
          background: rgba(245, 158, 11, 0.12);
          font-size: 13px;
        }
        .actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }
        .btn-primary {
          padding: 10px 18px;
          border-radius: 8px;
          border: none;
          background: var(--primary-color, #03a9f4);
          color: #ffffff;
          font-weight: 600;
          cursor: pointer;
        }
        .btn-secondary {
          padding: 8px 13px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.18));
          background: transparent;
          color: var(--primary-text-color);
          cursor: pointer;
          font-size: 12px;
        }
        .meta {
          font-size: 12px;
          color: var(--secondary-text-color, #64748b);
          font-variant-numeric: tabular-nums;
        }
        .fp-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(260px, 1fr);
          gap: 14px;
          align-items: start;
        }
        @media (max-width: 820px) {
          .fp-layout {
            grid-template-columns: 1fr;
          }
        }
        .fp-ruler-x {
          display: flex;
          justify-content: space-between;
          margin-left: 34px;
          margin-bottom: 4px;
          font-size: 10px;
          font-family: monospace;
          color: var(--secondary-text-color, #64748b);
        }
        .fp-ruler-y {
          width: 28px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          text-align: right;
          font-size: 10px;
          font-family: monospace;
          color: var(--secondary-text-color, #64748b);
          flex-shrink: 0;
        }
        .fp-canvas {
          position: relative;
          width: 100%;
          max-height: 460px;
          border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.16));
          background-color: var(--secondary-background-color, #f8fafc);
          background-image:
            linear-gradient(to right, rgba(100, 116, 139, 0.12) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(100, 116, 139, 0.12) 1px, transparent 1px);
          overflow: hidden;
          user-select: none;
          touch-action: none;
        }
        .fp-front-bar {
          position: absolute;
          background: rgba(3, 169, 244, 0.16);
          color: var(--primary-color, #0284c7);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.03em;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          z-index: 1;
        }
        .fp-front-bottom { left: 0; right: 0; bottom: 0; height: 20px; border-top: 2px dashed var(--primary-color, #0284c7); }
        .fp-front-top { left: 0; right: 0; top: 0; height: 20px; border-bottom: 2px dashed var(--primary-color, #0284c7); }
        .fp-front-left { left: 0; top: 0; bottom: 0; width: 22px; writing-mode: vertical-rl; border-right: 2px dashed var(--primary-color, #0284c7); }
        .fp-front-right { right: 0; top: 0; bottom: 0; width: 22px; writing-mode: vertical-rl; border-left: 2px dashed var(--primary-color, #0284c7); }
        .fp-room {
          position: absolute;
          border: 2px solid #0284c7;
          border-radius: 6px;
          box-sizing: border-box;
          cursor: move;
          z-index: 2;
          padding: 6px;
        }
        .fp-room.locked {
          cursor: pointer;
        }
        .fp-room.selected {
          box-shadow: 0 0 0 2px var(--primary-color, #03a9f4);
          z-index: 3;
        }
        .fp-room-label {
          font-size: 11px;
          display: flex;
          flex-direction: column;
          gap: 2px;
          pointer-events: none;
        }
        .fp-zone-tag {
          font-size: 10px;
          opacity: 0.85;
        }
        .fp-resize-handle {
          position: absolute;
          right: 2px;
          bottom: 2px;
          width: 14px;
          height: 14px;
          border-radius: 3px;
          background: var(--primary-color, #0284c7);
          cursor: nwse-resize;
        }
        .fp-device {
          position: absolute;
          transform: translate(-50%, -50%);
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 7px;
          border-radius: 8px;
          border: 1px solid var(--primary-color, #0284c7);
          background: var(--card-background-color, #ffffff);
          color: var(--primary-text-color);
          font-size: 11px;
          cursor: grab;
          z-index: 4;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
          max-width: 150px;
        }
        .fp-device-dot {
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: var(--primary-color, #0284c7);
          flex-shrink: 0;
        }
        .fp-device-name {
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .fp-device-coords {
          font-family: monospace;
          font-size: 10px;
          color: var(--secondary-text-color, #64748b);
          flex-shrink: 0;
        }
        .fp-sidebar {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .fp-palette-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 7px 9px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
          background: var(--card-background-color, #ffffff);
          cursor: grab;
        }
      </style>

      <div class="toolbar">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          ${this._narrow ? `<ha-menu-button></ha-menu-button>` : ""}
          <span style="font-size:18px;font-weight:600;">HomeContext</span>
          <div class="nav-tabs">
            <button class="nav-tab ${this._activeTab === "studio" ? "active" : ""}" data-nav-tab="studio">Context Studio</button>
            <button class="nav-tab ${this._activeTab === "floorplan" ? "active" : ""}" data-nav-tab="floorplan">2D Plattegrond</button>
            <button class="nav-tab ${this._activeTab === "manage" ? "active" : ""}" data-nav-tab="manage">Beheer & AI-Feedbackloop</button>
          </div>
        </div>
        <span class="meta" style="color:inherit;opacity:0.9;">
          ${this._selectedIds.size} geselecteerd · ~${tokenEstimate.toLocaleString()} tokens
        </span>
      </div>

      <div class="flow">
        ${
          this._activeTab === "studio"
            ? this._renderStudioView()
            : this._activeTab === "floorplan"
              ? this._renderFloorplanView()
              : this._renderManageView()
        }
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const menuBtn = this.shadowRoot.querySelector("ha-menu-button");
    if (menuBtn) {
      menuBtn.hass = this._hass;
      menuBtn.narrow = this._narrow;
    }

    this.shadowRoot.querySelectorAll("[data-nav-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._activeTab = btn.getAttribute("data-nav-tab");
        this._render();
      });
    });

    if (this._activeTab === "studio") {
      this.shadowRoot.querySelectorAll("[data-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pid = btn.getAttribute("data-preset");
          const preset = PROMPT_PRESETS.find((p) => p.id === pid);
          if (preset) {
            this._selectedPreset = preset.id;
            this._customQuestion = preset.prompt;
            preset.sources.forEach((s) => this._activeSources.add(s));
            this._outputDirty = false;
            this._rebuildOutput();
            this._render();
          }
        });
      });

      this.shadowRoot.querySelectorAll("[data-source]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-source");
          if (this._activeSources.has(sid)) {
            this._activeSources.delete(sid);
          } else {
            this._activeSources.add(sid);
          }
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll("[data-area]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._areaFilter = btn.getAttribute("data-area");
          this._render();
        });
      });

      this.shadowRoot.querySelectorAll("[data-domain]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._domainFilter = btn.getAttribute("data-domain");
          this._render();
        });
      });

      const searchInput = this.shadowRoot.getElementById("searchInput");
      searchInput?.addEventListener("input", (e) => {
        this._search = e.target.value;
        this._render();
        const el = this.shadowRoot.getElementById("searchInput");
        if (el) {
          el.focus();
          el.setSelectionRange(this._search.length, this._search.length);
        }
      });

      this.shadowRoot.getElementById("noiseToggle")?.addEventListener("change", (e) => {
        this._includeNoise = e.target.checked;
        this._loadHaEntitiesAndDashboards();
      });

      this.shadowRoot.getElementById("privacyToggle")?.addEventListener("change", (e) => {
        this._maskSensitive = e.target.checked;
        this._yamlCache.clear();
        this._loadHaEntitiesAndDashboards();
      });

      this.shadowRoot.querySelectorAll(".select-src-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-src");
          this._selectAllItems(this._getItemsForSource(sid));
        });
      });

      this.shadowRoot.querySelectorAll(".deselect-src-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-src");
          this._deselectAllItems(this._getItemsForSource(sid));
        });
      });

      this.shadowRoot.querySelectorAll(".item-tile").forEach((tile) => {
        tile.addEventListener("click", () => {
          const key = tile.getAttribute("data-key");
          const sid = tile.getAttribute("data-src");
          const meta = this._getItemsForSource(sid).find((i) => i.key === key);
          this._toggleSelection(key, meta);
        });
      });

      this.shadowRoot.getElementById("questionInput")?.addEventListener("input", (e) => {
        this._customQuestion = e.target.value;
        this._outputDirty = false;
        this._rebuildOutput();
        const out = this.shadowRoot.getElementById("outputArea");
        if (out) out.value = this._outputText;
      });

      this.shadowRoot.getElementById("outputArea")?.addEventListener("input", (e) => {
        this._outputText = e.target.value;
        this._outputDirty = true;
      });

      this.shadowRoot.getElementById("copyBtn")?.addEventListener("click", () =>
        this._copyText(this._outputText, "_copied")
      );
      this.shadowRoot.getElementById("clearBtn")?.addEventListener("click", () => this._clearSelection());
    } else if (this._activeTab === "floorplan") {
      this._bindFloorplanEvents();
    } else {
      this.shadowRoot.getElementById("dismissStatusBtn")?.addEventListener("click", () => {
        this._statusMessage = "";
        this._render();
      });

      this.shadowRoot.querySelectorAll("[data-fb-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._feedbackCategory = btn.getAttribute("data-fb-cat");
          this._feedbackBatchIndex = 0;
          this._feedbackExportPrompt = "";
          this._render();
        });
      });

      this.shadowRoot.getElementById("fbOnlyMissing")?.addEventListener("change", (e) => {
        this._feedbackOnlyMissing = e.target.checked;
        this._render();
      });

      this.shadowRoot.getElementById("generateBatchBtn")?.addEventListener("click", () =>
        this._generateBatchExportPrompt()
      );
      this.shadowRoot.getElementById("copyFeedbackPromptBtn")?.addEventListener("click", () =>
        this._copyText(this._feedbackExportPrompt, "_feedbackExportCopied")
      );

      this.shadowRoot.getElementById("feedbackJsonInput")?.addEventListener("input", (e) => {
        this._feedbackJsonInput = e.target.value;
      });
      this.shadowRoot.getElementById("validateFeedbackBtn")?.addEventListener("click", () =>
        this._validateFeedbackJson()
      );
      this.shadowRoot.getElementById("commitFeedbackBtn")?.addEventListener("click", () =>
        this._commitParsedDescriptions()
      );

      this.shadowRoot.querySelectorAll("[data-card]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const card = btn.getAttribute("data-card");
          const nextCards = this._customCards.includes(card)
            ? this._customCards.filter((c) => c !== card)
            : [...this._customCards, card];
          this._saveSettings({ custom_cards: nextCards });
        });
      });

      this.shadowRoot.getElementById("customCardInput")?.addEventListener("input", (e) => {
        this._customCardInput = e.target.value;
      });
      this.shadowRoot.getElementById("addCustomCardBtn")?.addEventListener("click", () => {
        const trimmed = this._customCardInput.trim();
        if (!trimmed) return;
        this._customCardInput = "";
        this._saveSettings({ custom_cards: [...this._customCards, trimmed] });
      });

      this.shadowRoot.getElementById("settingHideNoise")?.addEventListener("change", (e) => {
        const hide = e.target.checked;
        this._saveSettings({ hide_diagnostic_entities: hide }).then(() =>
          this._loadHaEntitiesAndDashboards()
        );
      });
      this.shadowRoot.getElementById("settingMaskSensitive")?.addEventListener("change", (e) => {
        this._yamlCache.clear();
        this._saveSettings({ mask_sensitive_attributes: e.target.checked }).then(() =>
          this._loadHaEntitiesAndDashboards()
        );
      });
      this.shadowRoot.getElementById("settingIncludeEnriched")?.addEventListener("change", (e) => {
        this._saveSettings({ include_enriched_descriptions: e.target.checked });
      });

      this.shadowRoot.querySelectorAll(".edit-desc-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          this._editingDescriptionId = id;
          this._editingDescriptionText = this._descriptions[id] || "";
          this._render();
        });
      });

      this.shadowRoot.getElementById("editDescField")?.addEventListener("input", (e) => {
        this._editingDescriptionText = e.target.value;
      });

      this.shadowRoot.getElementById("saveEditDescBtn")?.addEventListener("click", async () => {
        if (!this._editingDescriptionId || !this._editingDescriptionText.trim()) return;
        await this._hass.callWS({
          type: "homecontext/save_descriptions",
          descriptions: { [this._editingDescriptionId]: this._editingDescriptionText.trim() },
          merge: true,
        });
        this._descriptions[this._editingDescriptionId] = this._editingDescriptionText.trim();
        this._editingDescriptionId = null;
        this._editingDescriptionText = "";
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });

      this.shadowRoot.querySelectorAll(".del-desc-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._deleteDescription(btn.getAttribute("data-id"));
        });
      });
    }
  }

  _bindFloorplanEvents() {
    this.shadowRoot.getElementById("dismissFpStatusBtn")?.addEventListener("click", () => {
      this._statusMessage = "";
      this._render();
    });

    this.shadowRoot.getElementById("saveFloorplansBtn")?.addEventListener("click", () => {
      this._saveFloorplans();
    });

    this.shadowRoot.querySelectorAll("[data-select-floor]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._activeFloorId = btn.getAttribute("data-select-floor");
        const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
        this._selectedRoomId = floor?.rooms?.[0]?.id || null;
        this._armedEntityId = null;
        this._render();
      });
    });

    this.shadowRoot.getElementById("newFloorNameInput")?.addEventListener("input", (e) => {
      this._newFloorName = e.target.value;
    });

    this.shadowRoot.getElementById("addFloorBtn")?.addEventListener("click", () => {
      this._addFloor(this._newFloorName);
    });

    const activeFloor = this._floorplans.find((f) => f.id === this._activeFloorId);
    if (!activeFloor) return;
    const dims = this._getFloorDims(activeFloor);

    this.shadowRoot.querySelectorAll("[data-editor-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._editorMode = btn.getAttribute("data-editor-mode") || "rooms";
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll("[data-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFloor.unit = btn.getAttribute("data-unit") === "cm" ? "cm" : "m";
        this._floorplansDirty = true;
        this._render();
      });
    });

    this.shadowRoot.getElementById("floorWidthInput")?.addEventListener("change", (e) => {
      const raw = Number(e.target.value);
      activeFloor.width_m = this._clampFloorDim(dims.unit === "cm" ? raw / 100 : raw);
      this._floorplansDirty = true;
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("floorDepthInput")?.addEventListener("change", (e) => {
      const raw = Number(e.target.value);
      activeFloor.depth_m = this._clampFloorDim(dims.unit === "cm" ? raw / 100 : raw);
      this._floorplansDirty = true;
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("toggleSnapBtn")?.addEventListener("click", () => {
      activeFloor.snap_enabled = activeFloor.snap_enabled === false;
      this._floorplansDirty = true;
      this._render();
    });

    this.shadowRoot.getElementById("snapStepSelect")?.addEventListener("change", (e) => {
      activeFloor.snap_step_cm = Number(e.target.value) || 25;
      this._floorplansDirty = true;
      this._render();
    });

    this.shadowRoot.getElementById("toggleAllLockBtn")?.addEventListener("click", () => {
      const allLocked = (activeFloor.rooms || []).every((r) => Boolean(r.locked));
      activeFloor.rooms.forEach((r) => {
        r.locked = !allLocked;
      });
      this._floorplansDirty = true;
      this._render();
    });

    this.shadowRoot.getElementById("frontEdgeSelect")?.addEventListener("change", (e) => {
      activeFloor.front_edge = e.target.value;
      this._floorplansDirty = true;
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("addRoomBtn")?.addEventListener("click", () => {
      this._addRoomToActiveFloor();
    });

    this.shadowRoot.getElementById("deleteFloorBtn")?.addEventListener("click", () => {
      this._floorplans = this._floorplans.filter((f) => f.id !== activeFloor.id);
      this._activeFloorId = this._floorplans[0]?.id || null;
      this._selectedRoomId = this._floorplans[0]?.rooms?.[0]?.id || null;
      this._floorplansDirty = true;
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("cancelArmedBtn")?.addEventListener("click", () => {
      this._armedEntityId = null;
      this._render();
    });

    const canvas = this.shadowRoot.getElementById("floorplanCanvas");
    const guidesLayer = this.shadowRoot.getElementById("fpGuidesLayer");
    if (canvas) {
      canvas.addEventListener("dragover", (e) => {
        e.preventDefault();
      });
      canvas.addEventListener("drop", (e) => {
        e.preventDefault();
        if (this._editorMode === "locked") return;
        const entityId = e.dataTransfer?.getData("text/plain");
        if (!entityId) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        this._placeDeviceOnActiveFloor(entityId, x, y);
      });
      canvas.addEventListener("click", (e) => {
        if (!this._armedEntityId) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        this._placeDeviceOnActiveFloor(this._armedEntityId, x, y);
      });
    }

    this.shadowRoot.querySelectorAll(".fp-room").forEach((roomEl) => {
      roomEl.addEventListener("pointerdown", (e) => {
        if (this._armedEntityId) return;
        const roomId = roomEl.getAttribute("data-room-id");
        const isResize = e.target?.classList?.contains("fp-resize-handle");
        this._selectedRoomId = roomId;
        const room = activeFloor.rooms.find((r) => r.id === roomId);
        if (!room || !canvas) return;
        e.stopPropagation();

        if (this._editorMode !== "rooms" || room.locked) {
          this._render();
          return;
        }

        const rect = canvas.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const init = { x: room.x, y: room.y, width: room.width, height: room.height };
        const otherRooms = activeFloor.rooms.filter((r) => r.id !== room.id);

        const onMove = (ev) => {
          const dxPct = ((ev.clientX - startX) / rect.width) * 100;
          const dyPct = ((ev.clientY - startY) / rect.height) * 100;
          const candidate = isResize
            ? {
                x: init.x,
                y: init.y,
                width: this._clampCoord(init.width + dxPct, 6, 100 - init.x),
                height: this._clampCoord(init.height + dyPct, 6, 100 - init.y),
              }
            : {
                x: this._clampCoord(init.x + dxPct, 0, 100 - init.width),
                y: this._clampCoord(init.y + dyPct, 0, 100 - init.height),
                width: init.width,
                height: init.height,
              };
          const snapped = this._snapRoomBounds(candidate, otherRooms, dims, isResize ? "resize" : "move");
          room.x = snapped.bounds.x;
          room.y = snapped.bounds.y;
          room.width = snapped.bounds.width;
          room.height = snapped.bounds.height;
          roomEl.style.left = `${room.x}%`;
          roomEl.style.top = `${room.y}%`;
          roomEl.style.width = `${room.width}%`;
          roomEl.style.height = `${room.height}%`;
          if (guidesLayer) {
            guidesLayer.innerHTML = snapped.guides
              .map((g) =>
                g.axis === "x"
                  ? `<div style="position:absolute;top:0;bottom:0;left:${g.pos}%;border-left:1px dashed #f59e0b;"></div>`
                  : `<div style="position:absolute;left:0;right:0;top:${g.pos}%;border-top:1px dashed #f59e0b;"></div>`
              )
              .join("");
          }
          this._floorplansDirty = true;
        };

        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          this._render();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    });

    this.shadowRoot.querySelectorAll(".fp-device").forEach((devEl) => {
      devEl.addEventListener("pointerdown", (e) => {
        if (this._editorMode === "locked") return;
        const entityId = devEl.getAttribute("data-dev-id");
        const dev = (activeFloor.devices || []).find((d) => d.entity_id === entityId);
        if (!dev || !canvas) return;
        e.stopPropagation();

        const rect = canvas.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const initX = dev.x;
        const initY = dev.y;

        const onMove = (ev) => {
          const dxPct = ((ev.clientX - startX) / rect.width) * 100;
          const dyPct = ((ev.clientY - startY) / rect.height) * 100;
          dev.x = this._clampCoord(initX + dxPct, 0, 100);
          dev.y = this._clampCoord(initY + dyPct, 0, 100);
          devEl.style.left = `${dev.x}%`;
          devEl.style.top = `${dev.y}%`;
          this._floorplansDirty = true;
        };

        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          const room = activeFloor.rooms.find(
            (r) => dev.x >= r.x && dev.x <= r.x + r.width && dev.y >= r.y && dev.y <= r.y + r.height
          );
          dev.room_id = room ? room.id : null;
          this._outputDirty = false;
          this._rebuildOutput();
          this._render();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    });

    const selectedRoom = activeFloor.rooms.find((r) => r.id === this._selectedRoomId);
    if (selectedRoom) {
      this.shadowRoot.getElementById("toggleRoomLockBtn")?.addEventListener("click", () => {
        selectedRoom.locked = !selectedRoom.locked;
        this._floorplansDirty = true;
        this._render();
      });

      this.shadowRoot.getElementById("deleteRoomBtn")?.addEventListener("click", () => {
        activeFloor.rooms = activeFloor.rooms.filter((r) => r.id !== selectedRoom.id);
        this._selectedRoomId = activeFloor.rooms[0]?.id || null;
        this._floorplansDirty = true;
        this._render();
      });

      this.shadowRoot.getElementById("roomAreaSelect")?.addEventListener("change", (e) => {
        const areaId = e.target.value || null;
        const found = this._areas.find((a) => a.id === areaId);
        selectedRoom.area_id = areaId;
        selectedRoom.area_name = found ? found.name : null;
        this._floorplansDirty = true;
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });

      this.shadowRoot.getElementById("roomZoneInput")?.addEventListener("input", (e) => {
        selectedRoom.zone_name = e.target.value;
        this._floorplansDirty = true;
        this._outputDirty = false;
        this._rebuildOutput();
      });

      this.shadowRoot.getElementById("roomXInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        selectedRoom.x = this._clampCoord(
          this._physToPct(e.target.value, dims.width_m, dims.unit),
          0,
          100 - selectedRoom.width
        );
        this._floorplansDirty = true;
        this._render();
      });
      this.shadowRoot.getElementById("roomYInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        selectedRoom.y = this._clampCoord(
          this._physToPct(e.target.value, dims.depth_m, dims.unit),
          0,
          100 - selectedRoom.height
        );
        this._floorplansDirty = true;
        this._render();
      });
      this.shadowRoot.getElementById("roomWInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        selectedRoom.width = this._clampCoord(
          this._physToPct(e.target.value, dims.width_m, dims.unit),
          6,
          100 - selectedRoom.x
        );
        this._floorplansDirty = true;
        this._render();
      });
      this.shadowRoot.getElementById("roomHInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        selectedRoom.height = this._clampCoord(
          this._physToPct(e.target.value, dims.depth_m, dims.unit),
          6,
          100 - selectedRoom.y
        );
        this._floorplansDirty = true;
        this._render();
      });
    }

    const paletteSearch = this.shadowRoot.getElementById("paletteSearchInput");
    paletteSearch?.addEventListener("input", (e) => {
      this._devicePaletteSearch = e.target.value;
      this._render();
      const el = this.shadowRoot.getElementById("paletteSearchInput");
      if (el) {
        el.focus();
        el.setSelectionRange(this._devicePaletteSearch.length, this._devicePaletteSearch.length);
      }
    });

    this.shadowRoot.querySelectorAll("[data-drag-entity]").forEach((el) => {
      el.addEventListener("dragstart", (e) => {
        if (this._editorMode === "locked") return;
        const entityId = el.getAttribute("data-drag-entity");
        if (entityId && e.dataTransfer) {
          e.dataTransfer.setData("text/plain", entityId);
        }
      });
    });

    this.shadowRoot.querySelectorAll(".arm-fp-dev-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (this._editorMode === "locked") this._editorMode = "devices";
        this._armedEntityId = btn.getAttribute("data-entity");
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll(".remove-fp-dev-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const eid = btn.getAttribute("data-entity");
        activeFloor.devices = (activeFloor.devices || []).filter((d) => d.entity_id !== eid);
        this._floorplansDirty = true;
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
    });
  }
}

customElements.define("homecontext-panel", HomeContextPanel);
