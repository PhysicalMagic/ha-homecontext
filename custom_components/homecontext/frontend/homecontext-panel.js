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
    id: "scene_builder",
    label: "Scène maken of aanpassen",
    summary: "Stel een nieuwe of bestaande scène samen met naam en sfeer.",
    tip: "Tip: Vul hieronder een naam en sfeer in, en kies de lampen of bestaande scène.",
    prompt: "",
    sources: ["entities", "scenes"],
  },
  {
    id: "dashboard_card_edit",
    label: "Dashboard-kaart aanpassen",
    summary: "Stuur alleen één kaart of sectie uit een dashboard mee.",
    tip: "Tip: Kies hieronder een dashboard view en eventueel één losse kaart/sectie om tokens te besparen.",
    prompt: "",
    sources: ["dashboards", "entities"],
  },
  {
    id: "debug_issue",
    label: "Automation debuggen",
    summary: "Vind waarom een automation of script niet doet wat je verwacht.",
    tip: "Tip: Selecteer de automation/script en de betrokken sensoren. Optioneel voeg je de laatste trace toe.",
    prompt:
      "Analyseer waarom de geselecteerde automation of script niet naar verwachting werkt op basis van de huidige states, YAML en eventuele laatste trace/foutmelding, en geef een concrete oplossing.",
    sources: ["automations", "scripts", "entities"],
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
const SCENE_MOOD_OPTIONS = [
  { id: "warm", label: "Warm & gezellig", hint: "2200–2700K, gedimd (40–65%)" },
  { id: "film", label: "Filmavond", hint: "zeer zacht omgevingslicht (10–25%)" },
  { id: "bright", label: "Helder / werk", hint: "3500–4500K, hoge helderheid (85–100%)" },
  { id: "night", label: "Nachtlicht", hint: "minimaal warm licht (5–10%)" },
  { id: "energize", label: "Energiek", hint: "fris wit daglicht (4500–5500K)" },
];
const HC_ENTITY_REF_RE = /\b(?:light|switch|sensor|binary_sensor|climate|fan|media_player|cover|lock|input_boolean|input_number|input_select|input_text|script|scene|automation|person|device_tracker|vacuum|camera|humidifier|number|select|button)\.[a-z0-9_]+\b/g;
const HC_IGNORED_SERVICE_NAMES = new Set([
  "turn_on",
  "turn_off",
  "toggle",
  "reload",
  "trigger",
  "create",
  "apply",
  "delete",
  "set_value",
  "select_option",
  "press",
  "open_cover",
  "close_cover",
  "stop_cover",
  "set_cover_position",
  "lock",
  "unlock",
  "set_temperature",
  "set_hvac_mode",
  "set_preset_mode",
  "set_fan_mode",
  "set_percentage",
  "set_humidity",
  "set_mode",
  "play_media",
  "media_play",
  "media_pause",
  "media_stop",
  "volume_set",
  "volume_mute",
  "start",
  "pause",
  "stop",
  "return_to_base",
]);

class HomeContextPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._narrow = false;
    this._activeTab = "start"; // "start" | "studio" | "floorplan" | "manage"
    this._wizardStep = 1; // 1 | 2 | 3 | 4
    this._wizardDir = "fwd"; // "fwd" | "back"
    this._manageStep = 1; // 1 | 2 | 3 | 4
    this._manageDir = "fwd"; // "fwd" | "back"
    this._savedDescSearch = "";
    this._relatedOpen = false;
    this._lastTabRect = null;

    // Guided AI Wizard state ("Start" tab)
    this._gwStep = 1; // 1..4 (context/floorplan) or 1..5 (two-round tasks)
    this._gwDir = "fwd"; // "fwd" | "back"
    this._gwGoal = "descriptions"; // "descriptions" | "floorplan" | "scene" | "debug" | "dashboard" | "custom"
    this._gwContextCat = "all_missing"; // "all_missing" | "devices" | "sensors" | "automations" | "scripts" | "scenes"
    this._gwUserNotes = {}; // { [entity_id]: { area?: string, role?: string } }
    this._gwShowQuestionnaire = true;
    this._gwWish = "";
    this._gwDetailWish = "";
    this._gwSelectionPasteText = "";
    this._gwShowSelectionManual = false;
    this._gwSelectionError = "";
    this._gwAiSummary = "";
    this._gwAiMissing = [];
    this._gwAiUnknown = [];
    this._gwConfirmedIds = [];
    this._gwSelectionSnapshot = null;
    this._gwExtraSearch = "";
    this._gwShowPrompt = false;
    this._gwCopying = false;
    this._gwCopyStatus = null; // { ok, message, targetLabel?, targetUrl? }
    this._gwPasteText = "";
    this._gwShowManual = false;
    this._gwPasteError = "";
    this._gwVerifiedMsg = "";
    this._gwCodeCopied = false;
    this._gwDescSnapshot = null;
    this._gwFloorSnapshot = null;
    this._gwPreparedPrompt = "";
    this._gwPreparing = false;

    // Studio state
    this._activeSources = new Set(["entities"]);
    this._domainFilter = "all";
    this._search = "";
    this._areaFilter = "all";
    this._includeNoise = false;
    this._maskSensitive = true;
    this._includeEnriched = true;
    this._showEntityIds = false;
    this._entities = [];
    this._areas = [];
    this._dashboards = [];
    this._selectedIds = new Set();
    this._yamlCache = new Map();
    this._relationsMap = {};
    this._traceCache = new Map();
    this._selectedPreset = "none";
    this._taskTemplate = {
      sceneName: "",
      sceneMood: "warm",
      sceneExtra: "",
      debugProblem: "",
      includeTrace: true,
      dashboardViewKey: "",
      dashboardSectionId: "all",
      dashboardChange: "",
    };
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
    this._selectedDeviceId = null;
    this._editorMode = "rooms"; // "rooms" | "draw" | "openings" | "devices" | "select" | "locked"
    this._fpOpeningKind = "door"; // "door" | "window"
    this._fpEditVerticesRoomId = null;
    this._fpSelectedVertexIdx = null;
    this._fpRoomPresetModalOpen = false;
    this._fpShowOverlayPanel = false;
    this._fpPanMode = false;
    this._fpAmbientLighting = true;
    this._fpShowFurniturePanel = false;
    this._fpShowFurnitureLayer = true;
    this._fpSelectedFurnitureId = null;
    this._fpMobileSheetOpen = false;
    this._fpHistoryPast = [];
    this._fpHistoryFuture = [];
    this._fpLabelMode = "pins"; // "pins" | "names" | "full"
    this._fpDomainFilter = "all"; // "all" | "light" | "sensor" | "switch" | "climate"
    this._fpZoomPct = 100;
    this._fpFitStagePx = 0;
    this._fpFullscreen = false;
    this._fpFsDrawerOpen = false;
    this._fpFsLeftOpen = false;
    this._fpFsLeftTab = "structure"; // "structure" | "insert"
    this._fpViewMenuOpen = false;
    this._fpAddFloorOpen = false;
    this._fpSidebarTab = "inspect"; // "inspect" | "devices"
    this._fpRoomMoreOpen = false;
    this._fpShowAllDomains = false;
    this._fpCanvasPx = { w: 900, h: 560 };
    this._activeGuides = [];
    this._armedEntityId = null;
    this._newFloorName = "";
    this._devicePaletteSearch = "";
    this._savingFloorplans = false;
    this._floorplansDirty = false;
    this._fpRevision = 0;
    this._fpSaveState = "saved";
    this._fpAutoSaveTimer = null;
    this._isFpDragging = false;
    this._fpAiModalOpen = false;
    this._fpAiDescription = "";
    this._fpAiJsonInput = "";
    this._fpAiApplyMode = "replace";
    this._fpAiCopied = false;
    this._fpQuickPromptCopied = false;
    this._fpShowPromptPreview = false;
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
    this._onWindowResize = () => {
      this._syncTabPill();
      this._syncFpFitStage();
    };
    window.addEventListener("resize", this._onWindowResize);
    this._onBeforeUnload = (e) => {
      if (this._floorplansDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", this._onBeforeUnload);
    this._onWindowKeydown = (e) => {
      if (this._activeTab !== "floorplan") return;
      if (e.key === "Escape") {
        if (this._fpRoomPresetModalOpen) {
          this._fpRoomPresetModalOpen = false;
          this._render();
          return;
        }
        if (this._fpAiModalOpen) {
          this._fpAiModalOpen = false;
          this._render();
          return;
        }
        if (this._fpViewMenuOpen || this._fpAddFloorOpen) {
          this._fpViewMenuOpen = false;
          this._fpAddFloorOpen = false;
          this._render();
          return;
        }
        if (this._fpEditVerticesRoomId) {
          this._fpEditVerticesRoomId = null;
          this._fpSelectedVertexIdx = null;
          this._render();
          return;
        }
        if (this._fpFullscreen) {
          const isNarrow = typeof window === "undefined" || window.innerWidth < 1024;
          if (isNarrow && this._fpFsDrawerOpen) {
            this._fpFsDrawerOpen = false;
            this._render();
            return;
          }
          if (isNarrow && this._fpFsLeftOpen) {
            this._fpFsLeftOpen = false;
            this._render();
            return;
          }
          this._exitFpFullscreen();
          return;
        }
      }
      const composed = typeof e.composedPath === "function" ? e.composedPath()[0] : e.target;
      const tag = composed?.tagName?.toLowerCase?.();
      if (tag === "input" || tag === "textarea" || tag === "select" || composed?.isContentEditable) {
        return;
      }
      if (
        this._fpEditVerticesRoomId &&
        this._fpSelectedVertexIdx !== null &&
        ["Delete", "Backspace", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
      ) {
        const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
        const room = floor?.rooms?.find((r) => r.id === this._fpEditVerticesRoomId);
        if (room && !room.locked) {
          const pts = this._getRoomPolyPoints(room);
          const idx = this._fpSelectedVertexIdx;
          if (idx >= 0 && idx < pts.length) {
            e.preventDefault();
            if (e.key === "Delete" || e.key === "Backspace") {
              if (pts.length > 3) {
                this._pushFpHistory();
                pts.splice(idx, 1);
                room.points = pts;
                const bb = this._bboxFromPoints(pts);
                room.x = bb.x;
                room.y = bb.y;
                room.width = bb.width;
                room.height = bb.height;
                this._fpSelectedVertexIdx = Math.min(idx, pts.length - 1);
                this._markFpDirty();
                this._outputDirty = false;
                this._rebuildOutput();
                this._render();
              }
              return;
            }
            const dims = this._getFloorDims(floor);
            const stepPctX = ((e.shiftKey ? 0.5 : 0.1) / Math.max(1, dims.width_m)) * 100;
            const stepPctY = ((e.shiftKey ? 0.5 : 0.1) / Math.max(1, dims.depth_m)) * 100;
            const dx = e.key === "ArrowLeft" ? -stepPctX : e.key === "ArrowRight" ? stepPctX : 0;
            const dy = e.key === "ArrowUp" ? -stepPctY : e.key === "ArrowDown" ? stepPctY : 0;
            pts[idx] = {
              x: this._roundTwo(this._clampCoord(pts[idx].x + dx, 0, 100)),
              y: this._roundTwo(this._clampCoord(pts[idx].y + dy, 0, 100)),
            };
            room.points = pts;
            const bb = this._bboxFromPoints(pts);
            room.x = bb.x;
            room.y = bb.y;
            room.width = bb.width;
            room.height = bb.height;
            this._markFpDirty();
            this._outputDirty = false;
            this._rebuildOutput();
            this._render();
            return;
          }
        }
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        this._undoFp();
      } else if ((mod && e.key.toLowerCase() === "y") || (mod && e.key.toLowerCase() === "z" && e.shiftKey)) {
        e.preventDefault();
        this._redoFp();
      }
    };
    window.addEventListener("keydown", this._onWindowKeydown);
    this._render();
  }

  disconnectedCallback() {
    if (this._fpAutoSaveTimer) {
      clearTimeout(this._fpAutoSaveTimer);
      this._fpAutoSaveTimer = null;
    }
    if (this._onBeforeUnload) {
      window.removeEventListener("beforeunload", this._onBeforeUnload);
      this._onBeforeUnload = null;
    }
    if (this._onWindowResize) {
      window.removeEventListener("resize", this._onWindowResize);
      this._onWindowResize = null;
    }
    if (this._onWindowKeydown) {
      window.removeEventListener("keydown", this._onWindowKeydown);
      this._onWindowKeydown = null;
    }
  }

  _runTransition(fn) {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReduced && typeof document.startViewTransition === "function") {
      document.startViewTransition(() => fn());
    } else {
      fn();
    }
  }

  _captureTabRect() {
    const activeBtn = this.shadowRoot?.querySelector(".nav-tab.active");
    if (activeBtn) {
      this._lastTabRect = {
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
      };
    }
  }

  _syncTabPill() {
    const pill = this.shadowRoot?.querySelector(".nav-tab-pill");
    const activeBtn = this.shadowRoot?.querySelector(".nav-tab.active");
    if (!pill || !activeBtn) return;
    const targetLeft = activeBtn.offsetLeft;
    const targetWidth = activeBtn.offsetWidth;
    const prev = this._lastTabRect;
    if (prev && (prev.left !== targetLeft || prev.width !== targetWidth)) {
      pill.style.transition = "none";
      pill.style.transform = `translateX(${prev.left}px)`;
      pill.style.width = `${prev.width}px`;
      pill.style.opacity = "1";
      // Force reflow so browser registers starting position before transitioning
      void pill.offsetWidth;
      pill.style.transition = "";
      pill.style.transform = `translateX(${targetLeft}px)`;
      pill.style.width = `${targetWidth}px`;
    } else {
      pill.style.transition = "none";
      pill.style.transform = `translateX(${targetLeft}px)`;
      pill.style.width = `${targetWidth}px`;
      pill.style.opacity = "1";
      void pill.offsetWidth;
      pill.style.transition = "";
    }
    this._lastTabRect = { left: targetLeft, width: targetWidth };
  }

  _syncFpFitStage() {
    if (this._activeTab !== "floorplan") return;
    const vp = this.shadowRoot?.querySelector(".fp-scroll-viewport");
    const stage = this.shadowRoot?.querySelector(".fp-zoom-stage");
    const activeFloor =
      this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0] || null;
    if (!vp || !stage || !activeFloor) return;
    const dims = this._getFloorDims(activeFloor);
    const cs = window.getComputedStyle(vp);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const chromeX = activeFloor.front_edge === "left" || activeFloor.front_edge === "right" ? 92 : 68;
    const chromeY = activeFloor.front_edge === "top" || activeFloor.front_edge === "bottom" ? 56 : 34;
    const availW = Math.max(220, vp.clientWidth - padX - chromeX);
    const availH = Math.max(180, vp.clientHeight - padY - chromeY);
    const aspect = Math.max(0.25, dims.width_m / Math.max(0.25, dims.depth_m));
    const fitCanvasW = Math.min(availW, availH * aspect);
    this._fpFitStagePx = Math.round(Math.max(260, fitCanvasW + chromeX));
    stage.style.width = `${Math.round((this._fpFitStagePx * this._fpZoomPct) / 100)}px`;
    stage.style.minWidth = "0";
    stage.style.maxWidth = "none";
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
      const [entityRes, dashRes, relRes] = await Promise.all([
        this._hass.callWS({
          type: "homecontext/get_entities_context",
          include_noise: this._includeNoise,
          mask_sensitive: this._maskSensitive,
        }),
        this._hass.callWS({
          type: "homecontext/get_dashboards",
        }),
        this._hass
          .callWS({ type: "homecontext/get_relations" })
          .catch(() => ({ items: {} })),
      ]);
      this._entities = entityRes.entities || [];
      this._areas = entityRes.areas || [];
      this._dashboards = dashRes.dashboards || [];
      this._relationsMap = relRes?.items || {};
      if (!this._taskTemplate.dashboardViewKey && this._dashboards.length > 0 && this._dashboards[0].views?.length > 0) {
        const d0 = this._dashboards[0];
        this._taskTemplate.dashboardViewKey = `dashboard:${d0.url_path}:${d0.views[0].path}`;
      }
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

  async _fetchTraceForEntity(entityId) {
    if (!this._hass || !entityId.startsWith("automation.") || this._traceCache.has(entityId)) return;
    try {
      const res = await this._hass.callWS({
        type: "homecontext/get_automation_trace",
        entity_id: entityId,
      });
      this._traceCache.set(entityId, res);
    } catch (err) {
      console.debug("Trace fetch skipped:", err);
    }
  }

  _extractDashboardSections(viewYaml) {
    if (!viewYaml || !viewYaml.trim()) return [];
    const lines = viewYaml.replace(/\r\n/g, "\n").split("\n");
    const slices = [];
    for (const keyName of ["sections", "cards"]) {
      const startIdx = lines.findIndex((line) => new RegExp(`^\\s*${keyName}:\\s*$`).test(line));
      if (startIdx === -1) continue;
      const baseIndent = (lines[startIdx].match(/^\s*/) || [""])[0].length;
      let itemStart = -1;
      let itemIndent = -1;
      const flush = (endIdx) => {
        if (itemStart === -1) return;
        const chunk = lines.slice(itemStart, endIdx).join("\n").trimEnd();
        if (!chunk.trim()) return;
        const hMatch = chunk.match(/(?:heading|title|name)\s*:\s*["']?([^"'\n]+)["']?/i);
        const tMatch = chunk.match(/^\s*-\s*type\s*:\s*([^\s#]+)/m);
        const idx = slices.length + 1;
        const kind = keyName === "sections" ? "section" : "card";
        const label = hMatch
          ? `${kind === "section" ? "Sectie" : "Kaart"} ${idx}: ${hMatch[1].trim()}`
          : tMatch
            ? `${kind === "section" ? "Sectie" : "Kaart"} ${idx}: ${tMatch[1].trim()}`
            : `${kind === "section" ? "Sectie" : "Kaart"} ${idx}`;
        slices.push({ id: `${kind}_${idx}`, label, yaml: chunk });
      };
      for (let i = startIdx + 1; i < lines.length; i += 1) {
        const line = lines[i];
        if (!line.trim()) continue;
        const indent = (line.match(/^\s*/) || [""])[0].length;
        if (indent <= baseIndent && !/^\s*-/.test(line)) {
          flush(i);
          itemStart = -1;
          break;
        }
        if (/^\s*-\s+/.test(line)) {
          if (itemIndent === -1 || indent === itemIndent) {
            flush(i);
            itemStart = i;
            itemIndent = indent;
          }
        }
      }
      if (itemStart !== -1) flush(lines.length);
      if (slices.length > 0) break;
    }
    return slices;
  }

  _buildTemplateQuestion(presetId) {
    const t = this._taskTemplate;
    if (presetId === "scene_builder") {
      const mood = SCENE_MOOD_OPTIONS.find((m) => m.id === t.sceneMood) || SCENE_MOOD_OPTIONS[0];
      const namePart = t.sceneName.trim() ? ` "${t.sceneName.trim()}"` : "";
      const extraPart = t.sceneExtra.trim() ? ` Extra wens: ${t.sceneExtra.trim()}.` : "";
      const lightCount = Array.from(this._selectedIds).filter((k) => k.startsWith("light.")).length;
      const targetPart =
        lightCount > 0
          ? ` Gebruik precies de ${lightCount} geselecteerde lampen.`
          : " Gebruik de hieronder geselecteerde lampen.";
      return `Maak of pas de Home Assistant scene${namePart} aan voor de sfeer "${mood.label}" (${mood.hint}).${targetPart}${extraPart} Zet de volledige YAML met veilige helderheid en kleurtemperatuur in één apart \`\`\`yaml codeblok zodat die in één klik te kopiëren is.`;
    }
    if (presetId === "debug_issue") {
      const problemPart = t.debugProblem.trim() ? ` Probleem: ${t.debugProblem.trim()}.` : "";
      const tracePart = t.includeTrace
        ? " Let extra op de meegestuurde laatste trace, trigger en eventuele foutmelding."
        : "";
      return `Analyseer waarom de geselecteerde automation of script niet naar verwachting werkt op basis van de YAML en huidige states.${problemPart}${tracePart} Leg kort uit wat er misgaat en zet de verbeterde YAML in één apart \`\`\`yaml codeblok zodat die in één klik te kopiëren is.`;
    }
    if (presetId === "dashboard_card_edit") {
      const activeSlice = this._getActiveDashboardSlice();
      const scopePart = activeSlice
        ? `het onderdeel "${activeSlice.label}"`
        : "de geselecteerde dashboard view";
      const changePart = t.dashboardChange.trim()
        ? ` Gewenste aanpassing: ${t.dashboardChange.trim()}.`
        : " Verbeter de indeling en leesbaarheid met mijn custom cards.";
      return `Pas ${scopePart} aan in Lovelace YAML.${changePart} Behoud werkende entiteiten en zet de aangepaste YAML voor dit onderdeel in één apart \`\`\`yaml codeblok zodat die in één klik te kopiëren is.`;
    }
    return "";
  }

  _getDashboardViewOptions() {
    const out = [];
    for (const dash of this._dashboards) {
      for (const view of dash.views || []) {
        out.push({
          key: `dashboard:${dash.url_path}:${view.path}`,
          label: `${dash.title} / ${view.title}`,
          dashboardPath: dash.url_path,
          itemId: view.path,
          itemType: "dashboard_view",
        });
      }
    }
    return out;
  }

  _getActiveDashboardSlice() {
    if (this._selectedPreset !== "dashboard_card_edit" || this._taskTemplate.dashboardSectionId === "all") {
      return null;
    }
    const cached = this._yamlCache.get(this._taskTemplate.dashboardViewKey);
    if (!cached?.yaml) return null;
    const sections = this._extractDashboardSections(cached.yaml);
    return sections.find((s) => s.id === this._taskTemplate.dashboardSectionId) || null;
  }

  _findRelatedItems() {
    if (this._selectedIds.size === 0) return [];
    const entityMap = new Map(this._entities.map((e) => [e.entity_id, e]));
    const suggestions = new Map();
    const addSug = (key, name, source, reason) => {
      if (this._selectedIds.has(key) || suggestions.has(key)) return;
      suggestions.set(key, { key, name, source, reason });
    };
    const domainToSrc = (d) =>
      d === "automation" ? "automations" : d === "script" ? "scripts" : d === "scene" ? "scenes" : "entities";

    // Merge backend relationsMap with any freshly cached YAML
    const combined = new Map();
    for (const [k, info] of Object.entries(this._relationsMap || {})) {
      combined.set(k, { key: k, name: info.name || k, source: info.source || "entities", refs: info.refs || [] });
    }
    for (const [k, cached] of this._yamlCache.entries()) {
      if (!cached?.yaml || combined.has(k)) continue;
      const refs = Array.from(
        new Set(
          (cached.yaml.match(HC_ENTITY_REF_RE) || []).filter(
            (ref) => !HC_IGNORED_SERVICE_NAMES.has(ref.split(".")[1] || "")
          )
        )
      );
      if (k.startsWith("dashboard:")) {
        combined.set(k, { key: k, name: k.replace("dashboard:", ""), source: "dashboards", refs });
      } else {
        const ent = entityMap.get(k);
        if (ent) {
          combined.set(k, { key: k, name: ent.name, source: domainToSrc(ent.domain), refs });
        }
      }
    }

    // Forward links
    for (const item of combined.values()) {
      if (!this._selectedIds.has(item.key)) continue;
      for (const refId of item.refs) {
        const target = entityMap.get(refId);
        if (!target) continue;
        addSug(target.entity_id, target.name, domainToSrc(target.domain), `Gebruikt in ${item.name}`);
      }
    }
    // Reverse links
    for (const item of combined.values()) {
      if (this._selectedIds.has(item.key)) continue;
      const match = item.refs.find((r) => this._selectedIds.has(r));
      if (!match) continue;
      const mName = entityMap.get(match)?.name || match;
      addSug(
        item.key,
        item.name,
        item.source,
        item.source === "dashboards" ? `Toont ${mName}` : `Gebruikt ${mName}`
      );
    }
    return Array.from(suggestions.values());
  }

  _buildItemMetaFromKey(key) {
    if (key.startsWith("dashboard:")) {
      const parts = key.split(":");
      return { key, itemType: "dashboard_view", itemId: parts[2] || "", dashboardPath: parts[1] || "lovelace" };
    }
    const ent = this._entities.find((e) => e.entity_id === key);
    if (ent && ["automation", "script", "scene"].includes(ent.domain)) {
      return { key, itemType: ent.domain, itemId: ent.entity_id, dashboardPath: "lovelace" };
    }
    return { key, itemType: null, itemId: key };
  }

  async _addRelatedKeys(items) {
    if (!items || items.length === 0) return;
    for (const item of items) {
      this._selectedIds.add(item.key);
      if (item.source) this._activeSources.add(item.source);
    }
    await Promise.all(
      items.map((item) => {
        const meta = this._buildItemMetaFromKey(item.key);
        const jobs = [this._fetchYamlForMeta(item.key, meta)];
        if (this._selectedPreset === "debug_issue" && item.key.startsWith("automation.")) {
          jobs.push(this._fetchTraceForEntity(item.key));
        }
        return Promise.all(jobs);
      })
    );
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  async _toggleSelection(key, itemMeta) {
    if (this._selectedIds.has(key)) {
      this._selectedIds.delete(key);
    } else {
      this._selectedIds.add(key);
      await this._fetchYamlForMeta(key, itemMeta);
      if (this._selectedPreset === "debug_issue" && key.startsWith("automation.")) {
        await this._fetchTraceForEntity(key);
      }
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

  _cloneFloorplans() {
    return JSON.parse(JSON.stringify(this._floorplans || []));
  }

  _pushFpHistory(snapshot) {
    const snap = snapshot || this._cloneFloorplans();
    this._fpHistoryPast = [...(this._fpHistoryPast || []).slice(-29), snap];
    this._fpHistoryFuture = [];
  }

  _undoFp() {
    if (!this._fpHistoryPast || this._fpHistoryPast.length === 0) return;
    const prev = this._fpHistoryPast[this._fpHistoryPast.length - 1];
    this._fpHistoryPast = this._fpHistoryPast.slice(0, -1);
    this._fpHistoryFuture = [this._cloneFloorplans(), ...(this._fpHistoryFuture || []).slice(0, 29)];
    this._floorplans = prev;
    this._markFpDirty();
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  _redoFp() {
    if (!this._fpHistoryFuture || this._fpHistoryFuture.length === 0) return;
    const next = this._fpHistoryFuture[0];
    this._fpHistoryFuture = this._fpHistoryFuture.slice(1);
    this._fpHistoryPast = [...(this._fpHistoryPast || []).slice(-29), this._cloneFloorplans()];
    this._floorplans = next;
    this._markFpDirty();
    this._outputDirty = false;
    this._rebuildOutput();
    this._render();
  }

  _snapRoomResizeEdge(init, handle, dxPct, dyPct, otherRooms, dims) {
    const minSize = 6;
    let left = init.x;
    let top = init.y;
    let right = init.x + init.width;
    let bottom = init.y + init.height;
    const movesW = handle.includes("w");
    const movesE = handle.includes("e");
    const movesN = handle.includes("n");
    const movesS = handle.includes("s");

    if (movesW) left = this._clampCoord(init.x + dxPct, 0, right - minSize);
    if (movesE) right = this._clampCoord(init.x + init.width + dxPct, left + minSize, 100);
    if (movesN) top = this._clampCoord(init.y + dyPct, 0, bottom - minSize);
    if (movesS) bottom = this._clampCoord(init.y + init.height + dyPct, top + minSize, 100);

    if (!dims.snap_enabled) {
      return {
        bounds: {
          x: this._roundTwo(left),
          y: this._roundTwo(top),
          width: this._roundTwo(right - left),
          height: this._roundTwo(bottom - top),
        },
        guides: [],
      };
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

    if (movesW) {
      const s = this._snapVal(left, xTargets, tol);
      left = this._clampCoord(s.guide !== null ? s.snapped : this._snapGrid(left, xStep), 0, right - minSize);
      if (s.guide !== null && Math.abs(left - s.guide) < 0.05) guides.push({ axis: "x", pos: s.guide });
    } else if (movesE) {
      const s = this._snapVal(right, xTargets, tol);
      right = this._clampCoord(s.guide !== null ? s.snapped : this._snapGrid(right, xStep), left + minSize, 100);
      if (s.guide !== null && Math.abs(right - s.guide) < 0.05) guides.push({ axis: "x", pos: s.guide });
    }
    if (movesN) {
      const s = this._snapVal(top, yTargets, tol);
      top = this._clampCoord(s.guide !== null ? s.snapped : this._snapGrid(top, yStep), 0, bottom - minSize);
      if (s.guide !== null && Math.abs(top - s.guide) < 0.05) guides.push({ axis: "y", pos: s.guide });
    } else if (movesS) {
      const s = this._snapVal(bottom, yTargets, tol);
      bottom = this._clampCoord(s.guide !== null ? s.snapped : this._snapGrid(bottom, yStep), top + minSize, 100);
      if (s.guide !== null && Math.abs(bottom - s.guide) < 0.05) guides.push({ axis: "y", pos: s.guide });
    }

    return {
      bounds: {
        x: this._roundTwo(left),
        y: this._roundTwo(top),
        width: this._roundTwo(right - left),
        height: this._roundTwo(bottom - top),
      },
      guides,
    };
  }

  _computeRoomDistanceGuides(active, otherRooms, dims) {
    const guides = [];
    const aL = active.x;
    const aR = active.x + active.width;
    const aT = active.y;
    const aB = active.y + active.height;
    const aMX = this._roundTwo((aL + aR) / 2);
    const aMY = this._roundTwo((aT + aB) / 2);
    const overlapsY = (r) => r.y < aB && r.y + r.height > aT;
    const overlapsX = (r) => r.x < aR && r.x + r.width > aL;

    let leftEdge = 0;
    let leftCross = aMY;
    for (const r of otherRooms) {
      if (!overlapsY(r)) continue;
      const rr = r.x + r.width;
      if (rr <= aL + 0.1 && rr >= leftEdge) {
        leftEdge = rr;
        leftCross = this._roundTwo((Math.max(aT, r.y) + Math.min(aB, r.y + r.height)) / 2);
      }
    }
    const leftGap = this._roundTwo(aL - leftEdge);
    if (leftGap >= 1.2 && leftGap <= 60) {
      guides.push({ axis: "x", from: leftEdge, to: aL, cross: leftCross, label: this._formatPhysSpan(leftGap, dims.width_m, dims.unit) });
    }

    let rightEdge = 100;
    let rightCross = aMY;
    for (const r of otherRooms) {
      if (!overlapsY(r)) continue;
      if (r.x >= aR - 0.1 && r.x <= rightEdge) {
        rightEdge = r.x;
        rightCross = this._roundTwo((Math.max(aT, r.y) + Math.min(aB, r.y + r.height)) / 2);
      }
    }
    const rightGap = this._roundTwo(rightEdge - aR);
    if (rightGap >= 1.2 && rightGap <= 60) {
      guides.push({ axis: "x", from: aR, to: rightEdge, cross: rightCross, label: this._formatPhysSpan(rightGap, dims.width_m, dims.unit) });
    }

    let topEdge = 0;
    let topCross = aMX;
    for (const r of otherRooms) {
      if (!overlapsX(r)) continue;
      const rb = r.y + r.height;
      if (rb <= aT + 0.1 && rb >= topEdge) {
        topEdge = rb;
        topCross = this._roundTwo((Math.max(aL, r.x) + Math.min(aR, r.x + r.width)) / 2);
      }
    }
    const topGap = this._roundTwo(aT - topEdge);
    if (topGap >= 1.2 && topGap <= 60) {
      guides.push({ axis: "y", from: topEdge, to: aT, cross: topCross, label: this._formatPhysSpan(topGap, dims.depth_m, dims.unit) });
    }

    let botEdge = 100;
    let botCross = aMX;
    for (const r of otherRooms) {
      if (!overlapsX(r)) continue;
      if (r.y >= aB - 0.1 && r.y <= botEdge) {
        botEdge = r.y;
        botCross = this._roundTwo((Math.max(aL, r.x) + Math.min(aR, r.x + r.width)) / 2);
      }
    }
    const botGap = this._roundTwo(botEdge - aB);
    if (botGap >= 1.2 && botGap <= 60) {
      guides.push({ axis: "y", from: aB, to: botEdge, cross: botCross, label: this._formatPhysSpan(botGap, dims.depth_m, dims.unit) });
    }

    return guides;
  }

  _renderGuidesHtml(snapGuides, distGuides) {
    const snapHtml = (snapGuides || [])
      .map((g) =>
        g.axis === "x"
          ? `<div style="position:absolute;top:0;bottom:0;left:${g.pos}%;border-left:1px dashed #f59e0b;"></div>`
          : `<div style="position:absolute;left:0;right:0;top:${g.pos}%;border-top:1px dashed #f59e0b;"></div>`
      )
      .join("");
    const distHtml = (distGuides || [])
      .map((d) =>
        d.axis === "x"
          ? `<div class="fp-dist-x" style="left:${d.from}%;top:${d.cross}%;width:${d.to - d.from}%;"><span class="fp-dist-pill">${this._escapeHtml(d.label)}</span></div>`
          : `<div class="fp-dist-y" style="left:${d.cross}%;top:${d.from}%;height:${d.to - d.from}%;"><span class="fp-dist-pill">${this._escapeHtml(d.label)}</span></div>`
      )
      .join("");
    return snapHtml + distHtml;
  }

  _snapOpeningToNearestWall(xPct, yPct, rooms, defaultWidth = 9) {
    const w = this._clampCoord(defaultWidth, 4, 28);
    let bestDist = Infinity;
    let best = {
      x: this._roundTwo(this._clampCoord(xPct, 0, 100 - w)),
      y: this._roundTwo(this._clampCoord(yPct, 0, 100)),
      orientation: "h",
      width: w,
      room_id: null,
    };
    const tryH = (wy, minX, maxX, roomId) => {
      const seg = maxX - minX;
      if (seg < 4) return;
      const cx = Math.max(minX, Math.min(maxX, xPct));
      const d = Math.hypot(xPct - cx, yPct - wy);
      if (d < bestDist) {
        bestDist = d;
        const useW = Math.min(w, seg);
        best = {
          x: this._roundTwo(Math.max(minX, Math.min(maxX - useW, xPct - useW / 2))),
          y: this._roundTwo(wy),
          orientation: "h",
          width: this._roundTwo(useW),
          room_id: roomId,
        };
      }
    };
    const tryV = (wx, minY, maxY, roomId) => {
      const seg = maxY - minY;
      if (seg < 4) return;
      const cy = Math.max(minY, Math.min(maxY, yPct));
      const d = Math.hypot(xPct - wx, yPct - cy);
      if (d < bestDist) {
        bestDist = d;
        const useW = Math.min(w, seg);
        best = {
          x: this._roundTwo(wx),
          y: this._roundTwo(Math.max(minY, Math.min(maxY - useW, yPct - useW / 2))),
          orientation: "v",
          width: this._roundTwo(useW),
          room_id: roomId,
        };
      }
    };
    for (const r of rooms || []) {
      tryH(r.y, r.x, r.x + r.width, r.id);
      tryH(r.y + r.height, r.x, r.x + r.width, r.id);
      tryV(r.x, r.y, r.y + r.height, r.id);
      tryV(r.x + r.width, r.y, r.y + r.height, r.id);
    }
    tryH(0, 0, 100, null);
    tryH(100, 0, 100, null);
    tryV(0, 0, 100, null);
    tryV(100, 0, 100, null);
    return best;
  }

  _renderOpeningsSvg(openings, clickable) {
    if (!openings || openings.length === 0) return "";
    const cursorStyle = clickable ? "cursor:pointer;" : "";
    const shapes = openings
      .map((op) => {
        const isH = op.orientation !== "v";
        const idAttr = this._escapeHtml(op.id);
        if (op.kind === "window") {
          return isH
            ? `<g data-opening-id="${idAttr}" style="${cursorStyle}"><title>Raam (klik in Deur/Raam modus om te verwijderen)</title><rect x="${op.x}" y="${op.y - 0.9}" width="${op.width}" height="1.8" fill="#e0f2fe" stroke="#0284c7" stroke-width="0.4"/><line x1="${op.x}" y1="${op.y}" x2="${op.x + op.width}" y2="${op.y}" stroke="#0369a1" stroke-width="0.3"/></g>`
            : `<g data-opening-id="${idAttr}" style="${cursorStyle}"><title>Raam (klik in Deur/Raam modus om te verwijderen)</title><rect x="${op.x - 0.75}" y="${op.y}" width="1.5" height="${op.width}" fill="#e0f2fe" stroke="#0284c7" stroke-width="0.4"/><line x1="${op.x}" y1="${op.y}" x2="${op.x}" y2="${op.y + op.width}" stroke="#0369a1" stroke-width="0.3"/></g>`;
        }
        const r = Math.min(op.width * 0.85, 8.5);
        return isH
          ? `<g data-opening-id="${idAttr}" style="${cursorStyle}"><title>Deur (klik in Deur/Raam modus om te verwijderen)</title><rect x="${op.x}" y="${op.y - 0.7}" width="${op.width}" height="1.4" fill="#fef3c7" stroke="#d97706" stroke-width="0.3"/><line x1="${op.x}" y1="${op.y}" x2="${op.x}" y2="${Math.max(0, op.y - r)}" stroke="#b45309" stroke-width="0.45"/><path d="M ${op.x} ${Math.max(0, op.y - r)} A ${op.width} ${r} 0 0 1 ${op.x + op.width} ${op.y}" fill="none" stroke="#d97706" stroke-width="0.32" stroke-dasharray="0.8 0.6"/></g>`
          : `<g data-opening-id="${idAttr}" style="${cursorStyle}"><title>Deur (klik in Deur/Raam modus om te verwijderen)</title><rect x="${op.x - 0.6}" y="${op.y}" width="1.2" height="${op.width}" fill="#fef3c7" stroke="#d97706" stroke-width="0.3"/><line x1="${op.x}" y1="${op.y}" x2="${Math.min(100, op.x + r)}" y2="${op.y}" stroke="#b45309" stroke-width="0.45"/><path d="M ${Math.min(100, op.x + r)} ${op.y} A ${r} ${op.width} 0 0 1 ${op.x} ${op.y + op.width}" fill="none" stroke="#d97706" stroke-width="0.32" stroke-dasharray="0.8 0.6"/></g>`;
      })
      .join("");
    return `<svg id="fpOpeningsSvg" viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:${clickable ? "auto" : "none"};">${shapes}</svg>`;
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

  _getRoomShapePresets() {
    return [
      { id: "rect", label: "Rechthoek" },
      { id: "l_br", label: "L-vorm ┛" },
      { id: "l_bl", label: "L-vorm ┗" },
      { id: "l_tr", label: "L-vorm ┓" },
      { id: "l_tl", label: "L-vorm ┏" },
      { id: "u_top", label: "U-vorm" },
      { id: "t_top", label: "T-vorm" },
    ];
  }

  _getRoomPolyPoints(room) {
    if (Array.isArray(room.points) && room.points.length >= 3) {
      return room.points.map((p) => ({ x: this._roundTwo(p.x), y: this._roundTwo(p.y) }));
    }
    return [
      { x: this._roundTwo(room.x), y: this._roundTwo(room.y) },
      { x: this._roundTwo(room.x + room.width), y: this._roundTwo(room.y) },
      { x: this._roundTwo(room.x + room.width), y: this._roundTwo(room.y + room.height) },
      { x: this._roundTwo(room.x), y: this._roundTwo(room.y + room.height) },
    ];
  }

  _buildRoomShapePreset(room, preset) {
    const x = room.x;
    const y = room.y;
    const w = room.width;
    const h = room.height;
    const r = (fx, fy) => ({
      x: this._roundTwo(x + w * fx),
      y: this._roundTwo(y + h * fy),
    });
    switch (preset) {
      case "rect":
        return undefined;
      case "l_br":
        return [r(0, 0), r(0.55, 0), r(0.55, 0.45), r(1, 0.45), r(1, 1), r(0, 1)];
      case "l_bl":
        return [r(0.45, 0), r(1, 0), r(1, 1), r(0, 1), r(0, 0.45), r(0.45, 0.45)];
      case "l_tr":
        return [r(0, 0), r(1, 0), r(1, 0.55), r(0.55, 0.55), r(0.55, 1), r(0, 1)];
      case "l_tl":
        return [r(0, 0), r(1, 0), r(1, 1), r(0.45, 1), r(0.45, 0.55), r(0, 0.55)];
      case "u_top":
        return [r(0, 0), r(0.3, 0), r(0.3, 0.55), r(0.7, 0.55), r(0.7, 0), r(1, 0), r(1, 1), r(0, 1)];
      case "t_top":
        return [r(0, 0), r(1, 0), r(1, 0.45), r(0.7, 0.45), r(0.7, 1), r(0.3, 1), r(0.3, 0.45), r(0, 0.45)];
      default:
        return undefined;
    }
  }

  _bboxFromPoints(points) {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = this._clampCoord(Math.min(...xs), 0, 94);
    const minY = this._clampCoord(Math.min(...ys), 0, 94);
    const maxX = this._clampCoord(Math.max(...xs), minX + 6, 100);
    const maxY = this._clampCoord(Math.max(...ys), minY + 6, 100);
    return {
      x: this._roundTwo(minX),
      y: this._roundTwo(minY),
      width: this._roundTwo(maxX - minX),
      height: this._roundTwo(maxY - minY),
    };
  }

  _transformRoomPoints(points, fromB, toB) {
    if (!Array.isArray(points) || points.length < 3) return undefined;
    const fw = Math.max(0.01, fromB.width);
    const fh = Math.max(0.01, fromB.height);
    return points.map((p) => ({
      x: this._roundTwo(this._clampCoord(toB.x + ((p.x - fromB.x) / fw) * toB.width, 0, 100)),
      y: this._roundTwo(this._clampCoord(toB.y + ((p.y - fromB.y) / fh) * toB.height, 0, 100)),
    }));
  }

  _isPointInPoly(px, py, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const xi = points[i].x;
      const yi = points[i].y;
      const xj = points[j].x;
      const yj = points[j].y;
      const intersects =
        yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersects) inside = !inside;
    }
    return inside;
  }

  _snapVertex(x, y, targetsX, targetsY, dims) {
    const cx = this._clampCoord(x, 0, 100);
    const cy = this._clampCoord(y, 0, 100);
    if (!dims.snap_enabled) {
      return { point: { x: this._roundTwo(cx), y: this._roundTwo(cy) }, guides: [] };
    }
    const tol = 2.0;
    const xStep = (dims.snap_step_cm / (dims.width_m * 100)) * 100;
    const yStep = (dims.snap_step_cm / (dims.depth_m * 100)) * 100;
    const guides = [];
    const sx = this._snapVal(cx, targetsX, tol);
    const sy = this._snapVal(cy, targetsY, tol);
    const fx = sx.guide !== null ? sx.snapped : this._snapGrid(cx, xStep);
    const fy = sy.guide !== null ? sy.snapped : this._snapGrid(cy, yStep);
    if (sx.guide !== null) guides.push({ axis: "x", pos: sx.guide });
    if (sy.guide !== null) guides.push({ axis: "y", pos: sy.guide });
    return {
      point: {
        x: this._roundTwo(this._clampCoord(fx, 0, 100)),
        y: this._roundTwo(this._clampCoord(fy, 0, 100)),
      },
      guides,
    };
  }

  _getFloorTextureOptions() {
    return [
      { id: "none", label: "Geen" },
      { id: "wood", label: "Hout" },
      { id: "tile", label: "Tegel" },
      { id: "carpet", label: "Tapijt" },
      { id: "grass", label: "Tuin" },
    ];
  }

  _getFurniturePresets() {
    return [
      { kind: "sofa", label: "Bank", defaultW: 18, defaultH: 8 },
      { kind: "bed", label: "Bed", defaultW: 16, defaultH: 18 },
      { kind: "table", label: "Eettafel", defaultW: 16, defaultH: 10 },
      { kind: "desk", label: "Bureau", defaultW: 14, defaultH: 7 },
      { kind: "tv", label: "TV-meubel", defaultW: 16, defaultH: 4 },
      { kind: "kitchen", label: "Keukenblok", defaultW: 20, defaultH: 6 },
      { kind: "plant", label: "Plant", defaultW: 5, defaultH: 5 },
    ];
  }

  _getFurnitureDefaultLabel(kind) {
    const found = this._getFurniturePresets().find((p) => p.kind === kind);
    return found ? found.label : String(kind || "Meubel");
  }

  _renderFloorTexturesSvg(activeFloor) {
    const rooms = (activeFloor && activeFloor.rooms) || [];
    if (!rooms.some((r) => r.floor_texture && r.floor_texture !== "none")) return "";
    const shapes = rooms
      .map((room) => {
        const tex = room.floor_texture;
        if (!tex || tex === "none") return "";
        const fillUrl = `url(#fp-tex-${this._escapeHtml(tex)})`;
        if (Array.isArray(room.points) && room.points.length >= 3) {
          const ptsStr = room.points.map((p) => `${p.x},${p.y}`).join(" ");
          return `<polygon points="${ptsStr}" fill="${fillUrl}" />`;
        }
        return `<rect x="${room.x}" y="${room.y}" width="${room.width}" height="${room.height}" rx="0.6" fill="${fillUrl}" />`;
      })
      .join("");
    return `<svg id="fpTexturesSvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">
      <defs>
        <pattern id="fp-tex-wood" width="6" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="6" height="2.4" fill="rgb(180,130,78)" fill-opacity="0.065" />
          <line x1="0" y1="2.4" x2="6" y2="2.4" stroke="rgb(120,80,40)" stroke-width="0.16" stroke-opacity="0.22" />
          <line x1="3" y1="0" x2="3" y2="1.2" stroke="rgb(120,80,40)" stroke-width="0.12" stroke-opacity="0.14" />
        </pattern>
        <pattern id="fp-tex-tile" width="3.5" height="3.5" patternUnits="userSpaceOnUse">
          <rect width="3.5" height="3.5" fill="rgb(100,116,139)" fill-opacity="0.045" />
          <path d="M 3.5 0 L 0 0 0 3.5" fill="none" stroke="rgb(100,116,139)" stroke-width="0.14" stroke-opacity="0.2" />
        </pattern>
        <pattern id="fp-tex-carpet" width="2.2" height="2.2" patternUnits="userSpaceOnUse">
          <rect width="2.2" height="2.2" fill="rgb(148,163,184)" fill-opacity="0.055" />
          <circle cx="0.6" cy="0.6" r="0.16" fill="rgb(100,116,139)" fill-opacity="0.2" />
          <circle cx="1.7" cy="1.7" r="0.16" fill="rgb(100,116,139)" fill-opacity="0.16" />
        </pattern>
        <pattern id="fp-tex-grass" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="rgb(16,185,129)" fill-opacity="0.075" />
          <line x1="1" y1="1.5" x2="1.3" y2="0.9" stroke="rgb(5,150,105)" stroke-width="0.16" stroke-opacity="0.26" />
          <line x1="3" y1="3.4" x2="3.2" y2="2.7" stroke="rgb(5,150,105)" stroke-width="0.16" stroke-opacity="0.22" />
        </pattern>
      </defs>
      ${shapes}
    </svg>`;
  }

  _renderFurnitureGraphic(kind) {
    switch (kind) {
      case "sofa":
        return `<svg viewBox="0 0 100 50" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><rect x="3" y="4" width="94" height="42" rx="6" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><rect x="3" y="4" width="94" height="14" rx="4" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/><line x1="34" y1="18" x2="34" y2="46" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke"/><line x1="66" y1="18" x2="66" y2="46" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>`;
      case "bed":
        return `<svg viewBox="0 0 80 100" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><rect x="3" y="3" width="74" height="94" rx="4" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><rect x="9" y="9" width="28" height="16" rx="3" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/><rect x="43" y="9" width="28" height="16" rx="3" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/><line x1="3" y1="36" x2="77" y2="36" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
      case "table":
        return `<svg viewBox="0 0 100 60" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><rect x="4" y="6" width="92" height="48" rx="4" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><line x1="25" y1="12" x2="75" y2="12" stroke="currentColor" stroke-width="1" stroke-opacity="0.5" vector-effect="non-scaling-stroke"/><line x1="25" y1="48" x2="75" y2="48" stroke="currentColor" stroke-width="1" stroke-opacity="0.5" vector-effect="non-scaling-stroke"/></svg>`;
      case "desk":
        return `<svg viewBox="0 0 100 50" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><rect x="3" y="4" width="94" height="42" rx="2" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><rect x="36" y="10" width="28" height="12" rx="2" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>`;
      case "tv":
        return `<svg viewBox="0 0 100 28" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><rect x="3" y="3" width="94" height="22" rx="2" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><line x1="18" y1="14" x2="82" y2="14" stroke="currentColor" stroke-width="2.5" stroke-opacity="0.7" vector-effect="non-scaling-stroke"/></svg>`;
      case "kitchen":
        return `<svg viewBox="0 0 100 36" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><rect x="2" y="3" width="96" height="30" rx="2" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><rect x="10" y="9" width="22" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/><circle cx="72" cy="14" r="4" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/><circle cx="84" cy="14" r="4" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/><circle cx="72" cy="24" r="4" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/><circle cx="84" cy="24" r="4" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/></svg>`;
      case "plant":
        return `<svg viewBox="0 0 50 50" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><circle cx="25" cy="25" r="21" fill="rgb(16,185,129)" fill-opacity="0.18" stroke="rgb(16,185,129)" stroke-width="1.6" vector-effect="non-scaling-stroke"/><circle cx="25" cy="25" r="8" fill="rgb(16,185,129)" fill-opacity="0.28" stroke="rgb(16,185,129)" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>`;
      default:
        return `<svg viewBox="0 0 100 50" preserveAspectRatio="none" style="width:100%;height:100%;" aria-hidden="true"><rect x="3" y="4" width="94" height="42" rx="4" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
    }
  }

  _renderAmbientShaderSvg(activeFloor, visibleDevices) {
    if (!this._fpAmbientLighting || !activeFloor) return "";
    const rooms = activeFloor.rooms || [];
    const activeLights = [];
    for (const dev of visibleDevices || []) {
      const ent = this._entities.find((e) => e.entity_id === dev.entity_id);
      const liveState = this._hass?.states?.[dev.entity_id];
      const stateVal = liveState ? liveState.state : ent?.state;
      const vis = this._getDeviceDomainVisual(dev.entity_id, ent?.domain);
      if (vis.category !== "light" || stateVal !== "on") continue;
      const attrs = (liveState && liveState.attributes) || (ent && ent.attributes) || {};
      let color = "rgb(255, 206, 128)";
      if (Array.isArray(attrs.rgb_color) && attrs.rgb_color.length >= 3) {
        const [r, g, b] = attrs.rgb_color;
        if (typeof r === "number" && typeof g === "number" && typeof b === "number") {
          color = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
        }
      } else if (typeof attrs.color_temp_kelvin === "number") {
        const k = attrs.color_temp_kelvin;
        color = k < 3200 ? "rgb(255, 198, 120)" : k <= 4500 ? "rgb(255, 224, 172)" : "rgb(214, 234, 255)";
      }
      const intensity =
        typeof attrs.brightness === "number"
          ? Math.max(0.28, Math.min(1, attrs.brightness / 255))
          : 0.78;
      const room =
        rooms.find((r) => r.id === dev.room_id) ||
        this._findRoomAtPoint(rooms, dev.x, dev.y) ||
        null;
      activeLights.push({ id: dev.entity_id, x: dev.x, y: dev.y, color, intensity, room });
    }

    const clipDefs = rooms
      .map((room) => {
        const safeId = String(room.id || "").replace(/[^a-zA-Z0-9_-]/g, "_");
        if (Array.isArray(room.points) && room.points.length >= 3) {
          const ptsStr = room.points.map((p) => `${p.x},${p.y}`).join(" ");
          return `<clipPath id="fp-rclip-${safeId}"><polygon points="${ptsStr}" /></clipPath>`;
        }
        return `<clipPath id="fp-rclip-${safeId}"><rect x="${room.x}" y="${room.y}" width="${room.width}" height="${room.height}" rx="0.6" /></clipPath>`;
      })
      .join("");

    const gradDefs = activeLights
      .map((lt, idx) => {
        const rPct = lt.room
          ? Math.max(22, Math.min(54, Math.hypot(lt.room.width, lt.room.height) * 0.72))
          : 20;
        const o0 = (0.34 * lt.intensity).toFixed(3);
        const o1 = (0.14 * lt.intensity).toFixed(3);
        return `<radialGradient id="fp-lg-${idx}" cx="${lt.x}" cy="${lt.y}" r="${rPct}" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="${lt.color}" stop-opacity="${o0}" />
          <stop offset="44%" stop-color="${lt.color}" stop-opacity="${o1}" />
          <stop offset="100%" stop-color="${lt.color}" stop-opacity="0" />
        </radialGradient>`;
      })
      .join("");

    const pools = activeLights
      .map((lt, idx) => {
        if (lt.room) {
          const safeId = String(lt.room.id || "").replace(/[^a-zA-Z0-9_-]/g, "_");
          return `<rect x="${lt.room.x}" y="${lt.room.y}" width="${lt.room.width}" height="${lt.room.height}" fill="url(#fp-lg-${idx})" clip-path="url(#fp-rclip-${safeId})" />`;
        }
        return `<circle cx="${lt.x}" cy="${lt.y}" r="20" fill="url(#fp-lg-${idx})" />`;
      })
      .join("");

    return `<svg id="fpAmbientShaderSvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;">
      <defs>
        <radialGradient id="fp-amb-vig" cx="50%" cy="50%" r="72%">
          <stop offset="55%" stop-color="rgb(15,23,42)" stop-opacity="0" />
          <stop offset="100%" stop-color="rgb(15,23,42)" stop-opacity="0.11" />
        </radialGradient>
        <linearGradient id="fp-amb-sun" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="rgb(255,248,225)" stop-opacity="0.06" />
          <stop offset="55%" stop-color="rgb(255,248,225)" stop-opacity="0" />
          <stop offset="100%" stop-color="rgb(15,23,42)" stop-opacity="0.05" />
        </linearGradient>
        ${clipDefs}
        ${gradDefs}
      </defs>
      <rect x="0" y="0" width="100" height="100" fill="url(#fp-amb-sun)" />
      <rect x="0" y="0" width="100" height="100" fill="url(#fp-amb-vig)" />
      ${pools}
    </svg>`;
  }

  _findRoomAtPoint(rooms, x, y) {
    for (const room of rooms || []) {
      if (Array.isArray(room.points) && room.points.length >= 3) {
        if (this._isPointInPoly(x, y, room.points)) return room;
      } else if (x >= room.x && x <= room.x + room.width && y >= room.y && y <= room.y + room.height) {
        return room;
      }
    }
    return null;
  }

  _compressOverlayFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Kon afbeelding niet lezen"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Ongeldige afbeelding"));
        img.onload = () => {
          const maxDim = 1600;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          if (!ctx) {
            resolve(String(reader.result || ""));
            return;
          }
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL("image/jpeg", 0.8));
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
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
          this._findRoomAtPoint(rooms, x, y) ||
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

  _getDeviceDomainVisual(entityId, explicitDomain) {
    const domain = explicitDomain || (entityId || "").split(".")[0] || "";
    if (domain === "light") return { category: "light", color: "#f59e0b", label: "Lamp" };
    if (domain === "sensor" || domain === "binary_sensor") return { category: "sensor", color: "#0ea5e9", label: "Sensor" };
    if (domain === "switch" || domain === "input_boolean") return { category: "switch", color: "#6366f1", label: "Schakelaar" };
    if (domain === "climate" || domain === "fan" || domain === "humidifier") return { category: "climate", color: "#10b981", label: "Klimaat" };
    if (domain === "media_player") return { category: "media", color: "#8b5cf6", label: "Media" };
    if (domain === "automation") return { category: "automation", color: "#8b5cf6", label: "Automation" };
    if (domain === "script") return { category: "script", color: "#14b8a6", label: "Script" };
    if (domain === "scene") return { category: "scene", color: "#ec4899", label: "Scene" };
    if (domain === "dashboard_view") return { category: "dashboard", color: "#0284c7", label: "Dashboard" };
    return { category: "other", color: "#64748b", label: "Apparaat" };
  }

  _domainIconSvg(category, size = 14) {
    const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
    if (category === "light") {
      return `<svg ${s}><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`;
    }
    if (category === "sensor") {
      return `<svg ${s}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`;
    }
    if (category === "switch") {
      return `<svg ${s}><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>`;
    }
    if (category === "climate") {
      return `<svg ${s}><path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/></svg>`;
    }
    if (category === "media") {
      return `<svg ${s}><rect width="20" height="15" x="2" y="7" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg>`;
    }
    if (category === "automation") {
      return `<svg ${s}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
    }
    if (category === "script") {
      return `<svg ${s}><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`;
    }
    if (category === "scene") {
      return `<svg ${s}><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
    }
    if (category === "dashboard") {
      return `<svg ${s}><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`;
    }
    return `<svg ${s}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
  }

  _formatRelativeTimestampNl(raw) {
    const ts = Date.parse(raw);
    if (Number.isNaN(ts)) return raw;
    const months = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
    const diffSec = Math.round((Date.now() - ts) / 1000);
    if (diffSec < 0) {
      const absMin = Math.round(Math.abs(diffSec) / 60);
      if (absMin < 60) return `over ${Math.max(1, absMin)} min`;
      const d = new Date(ts);
      return `${d.getDate()} ${months[d.getMonth()]}`;
    }
    if (diffSec < 60) return "zojuist";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} min geleden`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours} uur geleden`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "gisteren";
    if (diffDays < 14) return `${diffDays} dagen geleden`;
    const d = new Date(ts);
    return `${d.getDate()} ${months[d.getMonth()]}`;
  }

  _getTokenBudgetMeta(tokens) {
    const safe = Math.max(0, Math.round(Number(tokens) || 0));
    const percent = Math.min(100, Math.round((safe / TOKEN_WARNING_THRESHOLD) * 100));
    if (safe <= 4000) {
      return { percent: Math.max(safe > 0 ? 8 : 0, percent), level: "compact", label: "Compact" };
    }
    if (safe <= 12000) {
      return { percent, level: "ideal", label: "Ideaal" };
    }
    return { percent, level: "large", label: "Groot" };
  }

  _presetIconSvg(presetId, size = 15) {
    const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    if (presetId === "scene_builder") {
      return `<svg ${s}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`;
    }
    if (presetId === "dashboard_card_edit" || presetId === "add_to_dashboard" || presetId === "cleanup_dashboard") {
      return `<svg ${s}><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>`;
    }
    if (presetId === "debug_issue") {
      return `<svg ${s}><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/></svg>`;
    }
    if (presetId === "merge_automations") {
      return `<svg ${s}><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/></svg>`;
    }
    if (presetId === "modernize_yaml") {
      return `<svg ${s}><path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/></svg>`;
    }
    if (presetId === "spatial_automation") {
      return `<svg ${s}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
    }
    if (presetId === "creative_ideas") {
      return `<svg ${s}><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`;
    }
    return `<svg ${s}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`;
  }

  _presetAccentColor(presetId) {
    if (presetId === "scene_builder") return "#ec4899";
    if (presetId === "dashboard_card_edit" || presetId === "add_to_dashboard" || presetId === "cleanup_dashboard") return "#0284c7";
    if (presetId === "debug_issue") return "#d97706";
    if (presetId === "merge_automations") return "#8b5cf6";
    if (presetId === "modernize_yaml") return "#14b8a6";
    if (presetId === "spatial_automation") return "#0d9488";
    if (presetId === "creative_ideas") return "#f59e0b";
    return "#64748b";
  }

  _sourceIconCategory(sourceId) {
    if (sourceId === "entities") return "light";
    if (sourceId === "automations") return "automation";
    if (sourceId === "scripts") return "script";
    if (sourceId === "scenes") return "scene";
    return "dashboard_view";
  }

  _getItemLabelByKey(key) {
    if (key.startsWith("dashboard:")) {
      const [, urlPath, viewPath] = key.split(":");
      const dash = (this._dashboards || []).find((d) => d.url_path === urlPath);
      const view = dash?.views?.find((v) => v.path === viewPath);
      return view ? `${dash?.title || urlPath}: ${view.title}` : key.replace("dashboard:", "");
    }
    const ent = (this._entities || []).find((e) => e.entity_id === key);
    return ent?.name || key;
  }

  _formatFriendlyState(domain, state, capabilities = {}) {
    const raw = String(state || "").trim();
    const lower = raw.toLowerCase();
    if (!raw || lower === "unknown") {
      if (domain === "scene") return "Nooit gebruikt";
      if (domain === "automation" || domain === "script") return "Geen status";
      return "Onbekend";
    }
    if (lower === "unavailable") return "Niet bereikbaar";
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)) {
      const rel = this._formatRelativeTimestampNl(raw);
      if (["scene", "script", "automation", "button"].includes(domain)) {
        return `Gebruikt ${rel}`;
      }
      return rel;
    }
    if (domain === "binary_sensor") {
      if (lower === "on") return "Actief";
      if (lower === "off") return "Geen activiteit";
    }
    if (["light", "switch", "input_boolean", "automation", "script"].includes(domain)) {
      if (lower === "on") return "Aan";
      if (lower === "off") return "Uit";
    }
    if (domain === "climate") {
      if (lower === "heat") return "Verwarmen";
      if (lower === "cool") return "Koelen";
      if (lower === "auto" || lower === "heat_cool") return "Auto";
      if (lower === "off") return "Uit";
    }
    const unit = capabilities.unit_of_measurement ? String(capabilities.unit_of_measurement) : "";
    if (unit && !raw.includes(unit)) return `${raw} ${unit}`;
    return raw;
  }

  _getCardPresentation(e) {
    const caps = e.capabilities || {};
    const friendlyState = this._formatFriendlyState(e.domain, e.state, caps);
    const aiDescription = (this._getDescription(e.entity_id) || e.enriched_description || "").trim() || null;
    const vis = this._getDeviceDomainVisual(e.entity_id, e.domain);
    const tags = [];

    if (e.domain === "light") {
      const modes = Array.isArray(caps.supported_color_modes) ? caps.supported_color_modes : [];
      if (modes.includes("brightness") || modes.length > 0) tags.push("Dimbaar");
      if (modes.includes("color_temp")) tags.push("Kleurtemp.");
      if (modes.includes("xy") || modes.includes("rgb")) tags.push("Kleur");
    } else if (e.domain === "climate") {
      if (caps.min_temp != null && caps.max_temp != null) tags.push(`${caps.min_temp}–${caps.max_temp}°C`);
      if (Array.isArray(caps.hvac_modes) && caps.hvac_modes.length > 0) {
        tags.push(caps.hvac_modes.slice(0, 2).join(" / "));
      }
    } else if (e.domain === "sensor" || e.domain === "binary_sensor") {
      if (caps.device_class) tags.push(String(caps.device_class));
      if (caps.unit_of_measurement) tags.push(String(caps.unit_of_measurement));
    } else if (e.domain === "switch" || e.domain === "input_boolean") {
      tags.push("Aan / Uit");
    } else if (e.domain === "automation") {
      tags.push("YAML-regels");
    } else if (e.domain === "script") {
      tags.push("Actiereeks");
    } else if (e.domain === "scene") {
      tags.push("Kamersfeer");
    }

    return {
      visual: vis,
      friendlyState,
      tags,
      aiDescription,
    };
  }

  _computeDevicePinLayout(devices, widthPx, heightPx, minDistancePx = 32) {
    if (!Array.isArray(devices) || devices.length === 0) return [];
    const safeW = Math.max(240, Number(widthPx) || 900);
    const safeH = Math.max(180, Number(heightPx) || 560);
    const safeMin = Math.max(14, minDistancePx);
    const visited = new Array(devices.length).fill(false);
    const results = new Array(devices.length);

    const distPx = (a, b) => {
      const dx = ((Number(a.x) - Number(b.x)) / 100) * safeW;
      const dy = ((Number(a.y) - Number(b.y)) / 100) * safeH;
      return Math.hypot(dx, dy);
    };

    for (let i = 0; i < devices.length; i++) {
      if (visited[i]) continue;
      const cluster = [];
      const queue = [i];
      visited[i] = true;
      while (queue.length > 0) {
        const idx = queue.shift();
        cluster.push(idx);
        for (let j = 0; j < devices.length; j++) {
          if (visited[j]) continue;
          if (distPx(devices[idx], devices[j]) < safeMin) {
            visited[j] = true;
            queue.push(j);
          }
        }
      }

      if (cluster.length === 1) {
        const d = devices[cluster[0]];
        const ax = this._clampCoord(d.x, 0, 100);
        const ay = this._clampCoord(d.y, 0, 100);
        results[cluster[0]] = {
          entity_id: d.entity_id,
          anchorX: ax,
          anchorY: ay,
          displayX: ax,
          displayY: ay,
          offsetPx: 0,
          clusterSize: 1,
        };
        continue;
      }

      cluster.sort((a, b) => String(devices[a].entity_id).localeCompare(String(devices[b].entity_id)));
      const cx = cluster.reduce((acc, idx) => acc + this._clampCoord(devices[idx].x, 0, 100), 0) / cluster.length;
      const cy = cluster.reduce((acc, idx) => acc + this._clampCoord(devices[idx].y, 0, 100), 0) / cluster.length;
      const n = cluster.length;
      const minChordRadius = (safeMin * 1.08) / (2 * Math.sin(Math.PI / Math.max(2, n)));
      const radiusPx = Math.max(safeMin * 0.72, Math.min(72, minChordRadius));

      cluster.forEach((idx, slot) => {
        const d = devices[idx];
        const ax = this._clampCoord(d.x, 0, 100);
        const ay = this._clampCoord(d.y, 0, 100);
        const angle = (2 * Math.PI * slot) / n - Math.PI / 2;
        const dxPx = Math.cos(angle) * radiusPx;
        const dyPx = Math.sin(angle) * radiusPx;
        const displayX = this._clampCoord(cx + (dxPx / safeW) * 100, 2, 98);
        const displayY = this._clampCoord(cy + (dyPx / safeH) * 100, 2, 98);
        const realOffsetPx = Math.hypot(((displayX - ax) / 100) * safeW, ((displayY - ay) / 100) * safeH);
        results[idx] = {
          entity_id: d.entity_id,
          anchorX: ax,
          anchorY: ay,
          displayX,
          displayY,
          offsetPx: this._roundTwo(realOffsetPx),
          clusterSize: n,
        };
      });
    }
    return results;
  }

  _getFpSaveStatusText() {
    if (this._savingFloorplans || this._fpSaveState === "saving") return "Opslaan...";
    if (this._fpSaveState === "error") return "Opslaan mislukt";
    if (this._floorplansDirty || this._fpSaveState === "dirty") return "Niet opgeslagen";
    return this._fpFullscreen ? "Opgeslagen" : "Automatisch opgeslagen";
  }

  _updateFpSaveStatusDom() {
    if (!this.shadowRoot) return;
    const txt = this._getFpSaveStatusText();
    this.shadowRoot.querySelectorAll("[data-fp-save-status]").forEach((el) => {
      el.textContent = txt;
      el.setAttribute("data-state", this._fpSaveState || "saved");
    });
    const saveBtn = this.shadowRoot.getElementById("saveFloorplansBtn");
    if (saveBtn) {
      saveBtn.disabled = Boolean(this._savingFloorplans);
      saveBtn.textContent = this._savingFloorplans ? "Opslaan..." : "Nu opslaan";
    }
  }

  _markFpDirty(delayMs = 1300) {
    this._fpRevision += 1;
    this._floorplansDirty = true;
    this._fpSaveState = "dirty";
    this._updateFpSaveStatusDom();
    if (this._fpAutoSaveTimer) {
      clearTimeout(this._fpAutoSaveTimer);
      this._fpAutoSaveTimer = null;
    }
    if (!this._hass) return;
    this._fpAutoSaveTimer = window.setTimeout(() => {
      this._fpAutoSaveTimer = null;
      if (!this._isFpDragging && this._floorplansDirty && !this._savingFloorplans) {
        this._saveFloorplans({ silent: true });
      }
    }, delayMs);
  }

  _serializeFloorplanToMeters(floor) {
    const dims = this._getFloorDims(floor);
    const wM = dims.width_m;
    const dM = dims.depth_m;
    const entNameMap = new Map();
    for (const ent of this._entities || []) {
      entNameMap.set(ent.entity_id, ent.name || ent.friendly_name || ent.entity_id);
    }
    const roomNameMap = new Map();
    for (const rm of floor?.rooms || []) {
      roomNameMap.set(rm.id, rm.area_name || "Kamer");
    }

    const rooms = (floor?.rooms || []).map((rm) => {
      const base = {
        id: rm.id,
        name: rm.area_name || "Kamer",
        area_id: rm.area_id ?? null,
      };
      if (rm.zone_name) base.zone_name = rm.zone_name;
      if (Array.isArray(rm.points) && rm.points.length >= 3) {
        base.points_m = rm.points.map((pt) => ({
          x_m: this._roundTwo((pt.x / 100) * wM),
          y_m: this._roundTwo((pt.y / 100) * dM),
        }));
      } else {
        base.x_m = this._roundTwo((rm.x / 100) * wM);
        base.y_m = this._roundTwo((rm.y / 100) * dM);
        base.width_m = this._roundTwo((rm.width / 100) * wM);
        base.depth_m = this._roundTwo((rm.height / 100) * dM);
      }
      if (rm.floor_texture && rm.floor_texture !== "none") {
        base.floor_texture = rm.floor_texture;
      }
      if (rm.color) base.color = rm.color;
      if (rm.locked) base.locked = true;
      return base;
    });

    const openings = (floor?.openings || []).map((op) => {
      const refSpan = op.orientation === "v" ? dM : wM;
      const item = {
        id: op.id,
        kind: op.kind,
        orientation: op.orientation,
        x_m: this._roundTwo((op.x / 100) * wM),
        y_m: this._roundTwo((op.y / 100) * dM),
        width_m: this._roundTwo((op.width / 100) * refSpan),
      };
      if (op.label) item.label = op.label;
      return item;
    });

    const devices = (floor?.devices || []).map((dev) => {
      const item = {
        entity_id: dev.entity_id,
        x_m: this._roundTwo((dev.x / 100) * wM),
        y_m: this._roundTwo((dev.y / 100) * dM),
      };
      const name = entNameMap.get(dev.entity_id);
      if (name) item.name = name;
      const roomName = dev.room_id ? roomNameMap.get(dev.room_id) : null;
      if (roomName) item.room_name = roomName;
      return item;
    });

    const payload = {
      floor_name: floor?.name || "Verdieping",
      floor_width_m: wM,
      floor_depth_m: dM,
      front_edge: floor?.front_edge || "bottom",
      rooms,
      openings,
      devices,
    };

    if (Array.isArray(floor?.furniture) && floor.furniture.length > 0) {
      payload.furniture = floor.furniture.map((f) => {
        const item = {
          id: f.id,
          kind: f.kind,
          x_m: this._roundTwo((f.x / 100) * wM),
          y_m: this._roundTwo((f.y / 100) * dM),
          width_m: this._roundTwo((f.width / 100) * wM),
          depth_m: this._roundTwo((f.height / 100) * dM),
        };
        if (f.label) item.label = f.label;
        if (f.rotation && f.rotation !== 0) item.rotation = f.rotation;
        return item;
      });
    }

    return payload;
  }

  _buildFloorplanLayoutPrompt(userDescription, floor) {
    const dims = this._getFloorDims(floor);
    const hasExisting =
      (floor?.rooms || []).length > 0 ||
      (floor?.openings || []).length > 0 ||
      (floor?.devices || []).length > 0 ||
      (floor?.furniture || []).length > 0;
    const areaLines =
      this._areas && this._areas.length > 0
        ? this._areas.map((a) => `- "${a.id}": "${a.name}"`).join("\n")
        : "- (geen vooraf bekende ruimtes)";
    const frontLabel = FRONT_EDGE_LABELS[floor?.front_edge || "bottom"] || "Onderkant = straatkant (Voor)";
    const placedIds = new Set((floor?.devices || []).map((d) => d.entity_id));
    const allowedDomains = new Set([
      "light",
      "sensor",
      "binary_sensor",
      "switch",
      "climate",
      "cover",
      "fan",
      "media_player",
    ]);
    const unplaced = (this._entities || []).filter(
      (e) => !placedIds.has(e.entity_id) && allowedDomains.has(e.domain)
    );
    const unplacedLines =
      unplaced.length > 0
        ? unplaced
            .slice(0, 35)
            .map(
              (e) =>
                `- "${e.entity_id}": ${e.name || e.friendly_name || e.entity_id}${e.area_name ? ` (${e.area_name})` : ""}`
            )
            .join("\n") +
          (unplaced.length > 35 ? `\n- ... (+${unplaced.length - 35} overige apparaten)` : "")
        : "";

    if (hasExisting) {
      const snapshot = this._serializeFloorplanToMeters(floor);
      const cleanWish =
        (userDescription || "").trim() ||
        '[Schrijf hier welke aanpassingen je wilt doen, bijv. "Maak de keuken 1 meter breder, voeg een deur toe tussen hal en woonkamer en zet een eettafel in de woonkamer."]';
      const lines = [
        `Je bent een assistent voor onze HomeContext 2D-plattegrondeditor. Hieronder staat de VOLLEDIGE huidige situatie van verdieping "${floor?.name || "Verdieping"}" in meters.`,
        "Pas deze plattegrond aan volgens het verzoek onderaan en geef de volledige bijgewerkte plattegrond terug als één geldig JSON-object dat ik direct kan importeren.",
        "",
        "Assenstelsel & regels (in METERS):",
        "- Linksboven is (x_m: 0, y_m: 0); rechtsonder is (x_m: floor_width_m, y_m: floor_depth_m).",
        `- Straatkant / voorkant ("front_edge"): "top" | "right" | "bottom" | "left" (nu: "${snapshot.front_edge}" — ${frontLabel}).`,
        "- Laat aangrenzende kamers netjes op elkaar aansluiten zonder ongewenste overlap.",
        '- Voor rechthoekige kamers: gebruik "x_m", "y_m", "width_m", "depth_m".',
        '- Voor L-vormige, U-vormige of vrije vormen: gebruik "points_m": [{"x_m": ..., "y_m": ...}, ...] met de hoekpunten met de klok mee in meters (minimaal 3 punten).',
        '- Behoud bestaande "id", "area_id", "zone_name", "color", "locked" en "floor_texture" ("wood" | "tile" | "carpet" | "grass") van kamers die je niet hoeft te verwijderen.',
        '- Behoud alle bestaande kamers, "openings" (deuren/ramen), "devices" en optionele "furniture" die niet gewijzigd of verwijderd worden.',
        '- Als je apparaten verplaatst of toevoegt in "devices", gebruik dan de exacte "entity_id" en coördinaten ("x_m", "y_m") in meters.',
        '- Optionele deuren/ramen in "openings": {"id": "...", "kind": "door"|"window", "orientation": "h"|"v", "x_m": ..., "y_m": ..., "width_m": ..., "label": "..."}.',
        '- Optioneel meubilair in "furniture": {"id": "...", "kind": "sofa"|"bed"|"table"|"desk"|"tv"|"kitchen"|"plant", "label": "...", "x_m": ..., "y_m": ..., "width_m": ..., "depth_m": ..., "rotation": 0|90|180|270}.',
        "",
        "Huidige plattegrond (volledige JSON-context in meters):",
        "```json",
        JSON.stringify(snapshot, null, 2),
        "```",
        "",
        'Bekende Home Assistant ruimtes (koppel waar mogelijk via exact "area_id"):',
        areaLines,
      ];
      if (unplacedLines) {
        lines.push(
          "",
          'Nog niet geplaatste Home Assistant apparaten (optioneel te plaatsen via exact "entity_id"):',
          unplacedLines
        );
      }
      lines.push(
        "",
        "BELANGRIJK: Antwoord UITSLUITEND met één geldig JSON-object in één markdown ```json codeblok (zonder extra uitleg ervoor of erna) in exact hetzelfde formaat als hierboven, zodat het in één klik te kopiëren is.",
        "",
        "Gewenste aanpassingen:",
        cleanWish
      );
      return lines.join("\n");
    }

    const cleanDesc =
      (userDescription || "").trim() || "Woonkamer, keuken en hal op deze verdieping.";
    const lines = [
      `Zet onderstaande beschrijving van verdieping "${floor?.name || "Verdieping"}" om naar één geldig JSON-object voor onze 2D-plattegrondeditor.`,
      "",
      "Assenstelsel & maten (in METERS):",
      "- Linksboven is (x_m: 0, y_m: 0); rechtsonder is (x_m: floor_width_m, y_m: floor_depth_m).",
      `- Huidige schaal ter referentie: breedte ${dims.width_m}m × diepte ${dims.depth_m}m (${frontLabel}). Je mag floor_width_m en floor_depth_m aanpassen als de beschreven kamers dat vragen.`,
      "- Laat aangrenzende kamers netjes op elkaar aansluiten zonder overlap (bijv. kamer A eindigt op x_m=6.0, kamer B begint op x_m=6.0).",
      '- Voor L-vormige of U-vormige kamers: gebruik "points_m": [{"x_m": ..., "y_m": ...}, ...] met de hoekpunten met de klok mee in meters.',
      '- Optionele vloertextuur per kamer ("floor_texture"): "wood", "tile", "carpet", "grass" of laat weg.',
      '- Optionele deuren/ramen in "openings": {"kind": "door"|"window", "orientation": "h"|"v", "x_m": ..., "y_m": ..., "width_m": ...}.',
      "",
      'Bekende Home Assistant ruimtes (koppel waar mogelijk via exact "area_id"):',
      areaLines,
    ];
    if (unplacedLines) {
      lines.push("", 'Bekende Home Assistant apparaten (optioneel in "devices"):', unplacedLines);
    }
    lines.push(
      "",
      "BELANGRIJK: Antwoord UITSLUITEND met geldig JSON zonder tekst buiten het JSON-blok, exact in dit formaat:",
      "```json",
      "{",
      `  "floor_width_m": ${dims.width_m},`,
      `  "floor_depth_m": ${dims.depth_m},`,
      `  "front_edge": "${floor?.front_edge || "bottom"}",`,
      '  "rooms": [',
      '    { "name": "Woonkamer", "area_id": "woonkamer", "x_m": 0, "y_m": 0, "width_m": 6.0, "depth_m": 5.0, "floor_texture": "wood" },',
      '    { "name": "Keuken", "area_id": "keuken", "x_m": 6.0, "y_m": 0, "width_m": 4.0, "depth_m": 3.5, "floor_texture": "tile" }',
      "  ],",
      '  "openings": [',
      '    { "kind": "door", "orientation": "v", "x_m": 6.0, "y_m": 1.2, "width_m": 0.9 }',
      "  ]",
      "}",
      "```",
      "",
      "Beschrijving van de gebruiker:",
      cleanDesc
    );
    return lines.join("\n");
  }

  _extractFirstJsonCandidate(rawText) {
    const trimmed = String(rawText || "").trim();
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) return fenced[1].trim();
    const firstObj = trimmed.indexOf("{");
    const firstArr = trimmed.indexOf("[");
    if (firstObj === -1 && firstArr === -1) return trimmed;
    const start =
      firstObj === -1 ? firstArr : firstArr === -1 ? firstObj : Math.min(firstObj, firstArr);
    const openChar = trimmed[start];
    const closeChar = openChar === "{" ? "}" : "]";
    const lastClose = trimmed.lastIndexOf(closeChar);
    if (lastClose > start) {
      return trimmed.slice(start, lastClose + 1).trim();
    }
    return trimmed;
  }

  _parseFloorplanLayoutJson(rawText, floor) {
    const dims = this._getFloorDims(floor);
    const baseW = dims.width_m;
    const baseD = dims.depth_m;
    const errRes = (error) => ({
      ok: false,
      error,
      floorWidthM: baseW,
      floorDepthM: baseD,
      frontEdge: null,
      rooms: [],
      openings: [],
      devices: [],
      hasDevicesField: false,
      furniture: [],
      hasFurnitureField: false,
      matchedAreaCount: 0,
      previews: [],
    });

    if (!String(rawText || "").trim()) {
      return errRes("Plak eerst het JSON-antwoord van ChatGPT, Gemini of Claude.");
    }

    let parsed;
    try {
      parsed = JSON.parse(this._extractFirstJsonCandidate(rawText));
    } catch {
      return errRes(
        "Kon geen geldige JSON lezen. Vraag de LLM eventueel om alleen het ```json```-blok terug te geven."
      );
    }

    const rootObj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    const rawRooms = Array.isArray(parsed)
      ? parsed
      : Array.isArray(rootObj?.rooms)
        ? rootObj.rooms
        : null;

    if (!rawRooms || rawRooms.length === 0) {
      return errRes('Geen "rooms" lijst gevonden in de JSON.');
    }

    const rawFloorW = Number(rootObj?.floor_width_m ?? rootObj?.width_m);
    const rawFloorD = Number(rootObj?.floor_depth_m ?? rootObj?.depth_m);
    const floorWidthM =
      Number.isFinite(rawFloorW) && rawFloorW >= 2 ? this._clampFloorDim(rawFloorW) : baseW;
    const floorDepthM =
      Number.isFinite(rawFloorD) && rawFloorD >= 2 ? this._clampFloorDim(rawFloorD) : baseD;
    const validFrontEdges = new Set(["top", "right", "bottom", "left"]);
    const rawFrontEdge = String(rootObj?.front_edge ?? "").trim().toLowerCase();
    const frontEdge = validFrontEdges.has(rawFrontEdge) ? rawFrontEdge : null;

    const areaById = new Map();
    const areaByName = new Map();
    for (const a of this._areas || []) {
      areaById.set(String(a.id).toLowerCase(), a);
      areaByName.set(String(a.name).trim().toLowerCase(), a);
    }

    const validTextures = new Set(["wood", "tile", "carpet", "grass"]);
    const validFurniture = new Set(["sofa", "bed", "table", "desk", "tv", "kitchen", "plant"]);
    const validRotations = new Set([0, 90, 180, 270]);
    const baseIdx = floor?.rooms?.length || 0;
    const ts = Date.now();
    const seenRoomIds = new Set();
    const rooms = [];
    const previews = [];
    let matchedAreaCount = 0;

    rawRooms.slice(0, 40).forEach((entry, idx) => {
      if (!entry || typeof entry !== "object") return;
      const rawName = String(entry.name ?? entry.area_name ?? entry.label ?? `Kamer ${idx + 1}`).trim();
      const rawAreaId = entry.area_id != null ? String(entry.area_id).trim() : "";
      const matchedArea =
        (rawAreaId ? areaById.get(rawAreaId.toLowerCase()) : undefined) ||
        areaByName.get(rawName.toLowerCase()) ||
        (rawAreaId ? areaByName.get(rawAreaId.toLowerCase()) : undefined);
      if (matchedArea) matchedAreaCount += 1;

      const rawPoints = Array.isArray(entry.points_m)
        ? entry.points_m
        : Array.isArray(entry.points)
          ? entry.points
          : null;

      let points;
      if (rawPoints && rawPoints.length >= 3) {
        const converted = [];
        const fromPointsM = Array.isArray(entry.points_m);
        for (const pt of rawPoints.slice(0, 24)) {
          if (!pt || typeof pt !== "object") continue;
          const pxM = Number(pt.x_m ?? pt.x);
          const pyM = Number(pt.y_m ?? pt.y);
          if (Number.isFinite(pxM) && Number.isFinite(pyM)) {
            const isMeter = fromPointsM || "x_m" in pt || "y_m" in pt || pxM <= floorWidthM + 0.01;
            converted.push({
              x: this._roundTwo(this._clampCoord(isMeter ? (pxM / floorWidthM) * 100 : pxM, 0, 100)),
              y: this._roundTwo(this._clampCoord(isMeter ? (pyM / floorDepthM) * 100 : pyM, 0, 100)),
            });
          }
        }
        if (converted.length >= 3) points = converted;
      }

      let bounds;
      if (points) {
        bounds = this._bboxFromPoints(points);
      } else {
        const xm = Number(entry.x_m ?? 0);
        const ym = Number(entry.y_m ?? 0);
        const wm = Number(entry.width_m ?? 3);
        const dm = Number(entry.depth_m ?? entry.height_m ?? 3);
        const xPct =
          Number.isFinite(Number(entry.x)) && entry.x_m == null
            ? this._clampCoord(Number(entry.x), 0, 94)
            : this._clampCoord(((Number.isFinite(xm) ? xm : 0) / floorWidthM) * 100, 0, 94);
        const yPct =
          Number.isFinite(Number(entry.y)) && entry.y_m == null
            ? this._clampCoord(Number(entry.y), 0, 94)
            : this._clampCoord(((Number.isFinite(ym) ? ym : 0) / floorDepthM) * 100, 0, 94);
        const wPct =
          Number.isFinite(Number(entry.width)) && entry.width_m == null
            ? this._clampCoord(Number(entry.width), 6, 100 - xPct)
            : this._clampCoord(
                ((Number.isFinite(wm) && wm > 0 ? wm : 3) / floorWidthM) * 100,
                6,
                100 - xPct
              );
        const hPct =
          Number.isFinite(Number(entry.height)) && entry.depth_m == null && entry.height_m == null
            ? this._clampCoord(Number(entry.height), 6, 100 - yPct)
            : this._clampCoord(
                ((Number.isFinite(dm) && dm > 0 ? dm : 3) / floorDepthM) * 100,
                6,
                100 - yPct
              );
        bounds = {
          x: this._roundTwo(xPct),
          y: this._roundTwo(yPct),
          width: this._roundTwo(wPct),
          height: this._roundTwo(hPct),
        };
      }

      const rawId = typeof entry.id === "string" && entry.id.trim() ? entry.id.trim() : "";
      const roomId = rawId && !seenRoomIds.has(rawId) ? rawId : `room_ai_${ts}_${idx}`;
      seenRoomIds.add(roomId);

      const rawTex = String(entry.floor_texture ?? "").trim().toLowerCase();
      const room = {
        id: roomId,
        area_id: matchedArea ? matchedArea.id : null,
        area_name: rawName || matchedArea?.name || `Kamer ${idx + 1}`,
        zone_name: entry.zone_name ? String(entry.zone_name).trim() : "",
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        color:
          typeof entry.color === "string" && /^#[0-9a-f]{3,8}$/i.test(entry.color.trim())
            ? entry.color.trim()
            : ROOM_COLORS[(baseIdx + idx) % ROOM_COLORS.length],
        locked: Boolean(entry.locked),
      };
      if (points) room.points = points;
      if (validTextures.has(rawTex)) room.floor_texture = rawTex;
      rooms.push(room);
      previews.push({
        name: room.area_name || "Kamer",
        widthM: this._roundTwo((room.width / 100) * floorWidthM),
        depthM: this._roundTwo((room.height / 100) * floorDepthM),
        isPolygon: Boolean(points),
        linkedAreaName: matchedArea ? matchedArea.name : null,
      });
    });

    if (rooms.length === 0) {
      return errRes("Geen geldige kamers aangetroffen in het JSON-antwoord.");
    }

    const seenOpeningIds = new Set();
    const openings = [];
    const rawOpenings = Array.isArray(rootObj?.openings) ? rootObj.openings : [];
    rawOpenings.slice(0, 60).forEach((op, idx) => {
      if (!op || typeof op !== "object") return;
      const kind = String(op.kind ?? "door").toLowerCase() === "window" ? "window" : "door";
      const orientation = String(op.orientation ?? "h").toLowerCase() === "v" ? "v" : "h";
      const oxM = Number(op.x_m);
      const oyM = Number(op.y_m);
      const owM = Number(op.width_m);
      const ox = Number.isFinite(oxM)
        ? this._clampCoord((oxM / floorWidthM) * 100, 0, 100)
        : this._clampCoord(Number(op.x ?? 50), 0, 100);
      const oy = Number.isFinite(oyM)
        ? this._clampCoord((oyM / floorDepthM) * 100, 0, 100)
        : this._clampCoord(Number(op.y ?? 50), 0, 100);
      const refSpan = orientation === "v" ? floorDepthM : floorWidthM;
      const ow =
        Number.isFinite(owM) && owM > 0
          ? this._clampCoord((owM / refSpan) * 100, 4, 40)
          : this._clampCoord(Number(op.width ?? 10), 4, 40);
      const containing = this._findRoomAtPoint(rooms, ox, oy);
      const rawId = typeof op.id === "string" && op.id.trim() ? op.id.trim() : "";
      const opId = rawId && !seenOpeningIds.has(rawId) ? rawId : `open_ai_${ts}_${idx}`;
      seenOpeningIds.add(opId);
      const opening = {
        id: opId,
        kind,
        orientation,
        x: this._roundTwo(ox),
        y: this._roundTwo(oy),
        width: this._roundTwo(ow),
        room_id: containing ? containing.id : null,
      };
      if (typeof op.label === "string" && op.label.trim()) opening.label = op.label.trim();
      openings.push(opening);
    });

    const hasDevicesField = Boolean(rootObj && Array.isArray(rootObj.devices));
    const seenDeviceIds = new Set();
    const devices = [];
    if (hasDevicesField) {
      rootObj.devices.slice(0, 120).forEach((dev) => {
        if (!dev || typeof dev !== "object") return;
        const entityId = typeof dev.entity_id === "string" ? dev.entity_id.trim() : "";
        if (!entityId || seenDeviceIds.has(entityId)) return;
        seenDeviceIds.add(entityId);
        const dxM = Number(dev.x_m);
        const dyM = Number(dev.y_m);
        const xPct = Number.isFinite(dxM)
          ? this._clampCoord((dxM / floorWidthM) * 100, 0, 100)
          : this._clampCoord(Number(dev.x ?? 50), 0, 100);
        const yPct = Number.isFinite(dyM)
          ? this._clampCoord((dyM / floorDepthM) * 100, 0, 100)
          : this._clampCoord(Number(dev.y ?? 50), 0, 100);
        const containing = this._findRoomAtPoint(rooms, xPct, yPct);
        devices.push({
          entity_id: entityId,
          x: this._roundTwo(xPct),
          y: this._roundTwo(yPct),
          room_id: containing ? containing.id : null,
        });
      });
    }

    const hasFurnitureField = Boolean(rootObj && Array.isArray(rootObj.furniture));
    const seenFurnIds = new Set();
    const furniture = [];
    if (hasFurnitureField) {
      rootObj.furniture.slice(0, 60).forEach((f, idx) => {
        if (!f || typeof f !== "object") return;
        const rawKind = String(f.kind ?? "table").trim().toLowerCase();
        const kind = validFurniture.has(rawKind) ? rawKind : "table";
        const fxM = Number(f.x_m);
        const fyM = Number(f.y_m);
        const fwM = Number(f.width_m);
        const fdM = Number(f.depth_m ?? f.height_m);
        const xPct = Number.isFinite(fxM)
          ? this._clampCoord((fxM / floorWidthM) * 100, 0, 96)
          : this._clampCoord(Number(f.x ?? 10), 0, 96);
        const yPct = Number.isFinite(fyM)
          ? this._clampCoord((fyM / floorDepthM) * 100, 0, 96)
          : this._clampCoord(Number(f.y ?? 10), 0, 96);
        const wPct =
          Number.isFinite(fwM) && fwM > 0
            ? this._clampCoord((fwM / floorWidthM) * 100, 2, 100 - xPct)
            : this._clampCoord(Number(f.width ?? 12), 2, 100 - xPct);
        const hPct =
          Number.isFinite(fdM) && fdM > 0
            ? this._clampCoord((fdM / floorDepthM) * 100, 2, 100 - yPct)
            : this._clampCoord(Number(f.height ?? 10), 2, 100 - yPct);
        const rawRot = Number(f.rotation ?? 0);
        const rotation = validRotations.has(rawRot) ? rawRot : 0;
        const rawId = typeof f.id === "string" && f.id.trim() ? f.id.trim() : "";
        const fId = rawId && !seenFurnIds.has(rawId) ? rawId : `furn_ai_${ts}_${idx}`;
        seenFurnIds.add(fId);
        const containing = this._findRoomAtPoint(rooms, xPct + wPct / 2, yPct + hPct / 2);
        const item = {
          id: fId,
          kind,
          x: this._roundTwo(xPct),
          y: this._roundTwo(yPct),
          width: this._roundTwo(wPct),
          height: this._roundTwo(hPct),
          rotation,
          room_id: containing ? containing.id : null,
        };
        if (typeof f.label === "string" && f.label.trim()) item.label = f.label.trim();
        furniture.push(item);
      });
    }

    return {
      ok: true,
      error: null,
      floorWidthM,
      floorDepthM,
      frontEdge,
      rooms,
      openings,
      devices,
      hasDevicesField,
      furniture,
      hasFurnitureField,
      matchedAreaCount,
      previews,
    };
  }

  _applyAiFloorplanLayout() {
    const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
    if (!floor) return;
    const parsed = this._parseFloorplanLayoutJson(this._fpAiJsonInput, floor);
    if (!parsed.ok) return;

    this._pushFpHistory();
    const replace = this._fpAiApplyMode === "replace";
    floor.width_m = parsed.floorWidthM;
    floor.depth_m = parsed.floorDepthM;
    if (parsed.frontEdge) floor.front_edge = parsed.frontEdge;
    floor.rooms = replace ? parsed.rooms : [...(floor.rooms || []), ...parsed.rooms];
    floor.openings = replace
      ? parsed.openings
      : [...(floor.openings || []), ...parsed.openings];
    let nextDevices = floor.devices || [];
    if (parsed.hasDevicesField) {
      if (replace) {
        nextDevices = parsed.devices;
      } else {
        const byId = new Map(nextDevices.map((d) => [d.entity_id, d]));
        for (const dev of parsed.devices) byId.set(dev.entity_id, dev);
        nextDevices = Array.from(byId.values());
      }
    }
    floor.devices = nextDevices.map((dev) => {
      const rm = this._findRoomAtPoint(floor.rooms, dev.x, dev.y);
      return { ...dev, room_id: rm ? rm.id : null };
    });
    if (parsed.hasFurnitureField) {
      floor.furniture = replace
        ? parsed.furniture
        : [...(floor.furniture || []), ...parsed.furniture];
    }

    this._selectedRoomId = parsed.rooms[0]?.id || null;
    this._selectedDeviceId = null;
    this._editorMode = "rooms";
    this._fpAiModalOpen = false;
    this._fpAiJsonInput = "";
    this._fpAiCopied = false;
    this._markFpDirty();
    this._outputDirty = false;
    this._rebuildOutput();
    if (!this._fpFullscreen) {
      this._statusMessage = `${parsed.rooms.length} kamer(s) geïmporteerd${parsed.matchedAreaCount > 0 ? ` (${parsed.matchedAreaCount} HA-ruimte(s) gekoppeld)` : ""}.`;
    }
    this._render();
  }

  async _saveFloorplans(options = {}) {
    if (!this._hass) return;
    const silent = Boolean(options && options.silent);
    if (this._fpAutoSaveTimer) {
      clearTimeout(this._fpAutoSaveTimer);
      this._fpAutoSaveTimer = null;
    }
    const saveRev = this._fpRevision;
    this._savingFloorplans = true;
    this._fpSaveState = "saving";
    if (silent) {
      this._updateFpSaveStatusDom();
    } else {
      this._render();
    }
    try {
      const res = await this._hass.callWS({
        type: "homecontext/save_floorplans",
        floorplans: this._floorplans,
      });
      if (this._fpRevision === saveRev) {
        if (Array.isArray(res.floorplans) && !this._isFpDragging) {
          this._floorplans = res.floorplans;
        }
        this._floorplansDirty = false;
        this._fpSaveState = "saved";
      } else {
        this._floorplansDirty = true;
        this._fpSaveState = "dirty";
      }
      if (!silent) {
        this._statusMessage = `2D Plattegronden opgeslagen (${res.floorplans_count} verdiepingen, ${res.placed_devices_count} geplaatste apparaten).`;
      }
      this._outputDirty = false;
      this._rebuildOutput();
    } catch (err) {
      console.error("Failed saving floorplans:", err);
      this._fpSaveState = "error";
      if (!silent) {
        this._statusMessage = "Opslaan van plattegronden mislukt.";
      }
    } finally {
      this._savingFloorplans = false;
      if (silent) {
        this._updateFpSaveStatusDom();
        if (this._fpRevision !== saveRev && !this._isFpDragging) {
          this._markFpDirty(800);
        }
      } else {
        this._render();
      }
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
    this._markFpDirty();
    this._render();
  }

  _addRoomToActiveFloor(preset = "rect") {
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
      width: 32,
      height: 30,
      color: ROOM_COLORS[floor.rooms.length % ROOM_COLORS.length],
      locked: false,
    };
    const presetPts = this._buildRoomShapePreset(newRoom, preset);
    if (presetPts) {
      newRoom.points = presetPts;
    }
    floor.rooms = [...floor.rooms, newRoom];
    this._selectedRoomId = roomId;
    this._selectedDeviceId = null;
    this._fpEditVerticesRoomId = null;
    this._fpSelectedVertexIdx = null;
    this._fpSidebarTab = "inspect";
    this._fpRoomPresetModalOpen = false;
    this._editorMode = "rooms";
    this._markFpDirty();
    this._render();
  }

  _placeDeviceOnActiveFloor(entityId, x, y) {
    const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
    if (!floor || !entityId) return;
    this._pushFpHistory();
    const cx = this._clampCoord(x, 0, 100);
    const cy = this._clampCoord(y, 0, 100);

    for (const f of this._floorplans) {
      f.devices = (f.devices || []).filter((d) => d.entity_id !== entityId);
    }
    const containingRoom = this._findRoomAtPoint(floor.rooms || [], cx, cy);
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
    this._markFpDirty();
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
              areaName: dash.title,
              visual: this._getDeviceDomainVisual(key, "dashboard_view"),
              friendlyState: `${view.cards_count} kaarten`,
              tags: [dash.mode === "yaml" ? "YAML" : "UI-weergave"],
              aiDescription: null,
              technicalId: `${dash.url_path}/${view.path}`,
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
        const pres = this._getCardPresentation(e);
        return {
          key: e.entity_id,
          kind: ["automation", "script", "scene"].includes(e.domain) ? e.domain : "entity",
          itemId: e.entity_id,
          name: e.name,
          areaName: e.area_name || "",
          visual: pres.visual,
          friendlyState: pres.friendlyState,
          tags: pres.tags,
          aiDescription: pres.aiDescription,
          technicalId: e.entity_id,
          spatialBadge: sp
            ? `${sp.floor_name}${sp.zone_name ? ` (${sp.zone_name})` : ""} · ${sp.x_m.toFixed(1)}×${sp.y_m.toFixed(1)}m`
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
      const doorsCnt = (floor.openings || []).filter((o) => o.kind === "door").length;
      const winCnt = (floor.openings || []).filter((o) => o.kind === "window").length;
      const opParts = [];
      if (doorsCnt > 0) opParts.push(`${doorsCnt} deur${doorsCnt === 1 ? "" : "en"}`);
      if (winCnt > 0) opParts.push(`${winCnt} ra${winCnt === 1 ? "am" : "men"}`);
      const opPart = opParts.length > 0 ? ` | openingen: ${opParts.join(", ")}` : "";
      const furnItems = floor.furniture || [];
      const furnPart =
        furnItems.length > 0
          ? ` | inrichting: ${furnItems
              .slice(0, 16)
              .map((f) => {
                const name = (f.label && String(f.label).trim()) || this._getFurnitureDefaultLabel(f.kind);
                const rm =
                  (floor.rooms || []).find((r) => r.id === f.room_id) ||
                  this._findRoomAtPoint(floor.rooms || [], f.x + f.width / 2, f.y + f.height / 2);
                const wM = ((f.width / 100) * dims.width_m).toFixed(1);
                const hM = ((f.height / 100) * dims.depth_m).toFixed(1);
                return `${name}${rm ? ` (${rm.area_name || rm.area_id || "kamer"}, ${wM}×${hM}m)` : ` (${wM}×${hM}m)`}`;
              })
              .join(", ")}`
          : "";
      spatialFloorLines.push(
        `- Verdieping "${floor.name}" (${dims.width_m}m × ${dims.depth_m}m, ${FRONT_EDGE_LABELS[floor.front_edge] || "Onderzijde = Voorzijde"})${zonePart}${opPart}${furnPart}`
      );
    }
    if (spatialFloorLines.length > 0) {
      sections.push(
        `\n## Ruimtelijke Indeling (2D Plattegrond, schaal X/Y: 0–100)\n${spatialFloorLines.join("\n")}`
      );
    }

    const entityLines = [];
    const yamlBlocks = [];

    const activeSlice = this._getActiveDashboardSlice();
    for (const key of this._selectedIds) {
      if (key.startsWith("dashboard:")) {
        const cached = this._yamlCache.get(key);
        if (activeSlice && key === this._taskTemplate.dashboardViewKey) {
          yamlBlocks.push(
            `### Dashboard Kaart/Sectie (${key} — ${activeSlice.label})\n\`\`\`yaml\n${activeSlice.yaml}\n\`\`\``
          );
        } else {
          yamlBlocks.push(
            `### Dashboard View (${key})\n\`\`\`yaml\n${cached?.yaml || "# Laden..."}\n\`\`\``
          );
        }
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
        let traceLine = "";
        if (
          this._selectedPreset === "debug_issue" &&
          this._taskTemplate.includeTrace &&
          ent.domain === "automation"
        ) {
          const tr = this._traceCache.get(ent.entity_id);
          if (tr) {
            const parts = [
              tr.timestamp ? `tijd=${tr.timestamp}` : null,
              tr.state ? `status=${tr.state}` : null,
              tr.trigger ? `trigger="${tr.trigger}"` : null,
              tr.error ? `fout="${tr.error}"` : null,
            ].filter(Boolean);
            if (parts.length > 0) traceLine = `Laatste trace: ${parts.join(" | ")}\n`;
          }
        }
        yamlBlocks.push(
          `### ${ent.domain.toUpperCase()}: ${ent.name} (${ent.entity_id})\n${descLine}${traceLine}\`\`\`yaml\n${cached?.yaml || "# Laden..."}\n\`\`\``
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
    this._manageDir = "fwd";
    this._manageStep = 2;
    this._runTransition(() => this._render());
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
      this._statusMessage = `${res.saved_count} samenvatting(en) opgeslagen en direct zichtbaar in Context Studio.`;
      this._outputDirty = false;
      this._rebuildOutput();
      this._manageDir = "fwd";
      this._manageStep = 4;
      this._runTransition(() => this._render());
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

  async _copyTextGuaranteed(text) {
    if (!text) return false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  _openExternalAiUrl(url) {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async _readClipboardSafe() {
    if (!navigator.clipboard?.readText) {
      return {
        ok: false,
        text: "",
        error: "Je browser staat automatisch lezen van het klembord niet toe. Plak het antwoord handmatig hieronder.",
      };
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        return {
          ok: false,
          text: "",
          error: "Je klembord is nog leeg. Kopieer eerst het codeblok uit Gemini, ChatGPT of Claude.",
        };
      }
      return { ok: true, text };
    } catch {
      return {
        ok: false,
        text: "",
        error: "Geen toestemming om het klembord te lezen. Plak het antwoord handmatig hieronder.",
      };
    }
  }

  _extractCodeBlock(raw) {
    const trimmed = String(raw || "").trim();
    const match = trimmed.match(/```([a-zA-Z0-9_-]*)\s*\n?([\s\S]*?)```/);
    if (match) {
      return {
        content: match[2].trim(),
        language: match[1] ? match[1].toLowerCase() : null,
        wasFenced: true,
      };
    }
    return { content: trimmed, language: null, wasFenced: false };
  }

  _ensureCodeBlockNote(prompt, format) {
    const trimmed = String(prompt || "").trim();
    if (!trimmed) return "";
    if (format === "json" && /```json/i.test(trimmed)) return trimmed;
    if (format === "yaml" && /```yaml/i.test(trimmed)) return trimmed;
    const note =
      format === "json"
        ? "\n\nAntwoordformaat: zet de volledige uitkomst in één apart ```json codeblok zonder extra tekst ervoor of erna, zodat ik het in één klik kan kopiëren."
        : "\n\nAntwoordformaat: zet de volledige YAML in één apart ```yaml codeblok, zodat ik het in één klik kan kopiëren.";
    return `${trimmed}${note}`;
  }

  _isContextBuildable(entity) {
    if (!entity || this._isNoiseEntity(entity)) return false;
    const allowed = new Set([
      "light", "switch", "climate", "cover", "fan", "media_player", "lock", "vacuum",
      "sensor", "binary_sensor",
      "automation", "script", "scene",
    ]);
    return allowed.has(entity.domain);
  }

  _computeContextCoverage() {
    const devDomains = new Set(["light", "switch", "climate", "cover", "fan", "media_player", "lock", "vacuum", "sensor", "binary_sensor"]);
    const logicDomains = new Set(["automation", "script", "scene"]);
    const buildable = (this._entities || []).filter((e) => this._isContextBuildable(e));
    const done = buildable.filter((e) => Boolean((this._descriptions[e.entity_id] || "").trim())).length;
    const devices = buildable.filter((e) => devDomains.has(e.domain));
    const devicesDone = devices.filter((e) => Boolean((this._descriptions[e.entity_id] || "").trim())).length;
    const logic = buildable.filter((e) => logicDomains.has(e.domain));
    const logicDone = logic.filter((e) => Boolean((this._descriptions[e.entity_id] || "").trim())).length;
    const roomsCount = (this._floorplans || []).reduce((sum, f) => sum + (f.rooms || []).length, 0);
    const total = buildable.length;
    return {
      total,
      done,
      missing: Math.max(0, total - done),
      percent: total === 0 ? 100 : Math.round((done / total) * 100),
      devicesTotal: devices.length,
      devicesDone,
      logicTotal: logic.length,
      logicDone,
      roomsCount,
    };
  }

  _getGwContextCandidates() {
    const devDomains = new Set(["light", "switch", "climate", "cover", "fan", "media_player", "lock", "vacuum"]);
    const sensorDomains = new Set(["sensor", "binary_sensor"]);
    let pool = (this._entities || []).filter((e) => this._isContextBuildable(e));
    const cat = this._gwContextCat || "all_missing";
    if (cat === "devices") pool = pool.filter((e) => devDomains.has(e.domain));
    else if (cat === "sensors") pool = pool.filter((e) => sensorDomains.has(e.domain));
    else if (cat === "automations") pool = pool.filter((e) => e.domain === "automation");
    else if (cat === "scripts") pool = pool.filter((e) => e.domain === "script");
    else if (cat === "scenes") pool = pool.filter((e) => e.domain === "scene");
    if (this._feedbackOnlyMissing) {
      pool = pool.filter((e) => !((this._descriptions[e.entity_id] || "").trim()));
    }
    return pool;
  }

  _getGwCatalogItems() {
    const list = [];
    for (const ent of this._entities || []) {
      if (!this._isContextBuildable(ent)) continue;
      list.push({
        id: ent.entity_id,
        name: ent.name || ent.entity_id,
        domain: ent.domain,
        area: ent.area_name || "Onbekend",
        desc: (this._descriptions[ent.entity_id] || ent.enriched_description || "").trim(),
      });
    }
    for (const dash of this._dashboards || []) {
      for (const view of dash.views || []) {
        list.push({
          id: `dashboard:${dash.url_path}:${view.path}`,
          name: `${dash.title} / ${view.title}`,
          domain: "dashboard_view",
          area: "Dashboard",
          desc: "",
        });
      }
    }
    return list;
  }

  _buildGwContextPrompt(batch) {
    if (!batch || batch.length === 0) return "";
    const logicDomains = new Set(["automation", "script", "scene"]);
    const spatialMap = this._buildDeviceSpatialMap ? this._buildDeviceSpatialMap() : {};
    const blocks = batch.map((item) => {
      const note = this._gwUserNotes[item.entity_id] || {};
      const spatial = spatialMap[item.entity_id];
      const areaLabel = (note.area || "").trim() || spatial?.area_name || item.area_name || "Onbekend";
      const currentDesc = (this._descriptions[item.entity_id] || "").trim();
      const lines = [
        `### ${item.entity_id} — ${item.name || item.entity_id} (${item.domain})`,
        `- Kamer/plek: ${areaLabel}`,
      ];
      if (spatial?.floor_name) lines.push(`- Verdieping: ${spatial.floor_name}`);
      if ((note.role || "").trim()) lines.push(`- Antwoord van gebruiker (functie/doel): "${note.role.trim()}"`);
      if (currentDesc) lines.push(`- Huidige uitleg: "${currentDesc}"`);
      if (logicDomains.has(item.domain)) {
        const cached = this._yamlCache?.get(item.entity_id);
        const yaml = cached?.yaml || `entity_id: ${item.entity_id}\nstate: ${item.state || "onbekend"}`;
        lines.push(`\`\`\`yaml\n${yaml}\n\`\`\``);
      } else {
        lines.push(`- Huidige staat: ${item.state || "onbekend"}`);
      }
      return lines.join("\n");
    });
    const exampleId = batch[0].entity_id;
    return [
      "Je helpt me een heldere Home Context-bibliotheek op te bouwen voor mijn Home Assistant-woning.",
      "Schrijf voor elk onderdeel hieronder één beknopte, duidelijke Nederlandse beschrijving (max. 140 tekens) waarin staat wat het is, waar het staat en waarvoor het dient. Verwerk de antwoorden van de gebruiker als die er staan.",
      "",
      "BELANGRIJK: Antwoord UITSLUITEND met één geldig JSON-object in één apart ```json codeblok (zonder extra tekst ervoor of erna), zodat ik het in één klik kan kopiëren:",
      "```json",
      "{",
      `  "${exampleId}": "Korte uitleg van plek, functie en doel"`,
      "}",
      "```",
      "",
      `Onderdelen om van context te voorzien (${batch.length} stuks):`,
      "",
      blocks.join("\n\n"),
    ].join("\n");
  }

  _buildGwRound1Prompt(goalTitle) {
    const catalog = this._getGwCatalogItems();
    const lines = catalog.map((item) => {
      const parts = [`- ${item.id} | ${item.name} | type:${item.domain} | kamer:${item.area}`];
      if (item.desc) parts.push(`uitleg:"${item.desc.replace(/\s+/g, " ").slice(0, 140)}"`);
      return parts.join(" | ");
    });
    const cleanIdea = (this._gwWish || "").trim() || "Kies de meest logische lampen, sensoren, scenes of automations voor deze taak.";
    return [
      "Je bent een slimme voorselectie-assistent voor HomeContext (Home Assistant).",
      "Ronde 1 van 2: bepaal op basis van de globale wens en de catalogus hieronder WELKE exacte onderdelen (entity_id of dashboard:...) nodig zijn om deze taak goed uit te voeren.",
      "Schrijf nog GEEN YAML. Kies alleen IDs die letterlijk in de catalogus staan en wees ruim genoeg maar zonder onnodige ruis.",
      "",
      `Taaktype: ${goalTitle}`,
      `Globale wens van de gebruiker: "${cleanIdea}"`,
      "",
      "BELANGRIJK: Antwoord UITSLUITEND met één geldig JSON-object in één apart ```json codeblok (zonder extra tekst ervoor of erna), zodat ik het in één klik kan kopiëren:",
      "```json",
      "{",
      '  "selected_ids": ["light.voorbeeld", "scene.voorbeeld"],',
      '  "summary": "Korte Nederlandse uitleg waarom je deze onderdelen kiest.",',
      '  "missing_context": ["Optionele vraag of ontbrekende info die je nog wilt weten"]',
      "}",
      "```",
      "",
      `Beschikbare onderdelen in dit huis (${lines.length} stuks):`,
      lines.join("\n"),
    ].join("\n");
  }

  _parseGwSmartSelection(rawText) {
    const trimmed = (rawText || "").trim();
    if (!trimmed) {
      return { ok: false, error: "Plak eerst het JSON-antwoord uit Gemini, ChatGPT of Claude.", selectedIds: [], summary: "", missingContext: [], unknownIds: [] };
    }
    const ext = this._extractCodeBlock(trimmed);
    let parsed;
    try {
      parsed = JSON.parse(ext.content);
    } catch {
      return { ok: false, error: "Geen geldige JSON herkend. Kopieer het ```json codeblok van de AI.", selectedIds: [], summary: "", missingContext: [], unknownIds: [] };
    }
    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object"
        ? parsed.selected_ids || parsed.selectedIds || parsed.entity_ids || parsed.entities
        : null;
    if (!Array.isArray(rawList)) {
      return { ok: false, error: 'Geen "selected_ids" lijst gevonden in de JSON.', selectedIds: [], summary: "", missingContext: [], unknownIds: [] };
    }
    const known = new Set(this._getGwCatalogItems().map((i) => i.id));
    const selectedIds = [];
    const unknownIds = [];
    const seen = new Set();
    for (const item of rawList) {
      const id = typeof item === "string" ? item.trim() : "";
      if (!id || seen.has(id)) continue;
      seen.add(id);
      if (known.size > 0 && !known.has(id)) {
        unknownIds.push(id);
        continue;
      }
      selectedIds.push(id);
    }
    const summary = parsed && typeof parsed === "object" && typeof parsed.summary === "string" ? parsed.summary.trim() : "";
    const missingContext = parsed && typeof parsed === "object" && Array.isArray(parsed.missing_context)
      ? parsed.missing_context.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim())
      : [];
    return {
      ok: selectedIds.length > 0,
      error: selectedIds.length === 0 ? (unknownIds.length > 0 ? "De AI gaf geen IDs terug die in dit huis bestaan." : 'Er stonden geen onderdelen in "selected_ids".') : null,
      selectedIds,
      summary,
      missingContext,
      unknownIds,
    };
  }

  _buildGwRound2Prompt() {
    const prevSelected = new Set(this._selectedIds);
    const prevQuestion = this._question;
    this._selectedIds = new Set(this._gwConfirmedIds);
    const parts = [];
    if (this._gwGoal === "scene") {
      parts.push("Ontwerp of pas de Home Assistant scene aan met precies de geselecteerde lampen/apparaten en scenes hieronder.");
    } else if (this._gwGoal === "debug") {
      parts.push("Analyseer waarom de geselecteerde automations/scripts niet goed werken en geef een veilige, verbeterde YAML.");
    } else if (this._gwGoal === "dashboard") {
      parts.push("Verbeter het geselecteerde dashboard-onderdeel in Lovelace YAML op basis van de geselecteerde apparaten.");
    }
    const detail = (this._gwDetailWish || this._gwWish || "").trim();
    if (detail) parts.push(detail);
    this._question = parts.join("\n\n");
    this._outputDirty = false;
    this._rebuildOutput();
    const result = this._ensureCodeBlockNote(this._outputText, "yaml");
    // Restore Studio state cleanly
    this._selectedIds = prevSelected;
    this._question = prevQuestion;
    this._outputDirty = false;
    this._rebuildOutput();
    return result;
  }

  async _prepareGuidedPrompt() {
    this._gwPreparing = true;
    this._render();
    try {
      if (this._gwGoal === "descriptions") {
        const batch = this._getGwContextCandidates().slice(0, 12);
        const logicDomains = new Set(["automation", "script", "scene"]);
        await Promise.all(
          batch
            .filter((item) => logicDomains.has(item.domain))
            .map((item) =>
              this._fetchYamlForMeta(item.entity_id, { kind: item.domain, itemId: item.entity_id })
            )
        );
        this._gwPreparedPrompt = this._buildGwContextPrompt(batch);
      } else if (this._gwGoal === "floorplan") {
        const floor =
          this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0] || null;
        this._gwPreparedPrompt = floor
          ? this._ensureCodeBlockNote(this._buildFloorplanLayoutPrompt(this._gwWish, floor), "json")
          : "";
      } else {
        const titles = { scene: "Scène ontwerpen", debug: "Probleem oplossen", dashboard: "Dashboard verbeteren", custom: "Vrije vraag" };
        this._gwPreparedPrompt = this._buildGwRound1Prompt(titles[this._gwGoal] || "Vrije vraag");
      }
    } finally {
      this._gwPreparing = false;
      this._render();
    }
  }

  _renderStartView() {
    const coverage = this._computeContextCoverage();
    const floorCount = (this._floorplans || []).length;
    const roomCount = coverage.roomsCount;
    const mappedDevices = (this._floorplans || []).reduce(
      (sum, f) => sum + (f.devices || []).length,
      0
    );

    const goals = [
      { id: "descriptions", num: "01", title: "Huiscontext opbouwen", desc: "Beschrijf lampen, apparaten, sensoren, scenes en automations met korte vragen.", format: "json", isTwoRound: false, icon: this._domainIconSvg("automation", 15) },
      { id: "floorplan", num: "02", title: "Plattegrond aanpassen", desc: "Kamers toevoegen, verplaatsen of indelen met hulp van AI.", format: "json", isTwoRound: false, icon: this._domainIconSvg("other", 15) },
      { id: "scene", num: "03", title: "Scène ontwerpen", desc: "Ronde 1 kiest de juiste lampen & scenes, ronde 2 schrijft de YAML.", format: "yaml", isTwoRound: true, preset: "scene_builder", icon: this._domainIconSvg("scene", 15) },
      { id: "debug", num: "04", title: "Probleem oplossen", desc: "Ronde 1 zoekt betrokken automations & sensoren, ronde 2 lost het op.", format: "yaml", isTwoRound: true, preset: "debug_issue", icon: this._domainIconSvg("script", 15) },
      { id: "dashboard", num: "05", title: "Dashboard verbeteren", desc: "Ronde 1 pakt de juiste view & apparaten, ronde 2 maakt de kaart strakker.", format: "yaml", isTwoRound: true, preset: "dashboard_card_edit", icon: this._domainIconSvg("other", 15) },
      { id: "custom", num: "06", title: "Vrije vraag", desc: "Ronde 1 selecteert de benodigde context, ronde 2 beantwoordt je detailvraag.", format: "yaml", isTwoRound: true, preset: "none", icon: this._domainIconSvg("light", 15) },
    ];
    const activeGoal = goals.find((g) => g.id === this._gwGoal) || goals[0];
    const isTwoRound = activeGoal.isTwoRound;
    const activeFloor =
      this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0] || null;
    const step = this._gwStep || 1;
    const dirClass = this._gwDir === "back" ? "hc-wiz-enter-back" : "hc-wiz-enter-fwd";

    const railSteps = isTwoRound
      ? [
          { num: 1, code: "01", label: "Doel" },
          { num: 2, code: "02", label: "Globaal idee" },
          { num: 3, code: "03", label: "Ronde 1 · AI" },
          { num: 4, code: "04", label: "Controle & detail" },
          { num: 5, code: "05", label: "Resultaat" },
        ]
      : [
          { num: 1, code: "01", label: "Doel" },
          { num: 2, code: "02", label: "Instellen" },
          { num: 3, code: "03", label: "Naar AI" },
          { num: 4, code: "04", label: "Resultaat" },
        ];

    const ctxCats = [
      { id: "all_missing", label: "Alles wat mist" },
      { id: "devices", label: "Lampen & apparaten" },
      { id: "sensors", label: "Sensoren" },
      { id: "automations", label: "Automations" },
      { id: "scripts", label: "Scripts" },
      { id: "scenes", label: "Scenes" },
    ];
    const ctxCandidates = this._getGwContextCandidates();
    const ctxBatch = ctxCandidates.slice(0, 12);

    const catalogItems = this._getGwCatalogItems();
    const catalogById = new Map(catalogItems.map((i) => [i.id, i]));
    const domainLabels = {
      light: "Lamp", switch: "Schakelaar", sensor: "Sensor", binary_sensor: "Sensor",
      climate: "Klimaat", cover: "Zonwering", fan: "Ventilator", media_player: "Media",
      lock: "Slot", vacuum: "Stofzuiger", automation: "Automation", script: "Script",
      scene: "Scène", dashboard_view: "Dashboard",
    };

    const currentPrompt =
      this._gwPreparedPrompt ||
      (this._gwGoal === "floorplan" && activeFloor
        ? this._ensureCodeBlockNote(this._buildFloorplanLayoutPrompt(this._gwWish, activeFloor), "json")
        : this._gwGoal === "descriptions"
          ? this._buildGwContextPrompt(ctxBatch)
          : this._buildGwRound1Prompt(activeGoal.title));
    const tokenEstimate = Math.ceil((currentPrompt || "").length / 4);
    const round2Prompt = isTwoRound && step === 4 ? this._buildGwRound2Prompt() : "";
    const round2Tokens = Math.ceil((round2Prompt || "").length / 4);

    // Extra search items for Step 4 checklist
    const chosenSet = new Set(this._gwConfirmedIds);
    const q = (this._gwExtraSearch || "").trim().toLowerCase();
    const extraMatches = catalogItems
      .filter((item) => !chosenSet.has(item.id))
      .filter((item) => !q || item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q) || item.area.toLowerCase().includes(q))
      .slice(0, q ? 12 : 8);

    // Final step previews
    let descPreview = null;
    if (this._gwGoal === "descriptions" && this._gwPasteText.trim()) {
      const ext = this._extractCodeBlock(this._gwPasteText);
      try {
        const parsed = JSON.parse(ext.content);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const entries = {};
          const known = new Set(this._entities.map((e) => e.entity_id));
          const unknown = [];
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v !== "string" || !v.trim()) continue;
            if (known.size > 0 && !known.has(k)) unknown.push(k);
            entries[k.trim()] = v.trim();
          }
          descPreview = Object.keys(entries).length > 0
            ? { ok: true, entries, unknown }
            : { ok: false, error: "Geen geldige beschrijvingen gevonden in het JSON-blok." };
        } else {
          descPreview = { ok: false, error: "Verwacht een JSON-object met entity_id en uitleg." };
        }
      } catch {
        descPreview = { ok: false, error: "Ongeldige JSON. Controleer of je het hele codeblok hebt gekopieerd." };
      }
    }

    const floorPreview =
      this._gwGoal === "floorplan" && activeFloor && this._gwPasteText.trim()
        ? this._parseFloorplanLayoutJson(this._gwPasteText, activeFloor)
        : null;

    const yamlPreview =
      isTwoRound && this._gwPasteText.trim()
        ? this._extractCodeBlock(this._gwPasteText)
        : null;

    const hasRestore =
      this._gwGoal === "descriptions"
        ? Boolean(this._gwDescSnapshot)
        : this._gwGoal === "floorplan"
          ? Boolean(this._gwFloorSnapshot)
          : false;

    const floorSuggestions = [
      "Voeg een hal toe aan de voorzijde",
      "Maak de woonkamer 1 meter breder",
      "Zet ramen langs de raamkant",
      "Voeg deuren toe tussen alle kamers",
    ];
    const taskSuggestions = {
      scene: ["De lampen in de woonkamer warmer en zachter zetten", "Filmavond met gedimde sfeerverlichting", "Helder werklicht voor overdag"],
      debug: ["Een lichtautomation gaat niet betrouwbaar af", "Lampen blijven soms aan staan in de avond", "Controleer de trigger en geef een veilige fallback"],
      dashboard: ["Overzichtelijke mobiele weergave van de woonkamer", "Strakkere knoppen voor verlichting en scenes", "Minder drukte op het hoofdscherm"],
      custom: ["Kijk welke automations elkaar kunnen tegenwerken", "Vat mijn woonkameropstelling kort samen", "Stel slimme verbeteringen voor"],
    };

    const canStep2Next =
      this._gwGoal === "descriptions"
        ? ctxBatch.length > 0
        : this._gwGoal === "floorplan"
          ? Boolean(activeFloor)
          : true;

    const isFinalStep = (!isTwoRound && step === 4) || (isTwoRound && step === 5);

    const renderLaunchPanel = (mode, tokens, caption) => `
      <div class="gw-panel">
        <div class="gw-panel-top">
          <span class="mg-list-title">${this._escapeHtml(caption)}</span>
          <span class="meta">${this._gwCopying ? "Bezig met kopiëren…" : `~${tokens.toLocaleString()} tokens · kopieert eerst volledig`}</span>
        </div>
        <div class="gw-ai-btns">
          <button type="button" class="btn-primary" data-gw-launch="gemini" data-gw-mode="${mode}" ${this._gwCopying ? "disabled" : ""}>
            ${this._gwCopying ? "Kopiëren…" : "Kopieer → Gemini ↗"}
          </button>
          <button type="button" class="btn-secondary" data-gw-launch="chatgpt" data-gw-mode="${mode}" ${this._gwCopying ? "disabled" : ""}>
            Kopieer → ChatGPT ↗
          </button>
          <button type="button" class="btn-secondary" data-gw-launch="claude" data-gw-mode="${mode}" ${this._gwCopying ? "disabled" : ""}>
            Kopieer → Claude ↗
          </button>
          <button type="button" class="btn-secondary" data-gw-launch="copy" data-gw-mode="${mode}" ${this._gwCopying ? "disabled" : ""}>
            Alleen kopiëren
          </button>
        </div>
        ${this._gwCopyStatus && !this._gwCopyStatus.ok ? `<p class="meta" style="color:#d97706;margin:0;">${this._escapeHtml(this._gwCopyStatus.message)}</p>` : ""}
        <div class="gw-disclosure">
          <button type="button" class="link-quiet" id="gwTogglePromptBtn">
            ${this._gwShowPrompt ? "▾ Verberg volledige prompt" : "▸ Bekijk volledige prompt"}
          </button>
          ${this._gwShowPrompt ? `<textarea readonly rows="8" class="mono mg-textarea" style="margin-top:8px;">${this._escapeHtml(mode === "round2" ? round2Prompt : currentPrompt)}</textarea>` : ""}
        </div>
      </div>
    `;

    return `
      <section class="gw-shell">
        <div class="gw-rail" role="navigation" aria-label="Wizard stappen">
          ${railSteps
            .map((rs, idx) => {
              const active = step === rs.num;
              const done = step > rs.num;
              return `
                <button type="button" class="gw-rail-btn ${active ? "active" : ""} ${done ? "done" : ""}" data-gw-step="${rs.num}">
                  <span class="gw-rail-num">${done ? "✓" : rs.code}</span>
                  <span>${rs.label}</span>
                </button>
                ${idx < railSteps.length - 1 ? `<span class="gw-rail-line ${step > rs.num ? "done" : ""}" aria-hidden="true"></span>` : ""}
              `;
            })
            .join("")}
        </div>

        <div class="gw-stage ${dirClass}">
          ${
            step === 1
              ? `
                <div class="gw-head">
                  <p class="gw-kicker">HomeContext · Begeleide wizard</p>
                  <h1 class="gw-title">Wat wil je vandaag doen?</h1>
                  <p class="gw-sub">Bouw eerst de context van je huis op, of laat de AI in twee korte rondes eerst de juiste lampen en scenes kiezen en daarna de YAML maken.</p>
                </div>

                ${
                  coverage.missing > 0
                    ? `<div class="gw-onboard">
                         <div class="gw-onboard-copy">
                           <div class="gw-onboard-top">
                             <span class="gw-kicker" style="margin:0;">Beste eerste stap</span>
                             <span class="meta">· Huiscontext ${coverage.percent}% opgebouwd (${coverage.done}/${coverage.total})</span>
                           </div>
                           <strong style="font-size:14px;">Vul eerst kort aan wat je lampen, apparaten, sensoren en scenes doen.</strong>
                           <span class="meta">Zo weet Gemini of ChatGPT bij elke toekomstige vraag precies welke lamp in welke kamer hangt.</span>
                           <div class="gw-progress-track"><div class="gw-progress-fill" style="width:${coverage.percent}%"></div></div>
                         </div>
                         <button type="button" class="btn-primary" id="gwJumpContextBtn">Context opbouwen →</button>
                       </div>`
                    : ""
                }

                <div class="gw-goal-grid">
                  ${goals
                    .map(
                      (g) => `
                    <button type="button" class="gw-goal-card ${this._gwGoal === g.id ? "active" : ""}" data-gw-goal="${g.id}">
                      <div class="gw-goal-top">
                        <span class="gw-goal-num">${g.num}</span>
                        <span class="gw-goal-icon">${g.icon}</span>
                      </div>
                      <div class="gw-goal-body">
                        <strong class="gw-goal-title">${this._escapeHtml(g.title)}</strong>
                        <span class="gw-goal-desc">${this._escapeHtml(g.desc)}</span>
                      </div>
                    </button>`
                    )
                    .join("")}
                </div>

                <div class="mg-footer">
                  <span class="meta">Apparaten ${coverage.devicesDone}/${coverage.devicesTotal} · Logica ${coverage.logicDone}/${coverage.logicTotal} · ${roomCount} kamers · ${mappedDevices} op kaart</span>
                  <button type="button" class="btn-primary" data-gw-next="2">Volgende →</button>
                </div>
              `
              : step === 2
                ? `
                <div class="gw-head">
                  <p class="gw-kicker">${activeGoal.num} · ${this._escapeHtml(activeGoal.title)}</p>
                  <h1 class="gw-title">${
                    this._gwGoal === "descriptions"
                      ? "Geef je huis context."
                      : this._gwGoal === "floorplan"
                        ? "Welke plattegrond pas je aan?"
                        : "Beschrijf globaal wat je wilt."
                  }</h1>
                  <p class="gw-sub">${
                    this._gwGoal === "descriptions"
                      ? "Kies een groep en vul optioneel kort per item in waar het staat en wat het doet. De AI maakt er daarna nette, vaste beschrijvingen van."
                      : this._gwGoal === "floorplan"
                        ? "Je volledige huidige plattegrond gaat automatisch mee als context in meters."
                        : "Je hoeft nog niets aan te vinken: in ronde 1 kiest de AI automatisch welke lampen, scenes en automations nodig zijn."
                  }</p>
                </div>

                ${
                  this._gwGoal === "descriptions"
                    ? `
                      <div class="gw-panel">
                        <div class="gw-cat-grid">
                          ${ctxCats
                            .map((cat) => `<button type="button" class="mg-cat-card ${this._gwContextCat === cat.id ? "active" : ""}" data-gw-ctxcat="${cat.id}"><span class="mg-cat-title">${cat.label}</span></button>`)
                            .join("")}
                        </div>
                        <label class="mg-switch-row mg-border-y">
                          <div>
                            <div style="font-size:13.5px;font-weight:500;">Alleen onderdelen zonder uitleg</div>
                            <div class="meta">${ctxCandidates.length === 0 ? "Alles in deze groep heeft al een beschrijving." : `Batch van ${ctxBatch.length} uit ${ctxCandidates.length} onderdelen`}</div>
                          </div>
                          <input type="checkbox" class="mg-switch-input" id="gwOnlyMissing" ${this._feedbackOnlyMissing ? "checked" : ""} />
                          <span class="mg-switch-track" aria-hidden="true"><span class="mg-switch-thumb"></span></span>
                        </label>
                      </div>

                      ${
                        ctxBatch.length > 0
                          ? `<div class="gw-panel">
                               <div class="gw-panel-top">
                                 <div>
                                   <strong class="mg-list-title">Korte vragenlijst (optioneel)</strong>
                                   <div class="meta">Vul kort in waar een lamp of apparaat voor dient. Leeg laten mag ook: de AI doet dan een voorstel.</div>
                                 </div>
                                 <button type="button" class="link-quiet" id="gwToggleQBtn">${this._gwShowQuestionnaire ? "Inklappen" : "Uitklappen"}</button>
                               </div>
                               ${
                                 this._gwShowQuestionnaire
                                   ? `<div class="gw-q-list">
                                        ${ctxBatch
                                          .map((item) => {
                                            const note = this._gwUserNotes[item.entity_id] || {};
                                            return `
                                              <div class="gw-q-row">
                                                <div class="gw-q-meta">
                                                  <strong>${this._escapeHtml(item.name || item.entity_id)}</strong>
                                                  <span class="meta mono">${this._escapeHtml(domainLabels[item.domain] || item.domain)} · ${this._escapeHtml(item.entity_id)}</span>
                                                </div>
                                                <input type="text" class="hc-input" data-gw-note-area="${this._escapeHtml(item.entity_id)}" value="${this._escapeHtml(note.area || "")}" placeholder="${this._escapeHtml(item.area_name || "Kamer / plek…")}" />
                                                <input type="text" class="hc-input" data-gw-note-role="${this._escapeHtml(item.entity_id)}" value="${this._escapeHtml(note.role || "")}" placeholder="Wat doet dit / waarvoor dient het?" />
                                              </div>`;
                                          })
                                          .join("")}
                                      </div>`
                                   : ""
                               }
                             </div>`
                          : ""
                      }
                    `
                    : this._gwGoal === "floorplan"
                      ? !activeFloor
                        ? `<div class="mg-dashed-box">
                             <p class="mg-empty-inline">Je hebt nog geen verdieping aangemaakt.</p>
                             <button type="button" class="btn-secondary" data-start-action="floorplan:1">Open 2D Plattegrond →</button>
                           </div>`
                        : `<div class="gw-form-stack">
                             <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
                               <label for="gwFloorSelect" style="font-size:13.5px;font-weight:500;">Verdieping</label>
                               <select id="gwFloorSelect" class="hc-select" style="min-width:220px;">
                                 ${this._floorplans
                                   .map((fl) => `<option value="${this._escapeHtml(fl.id)}" ${fl.id === activeFloor.id ? "selected" : ""}>${this._escapeHtml(fl.name)} (${fl.rooms?.length || 0} kamers)</option>`)
                                   .join("")}
                               </select>
                             </div>
                             <div class="gw-chip-row">
                               ${floorSuggestions.map((s) => `<button type="button" class="gw-sug-chip" data-gw-sug="${this._escapeHtml(s)}">+ ${this._escapeHtml(s)}</button>`).join("")}
                             </div>
                             <textarea id="gwWishInput" class="mg-textarea" rows="4" placeholder='Bijv. "Maak de keuken 1 meter breder en voeg een deur toe tussen hal en woonkamer."'>${this._escapeHtml(this._gwWish)}</textarea>
                           </div>`
                      : `<div class="gw-form-stack">
                           <div class="gw-chip-row">
                             ${(taskSuggestions[this._gwGoal] || taskSuggestions.custom)
                               .map((s) => `<button type="button" class="gw-sug-chip" data-gw-sug="${this._escapeHtml(s)}">+ ${this._escapeHtml(s)}</button>`)
                               .join("")}
                           </div>
                           <textarea id="gwWishInput" class="mg-textarea" rows="4" placeholder="Bijv. De lampen in de woonkamer veranderen voor filmavond...">${this._escapeHtml(this._gwWish)}</textarea>
                           <div class="mg-border-y" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:12px 0;">
                             <span class="meta">Catalogus voor ronde 1: ${catalogItems.length} onderdelen (${coverage.done} met uitleg)</span>
                             ${this._selectedIds.size > 0 ? `<button type="button" class="start-inline-link" id="gwUseStudioBtn">Sla ronde 1 over (${this._selectedIds.size} uit Studio) →</button>` : ""}
                           </div>
                         </div>`
                }

                <div class="mg-footer">
                  <button type="button" class="link-quiet" data-gw-step="1">← Terug</button>
                  <button type="button" class="btn-primary" id="gwToStep3Btn" ${!canStep2Next || this._gwPreparing ? "disabled" : ""}>
                    ${this._gwPreparing ? "Voorbereiden…" : "Volgende →"}
                  </button>
                </div>
              `
                : step === 3
                  ? `
                <div class="gw-head">
                  <p class="gw-kicker">${isTwoRound ? `Ronde 1 van 2 · ${this._escapeHtml(activeGoal.title)}` : `${activeGoal.num} · ${this._escapeHtml(activeGoal.title)}`}</p>
                  <h1 class="gw-title">${isTwoRound ? "Laat de AI eerst de juiste onderdelen kiezen." : "Kopieer en open je AI."}</h1>
                  <p class="gw-sub">${
                    isTwoRound
                      ? "We sturen je volledige overzicht mee (inclusief kamers en uitleg). De AI geeft een JSON-selectie terug die je in stap 04 eerst controleert."
                      : "De prompt wordt eerst volledig gekopieerd. Daarna opent de gekozen AI en springt deze wizard direct naar stap 04."
                  }</p>
                </div>

                ${renderLaunchPanel("round1", tokenEstimate, isTwoRound ? "Ronde 1 · Voorselectie" : "Kopieer & open AI")}

                <div class="mg-footer">
                  <button type="button" class="link-quiet" data-gw-step="2">← Terug</button>
                  <button type="button" class="link-quiet" data-gw-step="4">${isTwoRound ? "Ik heb de AI-selectie al →" : "Ik heb al een antwoord →"}</button>
                </div>
              `
                  : step === 4 && isTwoRound
                    ? `
                <div class="gw-head">
                  <p class="gw-kicker">04 · Selectie controleren &amp; detailvraag</p>
                  <h1 class="gw-title">Kloppen deze onderdelen?</h1>
                  <p class="gw-sub">Plak eerst het JSON-antwoord uit ronde 1. Pas de vinkjes gerust aan, schrijf nu precies wat je gedaan wilt hebben en verstuur ronde 2 met alle context.</p>
                </div>

                ${
                  this._gwCopyStatus?.ok
                    ? `<p class="meta" style="color:#059669;margin:0;">${this._escapeHtml(this._gwCopyStatus.message)} ${
                        this._gwCopyStatus.targetUrl
                          ? `<a href="${this._escapeHtml(this._gwCopyStatus.targetUrl)}" target="_blank" rel="noopener noreferrer" style="color:inherit;font-weight:600;">Opnieuw openen ↗</a>`
                          : ""
                      }</p>`
                    : ""
                }

                <div class="gw-panel">
                  <div class="gw-panel-top">
                    <div class="gw-ai-btns" style="gap:8px;">
                      <button type="button" class="btn-primary" id="gwPasteSelBtn">Plak AI-selectie uit klembord</button>
                      <button type="button" class="btn-secondary" id="gwRestoreSelBtn" ${this._gwSelectionSnapshot ? "" : "disabled"}>Herstel vorige</button>
                    </div>
                    <button type="button" class="link-quiet" id="gwToggleSelManualBtn">${this._gwShowSelectionManual ? "Verberg tekstveld" : "Handmatig plakken"}</button>
                  </div>

                  ${
                    this._gwShowSelectionManual
                      ? `<div style="display:flex;flex-direction:column;gap:8px;">
                           <textarea id="gwSelManualArea" class="mono mg-textarea" rows="4" placeholder='{"selected_ids": ["light.woonkamer_bank"], "summary": "..."}'>${this._escapeHtml(this._gwSelectionPasteText)}</textarea>
                           <div><button type="button" class="btn-secondary" id="gwApplySelManualBtn">Selectie inlezen</button></div>
                         </div>`
                      : ""
                  }

                  ${this._gwSelectionError ? `<p class="meta" style="color:#dc2626;margin:0;">${this._escapeHtml(this._gwSelectionError)}</p>` : ""}
                  ${this._gwVerifiedMsg ? `<p class="meta" style="color:#059669;font-weight:600;margin:0;">✓ ${this._escapeHtml(this._gwVerifiedMsg)}</p>` : ""}
                  ${this._gwAiSummary ? `<div class="gw-note-box"><strong>Reden van de AI:</strong> ${this._escapeHtml(this._gwAiSummary)}</div>` : ""}
                  ${
                    this._gwAiMissing.length > 0
                      ? `<div class="gw-note-box gw-note-warn">
                           <strong>De AI mist mogelijk nog context:</strong>
                           <ul style="margin:4px 0 6px;padding-left:18px;">${this._gwAiMissing.map((m) => `<li>${this._escapeHtml(m)}</li>`).join("")}</ul>
                           <button type="button" class="start-inline-link" id="gwJumpContextFromWarnBtn">Direct huiscontext aanvullen →</button>
                         </div>`
                      : ""
                  }
                  ${this._gwAiUnknown.length > 0 ? `<p class="meta" style="color:#d97706;margin:0;">Onbekende IDs genegeerd: ${this._escapeHtml(this._gwAiUnknown.join(", "))}</p>` : ""}

                  <div style="border-top:1px solid var(--hc-border);padding-top:12px;display:flex;flex-direction:column;gap:8px;">
                    <div class="gw-panel-top">
                      <span class="mg-list-title">Geselecteerde onderdelen (${this._gwConfirmedIds.length})</span>
                      ${this._gwConfirmedIds.length > 0 ? `<button type="button" class="link-quiet" id="gwClearSelBtn">Alles uitvinken</button>` : ""}
                    </div>
                    ${
                      this._gwConfirmedIds.length === 0
                        ? `<p class="meta" style="margin:0;">Nog niets aangevinkt. Plak de AI-selectie hierboven of voeg hieronder handmatig onderdelen toe.</p>`
                        : `<div class="gw-check-list">
                             ${this._gwConfirmedIds
                               .map((id) => {
                                 const item = catalogById.get(id);
                                 if (!item) return "";
                                 return `
                                   <label class="gw-check-row">
                                     <input type="checkbox" checked data-gw-toggle-id="${this._escapeHtml(id)}" />
                                     <div class="gw-q-meta" style="flex:1;">
                                       <strong>${this._escapeHtml(item.name)} <span class="meta" style="font-weight:400;">· ${this._escapeHtml(domainLabels[item.domain] || item.domain)} · ${this._escapeHtml(item.area)}</span></strong>
                                       ${item.desc ? `<span class="meta">${this._escapeHtml(item.desc)}</span>` : ""}
                                     </div>
                                   </label>`;
                               })
                               .join("")}
                           </div>`
                    }
                    <input type="text" id="gwExtraSearchInput" class="hc-input" value="${this._escapeHtml(this._gwExtraSearch)}" placeholder="Extra lamp, scène, sensor of automation toevoegen…" />
                    ${
                      (this._gwExtraSearch.trim() || this._gwConfirmedIds.length === 0) && extraMatches.length > 0
                        ? `<div class="gw-chip-row">
                             ${extraMatches
                               .map((item) => `<button type="button" class="gw-sug-chip" data-gw-add-id="${this._escapeHtml(item.id)}">+ ${this._escapeHtml(item.name)} (${this._escapeHtml(item.area)})</button>`)
                               .join("")}
                           </div>`
                        : ""
                    }
                  </div>
                </div>

                <div class="gw-panel">
                  <label for="gwDetailWishInput" class="mg-list-title">Beschrijf nu precies wat je gedaan wilt hebben</label>
                  <textarea id="gwDetailWishInput" class="mg-textarea" rows="4" placeholder="Bijv. Zet de banklamp op 35% (2400K), leeslamp uit en spots op 15%. Geef een transition van 2 seconden.">${this._escapeHtml(this._gwDetailWish)}</textarea>
                </div>

                ${renderLaunchPanel("round2", round2Tokens, `Ronde 2 · Volledige prompt (${this._gwConfirmedIds.length} onderdelen)`)}

                <div class="mg-footer">
                  <button type="button" class="link-quiet" data-gw-step="3">← Terug naar ronde 1</button>
                  <button type="button" class="link-quiet" data-gw-step="5">Ik heb het eindresultaat al →</button>
                </div>
              `
                    : isFinalStep
                      ? `
                <div class="gw-head" style="text-align:center;align-items:center;">
                  <p class="gw-kicker">${isTwoRound ? "05 · Eindresultaat" : "04 · Resultaat & verifiëren"}</p>
                  <h1 class="gw-title">Plak het resultaat.</h1>
                  ${
                    this._gwCopyStatus?.ok
                      ? `<p class="meta" style="color:#059669;">${this._escapeHtml(this._gwCopyStatus.message)} ${
                          this._gwCopyStatus.targetUrl
                            ? `<a href="${this._escapeHtml(this._gwCopyStatus.targetUrl)}" target="_blank" rel="noopener noreferrer" style="color:inherit;font-weight:600;">Opnieuw openen ↗</a>`
                            : ""
                        }</p>`
                      : ""
                  }
                </div>

                <div class="gw-panel gw-paste-center">
                  <div class="gw-ai-btns" style="justify-content:center;">
                    <button type="button" class="btn-primary" id="gwPasteBtn">Plak uit klembord</button>
                    ${!isTwoRound ? `<button type="button" class="btn-secondary" id="gwRestoreBtn" ${hasRestore ? "" : "disabled"}>Herstel vorige</button>` : ""}
                  </div>
                  <p class="meta" style="margin:0;max-width:440px;">
                    ${
                      !isTwoRound
                        ? "Leest het codeblok uit je klembord, laat eerst zien wat er gaat veranderen en maakt automatisch een herstelpunt."
                        : "Haalt het YAML-codeblok uit je antwoord zodat je het direct kunt controleren en kopiëren voor Home Assistant."
                    }
                  </p>
                  ${this._gwPasteError ? `<p class="meta" style="color:#dc2626;margin:0;">${this._escapeHtml(this._gwPasteError)}</p>` : ""}
                  ${this._gwVerifiedMsg ? `<p class="meta" style="color:#059669;font-weight:600;margin:0;">✓ ${this._escapeHtml(this._gwVerifiedMsg)}</p>` : ""}
                </div>

                ${
                  descPreview
                    ? `<div class="gw-panel">
                        ${
                          descPreview.ok
                            ? `<div class="gw-panel-top">
                                 <div>
                                   <strong class="mg-list-title">Voorbeeld: ${Object.keys(descPreview.entries).length} beschrijving(en) klaar</strong>
                                   ${descPreview.unknown.length > 0 ? `<div class="meta" style="color:#d97706;">${descPreview.unknown.length} onbekende entity ID('s) gedetecteerd.</div>` : ""}
                                 </div>
                                 <button type="button" class="btn-primary" style="background:#059669;" id="gwVerifyApplyBtn">✓ Verifieer &amp; pas toe</button>
                               </div>
                               <div class="mg-rows mg-scroll-list">
                                 ${Object.entries(descPreview.entries)
                                   .map(
                                     ([id, text]) => `
                                   <div class="mg-row" style="flex-direction:column;gap:2px;">
                                     <span class="mg-code">${this._escapeHtml(id)}</span>
                                     ${this._descriptions[id] && this._descriptions[id] !== text ? `<span class="meta" style="text-decoration:line-through;">${this._escapeHtml(this._descriptions[id])}</span>` : ""}
                                     <span class="mg-row-desc">${this._escapeHtml(text)}</span>
                                   </div>`
                                   )
                                   .join("")}
                               </div>`
                            : `<p class="meta" style="color:#dc2626;margin:0;">${this._escapeHtml(descPreview.error)}</p>`
                        }
                      </div>`
                    : ""
                }

                ${
                  floorPreview
                    ? `<div class="gw-panel">
                        ${
                          floorPreview.ok
                            ? `<div class="gw-panel-top">
                                 <div>
                                   <strong class="mg-list-title">Voorbeeld voor ${this._escapeHtml(activeFloor.name)}</strong>
                                   <div class="meta">Kamers: ${activeFloor.rooms?.length || 0} → ${floorPreview.rooms.length} · Openingen: ${(activeFloor.openings || []).length} → ${floorPreview.openings.length > 0 ? floorPreview.openings.length : (activeFloor.openings || []).length} · Maat: ${floorPreview.floorWidthM}×${floorPreview.floorDepthM}m</div>
                                 </div>
                                 <button type="button" class="btn-primary" style="background:#059669;" id="gwVerifyApplyBtn">✓ Verifieer &amp; pas toe</button>
                               </div>
                               <div style="display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--secondary-text-color,#64748b);border-top:1px solid var(--hc-border);padding-top:10px;">
                                 ${floorPreview.rooms.map((r) => `<span>${this._escapeHtml(r.area_name || r.name || "Kamer")}</span>`).join("")}
                               </div>`
                            : `<p class="meta" style="color:#dc2626;margin:0;">${this._escapeHtml(floorPreview.error || "Ongeldige plattegrond-JSON.")}</p>`
                        }
                      </div>`
                    : ""
                }

                ${
                  yamlPreview
                    ? `<div class="gw-panel">
                        <div class="gw-panel-top">
                          <span class="mg-list-title">${yamlPreview.wasFenced ? `Codeblok herkend (${this._escapeHtml(yamlPreview.language || "yaml")})` : "Geplakte tekst"}</span>
                          <div style="display:flex;gap:8px;flex-wrap:wrap;">
                            <button type="button" class="btn-secondary" id="gwCopyCodeBtn">${this._gwCodeCopied ? "✓ Gekopieerd" : "Kopieer code"}</button>
                            <button type="button" class="btn-primary" style="background:#059669;" id="gwVerifyApplyBtn">✓ Verifieer</button>
                          </div>
                        </div>
                        <pre class="mono" style="margin:0;max-height:220px;overflow:auto;padding:10px;border-radius:8px;background:color-mix(in srgb,var(--primary-text-color,#0f172a) 5%,transparent);font-size:11.5px;line-height:1.45;">${this._escapeHtml(yamlPreview.content)}</pre>
                      </div>`
                    : ""
                }

                <div class="gw-disclosure" style="border-top:1px solid var(--hc-border);padding-top:12px;">
                  <button type="button" class="link-quiet" id="gwToggleManualBtn">
                    ${this._gwShowManual ? "▾ Verberg handmatig plakken" : "▸ Antwoord bekijken of handmatig plakken"}
                  </button>
                  ${
                    this._gwShowManual
                      ? `<textarea id="gwManualPasteArea" class="mono mg-textarea" rows="6" style="margin-top:8px;" placeholder="Plak hier het ${activeGoal.format.toUpperCase()}-codeblok van Gemini, ChatGPT of Claude...">${this._escapeHtml(this._gwPasteText)}</textarea>`
                      : ""
                  }
                </div>

                <div class="mg-footer">
                  <button type="button" class="link-quiet" data-gw-step="${isTwoRound ? 4 : 3}">← ${isTwoRound ? "Terug naar selectie & detail" : "Terug"}</button>
                  <button type="button" class="start-inline-link" id="gwResetBtn">Nieuwe taak starten</button>
                </div>
              `
                      : ""
          }
        </div>

        <div class="gw-shortcuts-bar">
          <span class="meta">Liever direct naar een los onderdeel?</span>
          <div style="display:flex;flex-wrap:wrap;gap:16px;">
            <button type="button" class="gw-foot-link" data-start-action="studio:none:1">Context Studio →</button>
            <button type="button" class="gw-foot-link" data-start-action="floorplan:1">2D Plattegrond (${roomCount} kamers) →</button>
            <button type="button" class="gw-foot-link" data-start-action="manage:1">Beheer &amp; privacy →</button>
          </div>
        </div>
      </section>
    `;
  }

  async _handleStartAction(actionStr) {
    if (!actionStr) return;
    const parts = actionStr.split(":");
    const target = parts[0];
    this._captureTabRect();

    if (target === "manage") {
      const nextStep = Math.min(4, Math.max(1, Number(parts[1]) || 1));
      this._manageDir = "fwd";
      this._runTransition(() => {
        this._manageStep = nextStep;
        this._activeTab = "manage";
        this._render();
      });
      return;
    }

    if (target === "floorplan") {
      const nextStep = Math.min(4, Math.max(1, Number(parts[1]) || 1));
      this._runTransition(() => {
        this._fpPanMode = false;
        this._fpViewMenuOpen = false;
        this._editorMode =
          nextStep === 2 ? "openings" : nextStep === 3 ? "devices" : nextStep === 4 ? "select" : "rooms";
        this._activeTab = "floorplan";
        this._render();
      });
      return;
    }

    if (target === "studio") {
      const presetId = parts[1] || "none";
      const nextStep = Math.min(4, Math.max(1, Number(parts[2]) || 1));
      const preset = PROMPT_PRESETS.find((p) => p.id === presetId);
      if (preset) {
        this._selectedPreset = preset.id;
        preset.sources.forEach((s) => this._activeSources.add(s));
        if (preset.id === "dashboard_card_edit") {
          const opts = this._getDashboardViewOptions();
          const activeKey = this._taskTemplate.dashboardViewKey || opts[0]?.key || "";
          if (activeKey) {
            this._taskTemplate.dashboardViewKey = activeKey;
            this._selectedIds.add(activeKey);
            await this._fetchYamlForMeta(activeKey, this._buildItemMetaFromKey(activeKey));
          }
          this._customQuestion = this._buildTemplateQuestion(preset.id);
        } else if (preset.id === "debug_issue") {
          await Promise.all(
            Array.from(this._selectedIds)
              .filter((k) => k.startsWith("automation."))
              .map((k) => this._fetchTraceForEntity(k))
          );
          this._customQuestion = this._buildTemplateQuestion(preset.id);
        } else if (preset.id === "scene_builder") {
          this._customQuestion = this._buildTemplateQuestion(preset.id);
        } else {
          this._customQuestion = preset.prompt;
        }
        this._outputDirty = false;
        this._rebuildOutput();
      }
      this._wizardDir = "fwd";
      this._runTransition(() => {
        this._wizardStep = nextStep;
        this._activeTab = "studio";
        this._render();
      });
    }
  }

  _renderStudioView() {
    const activePreset =
      PROMPT_PRESETS.find((p) => p.id === this._selectedPreset) || PROMPT_PRESETS[0];
    const charCount = this._outputText.length;
    const tokenEstimate = Math.ceil(charCount / 4);
    const tokenMeta = this._getTokenBudgetMeta(tokenEstimate);
    const activeSourceSections = SOURCE_CATEGORIES.filter((s) => this._activeSources.has(s.id));
    const step = this._wizardStep || 1;
    const dirClass = this._wizardDir === "back" ? "hc-wiz-enter-back" : "hc-wiz-enter-fwd";
    const selCount = this._selectedIds.size;

    const wizardSteps = [
      {
        num: 1,
        label: "Doel",
        sub: this._selectedPreset === "none" ? "Alleen context" : activePreset.label.split(" ")[0],
        done: step > 1 || this._selectedPreset !== "none",
      },
      {
        num: 2,
        label: "Bronnen",
        sub: `${this._activeSources.size} actief`,
        done: step > 2 && this._activeSources.size > 0,
      },
      {
        num: 3,
        label: "Kiezen",
        sub: `${selCount} gekozen`,
        done: step > 3 && selCount > 0,
      },
      {
        num: 4,
        label: "Prompt",
        sub: this._copied ? "Gekopieerd" : tokenMeta.label,
        done: this._copied,
      },
    ];

    const renderDock = () =>
      step !== 4 && selCount > 0
        ? `<div class="selection-dock hc-dock-enter">
            <div class="dock-left">
              <strong class="dock-count">${selCount} <span class="mobile-hide">geselecteerd</span></strong>
              <div class="dock-meter-wrap mobile-hide">
                <div class="token-meter">
                  <div class="token-meter-fill ${tokenMeta.level}" style="width:${tokenMeta.percent}%;"></div>
                </div>
                <span class="meta">${tokenMeta.label} · ~${tokenEstimate.toLocaleString()} tokens</span>
              </div>
            </div>
            <div class="dock-actions">
              <button class="link-quiet" id="dockClearBtn">Wis</button>
              <button class="btn-secondary ${this._copied ? "btn-copied" : ""}" id="dockCopyBtn">${this._copied ? "✓ <span class=\"mobile-hide\">Gekopieerd</span>" : "Kopieer"}</button>
              <button class="btn-primary" id="dockPromptBtn"><span class="mobile-hide">Bekijk prompt</span><span class="mobile-show">Prompt</span> →</button>
            </div>
          </div>`
        : "";

    let bodyHtml = "";

    if (step === 1) {
      bodyHtml = `
        <div class="mg-step-body">
          <div>
            <h3 class="mg-heading">Wat wil je doen?</h3>
            <p class="mg-sub">Kies een snelpad — de juiste categorieën en vraag worden direct klaargezet.</p>
          </div>

          <div class="cs-preset-grid" role="group" aria-label="Prompt presets">
            ${PROMPT_PRESETS.map((p) => {
              const isAct = this._selectedPreset === p.id;
              const col = this._presetAccentColor(p.id);
              return `
                <button type="button" class="cs-preset-card ${isAct ? "active" : ""}" data-preset="${p.id}" aria-pressed="${isAct}">
                  <span class="cs-icon-box" style="color:${col};background:${col}18;">
                    ${this._presetIconSvg(p.id, 15)}
                  </span>
                  <span class="cs-preset-copy">
                    <span class="cs-preset-head">
                      <span class="cs-preset-title">${this._escapeHtml(p.label)}</span>
                      <span class="check-dot sm ${isAct ? "active hc-check-pop" : ""}" aria-hidden="true">${isAct ? "✓" : ""}</span>
                    </span>
                    <span class="cs-preset-desc">${this._escapeHtml(p.summary)}</span>
                  </span>
                </button>`;
            }).join("")}
          </div>

          ${
            this._selectedPreset === "scene_builder"
              ? `<div class="mg-divider-top mg-sub-block hc-step-enter">
                  <strong style="font-size:13.5px;">Scène instellen</strong>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;">
                    <label class="field-lbl">Naam van de scène
                      <input type="text" id="tplSceneName" placeholder="Bijv. Filmavond of Zomeravond" value="${this._escapeHtml(this._taskTemplate.sceneName)}" />
                    </label>
                    <label class="field-lbl">Extra wens (optioneel)
                      <input type="text" id="tplSceneExtra" placeholder="Bijv. plafondlamp uit, strip op 25%" value="${this._escapeHtml(this._taskTemplate.sceneExtra)}" />
                    </label>
                  </div>
                  <div class="chip-row">
                    <span class="meta" style="width:100%;">Gewenste sfeer:</span>
                    ${SCENE_MOOD_OPTIONS.map(
                      (m) =>
                        `<button type="button" class="chip-btn ${this._taskTemplate.sceneMood === m.id ? "active" : ""}" data-scene-mood="${m.id}">${this._escapeHtml(m.label)}</button>`
                    ).join("")}
                  </div>
                </div>`
              : this._selectedPreset === "debug_issue"
                ? `<div class="mg-divider-top mg-sub-block hc-step-enter">
                    <strong style="font-size:13.5px;">Probleem omschrijven</strong>
                    <label class="field-lbl">Wat gaat er mis?
                      <input type="text" id="tplDebugProblem" placeholder="Bijv. licht gaat niet uit na 3 minuten zonder beweging" value="${this._escapeHtml(this._taskTemplate.debugProblem)}" />
                    </label>
                    <label class="mg-switch-row" style="border-bottom:0;padding:6px 0;">
                      <span class="mg-row-main">
                        <span class="mg-row-name">Laatste trigger / foutmelding automatisch meesturen</span>
                      </span>
                      <input type="checkbox" class="mg-switch-input" id="tplIncludeTrace" ${this._taskTemplate.includeTrace ? "checked" : ""} />
                      <span class="mg-switch-track" aria-hidden="true"><span class="mg-switch-thumb"></span></span>
                    </label>
                  </div>`
                : this._selectedPreset === "dashboard_card_edit"
                  ? (() => {
                      const viewOpts = this._getDashboardViewOptions();
                      const activeKey = this._taskTemplate.dashboardViewKey || viewOpts[0]?.key || "";
                      const cached = this._yamlCache.get(activeKey);
                      const secs = cached?.yaml ? this._extractDashboardSections(cached.yaml) : [];
                      return `<div class="mg-divider-top mg-sub-block hc-step-enter">
                        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                          <strong style="font-size:13.5px;">Dashboard-onderdeel kiezen</strong>
                          <span class="meta" style="color:var(--hc-accent);">${this._getActiveDashboardSlice() ? "Alleen dit blok gaat mee" : "Hele view wordt meegestuurd"}</span>
                        </div>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;">
                          <label class="field-lbl">Dashboard view
                            <select id="tplDashView" class="hc-select">
                              ${viewOpts
                                .map(
                                  (v) =>
                                    `<option value="${this._escapeHtml(v.key)}" ${activeKey === v.key ? "selected" : ""}>${this._escapeHtml(v.label)}</option>`
                                )
                                .join("")}
                            </select>
                          </label>
                          <label class="field-lbl">Specifieke sectie of kaart
                            <select id="tplDashSection" class="hc-select">
                              <option value="all" ${this._taskTemplate.dashboardSectionId === "all" ? "selected" : ""}>Hele view (${secs.length} onderdelen)</option>
                              ${secs
                                .map(
                                  (s) =>
                                    `<option value="${this._escapeHtml(s.id)}" ${this._taskTemplate.dashboardSectionId === s.id ? "selected" : ""}>${this._escapeHtml(s.label)}</option>`
                                )
                                .join("")}
                            </select>
                          </label>
                        </div>
                        <label class="field-lbl">Wat wil je aanpassen?
                          <input type="text" id="tplDashChange" placeholder="Bijv. maak compacter met knoppen naast elkaar" value="${this._escapeHtml(this._taskTemplate.dashboardChange)}" />
                        </label>
                      </div>`;
                    })()
                  : ""
          }

          <div class="mg-divider-top">
            <label class="field-lbl" for="questionInput">Eigen vraag of extra toelichting (optioneel)</label>
            <textarea id="questionInput" class="mg-textarea" rows="2" placeholder="Laat leeg om uitsluitend schone context te exporteren...">${this._escapeHtml(this._customQuestion)}</textarea>
          </div>
        </div>`;
    } else if (step === 2) {
      bodyHtml = `
        <div class="mg-step-body">
          <div>
            <h3 class="mg-heading">Welke onderdelen heb je nodig?</h3>
            <p class="mg-sub">Zet alleen aan wat relevant is — zo blijft je keuzelijst kort en overzichtelijk.</p>
          </div>

          <div class="mg-rows mg-border-y" role="group" aria-label="Context categorieën">
            ${SOURCE_CATEGORIES.map((cat) => {
              const isAct = this._activeSources.has(cat.id);
              const count = this._getItemsForSource(cat.id).length;
              const iconCat = this._sourceIconCategory(cat.id);
              const col =
                cat.id === "entities"
                  ? "#0284c7"
                  : cat.id === "automations"
                    ? "#8b5cf6"
                    : cat.id === "scripts"
                      ? "#14b8a6"
                      : cat.id === "scenes"
                        ? "#ec4899"
                        : "#0ea5e9";
              return `
                <button type="button" class="mg-switch-row cs-source-row" role="switch" aria-checked="${isAct}" data-source="${cat.id}">
                  <span style="display:flex;align-items:center;gap:14px;min-width:0;flex:1;">
                    <span class="cs-icon-box lg" style="color:${col};background:${col}18;">
                      ${this._domainIconSvg(iconCat, 16)}
                    </span>
                    <span class="mg-row-main">
                      <span class="mg-row-name">${this._escapeHtml(cat.label)} <span class="cs-count">${count}</span></span>
                      <span class="mg-row-desc">${this._escapeHtml(cat.sub)}</span>
                    </span>
                  </span>
                  <span class="cs-switch-pill ${isAct ? "on" : ""}" aria-hidden="true"><span class="cs-switch-knob"></span></span>
                </button>`;
            }).join("")}
          </div>
        </div>`;
    } else if (step === 3) {
      const related = this._findRelatedItems();
      bodyHtml = `
        <div class="mg-step-body">
          <div class="mg-head-row">
            <div>
              <h3 class="mg-heading">Kies wat je wilt meesturen</h3>
              <p class="mg-sub">Tik items aan om ze toe te voegen aan je prompt.</p>
            </div>
            <span class="mg-summary-line">${selCount} geselecteerd</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <input type="text" id="searchInput" placeholder="Zoek op naam, kamer of eigenschap..." value="${this._escapeHtml(this._search)}" />

            <div class="chip-row">
              <button type="button" class="chip-btn ${this._areaFilter === "all" ? "active" : ""}" data-area="all">Alle kamers</button>
              ${this._areas
                .map(
                  (a) =>
                    `<button type="button" class="chip-btn ${this._areaFilter === a.id ? "active" : ""}" data-area="${this._escapeHtml(a.id)}">${this._escapeHtml(a.name)}</button>`
                )
                .join("")}
            </div>

            ${
              this._activeSources.has("entities")
                ? `<div class="chip-row">
                    ${DOMAIN_FILTERS.map(
                      (d) =>
                        `<button type="button" class="chip-btn ${this._domainFilter === d.id ? "active" : ""}" data-domain="${d.id}">${d.label}</button>`
                    ).join("")}
                  </div>`
                : ""
            }

            <div class="cs-toggles-strip">
              <label class="cs-mini-switch">
                <span>Privacy</span>
                <input type="checkbox" class="mg-switch-input" id="privacyToggle" ${this._maskSensitive ? "checked" : ""} />
                <span class="mg-switch-track sm" aria-hidden="true"><span class="mg-switch-thumb sm"></span></span>
              </label>
              <label class="cs-mini-switch">
                <span>Technische details</span>
                <input type="checkbox" class="mg-switch-input" id="showEntityIdsToggle" ${this._showEntityIds ? "checked" : ""} />
                <span class="mg-switch-track sm" aria-hidden="true"><span class="mg-switch-thumb sm"></span></span>
              </label>
              <label class="cs-mini-switch">
                <span>Diagnostiek</span>
                <input type="checkbox" class="mg-switch-input" id="noiseToggle" ${this._includeNoise ? "checked" : ""} />
                <span class="mg-switch-track sm" aria-hidden="true"><span class="mg-switch-thumb sm"></span></span>
              </label>
            </div>
          </div>

          ${
            related.length > 0
              ? `<div class="related-drawer">
                  <div class="related-drawer-head">
                    <button type="button" class="related-toggle" id="toggleRelatedBtn" aria-expanded="${this._relatedOpen ? "true" : "false"}">
                      <span>${related.length} gekoppelde ${related.length === 1 ? "suggestie" : "suggesties"}</span>
                      <span class="meta" id="relatedToggleText"><span class="mobile-hide">— ${this._relatedOpen ? "Verberg" : "Bekijk"}</span> ${this._relatedOpen ? "▲" : "▼"}</span>
                    </button>
                    <button type="button" class="btn-primary" id="addAllRelatedBtn" style="padding:5px 12px;font-size:12px;">Alles toevoegen</button>
                  </div>
                  <div class="hc-accordion" id="relatedAccordion" data-open="${this._relatedOpen ? "true" : "false"}">
                    <div class="hc-accordion-inner">
                      <div class="related-drawer-body">
                        <div class="chip-row" style="flex-wrap:wrap;">
                          ${related
                            .map(
                              (rel) =>
                                `<button type="button" class="chip-btn add-related-btn" data-rel-key="${this._escapeHtml(rel.key)}" data-rel-src="${this._escapeHtml(rel.source)}">+ ${this._escapeHtml(rel.name)} <span style="opacity:0.7;">· ${this._escapeHtml(rel.reason)}</span></button>`
                            )
                            .join("")}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>`
              : ""
          }

          ${
            this._loading
              ? `<div class="mg-rows mg-border-y" aria-busy="true" aria-label="Gegevens laden">
                  ${[0, 1, 2, 3, 4]
                    .map(() => `<div class="hc-skeleton-card hc-skeleton" style="height:52px;border-radius:8px;margin:6px 0;"></div>`)
                    .join("")}
                </div>`
              : activeSourceSections.length === 0
                ? `<div class="mg-dashed-box">
                    <p class="mg-empty-inline">Er staat nog geen broncategorie aan.</p>
                    <button type="button" class="btn-primary" data-wizard-step="2">Kies bronnen bij stap 2</button>
                  </div>`
                : activeSourceSections
                    .map((sec) => {
                      const items = this._getItemsForSource(sec.id);
                      const selectedInSec = items.filter((it) => this._selectedIds.has(it.key)).length;
                      return `
                        <div style="display:flex;flex-direction:column;gap:6px;">
                          <div class="mg-list-head">
                            <span style="font-size:12.5px;font-weight:600;">${this._escapeHtml(sec.label)} <span class="cs-count">${selectedInSec}/${items.length}</span></span>
                            <div style="display:flex;gap:12px;">
                              <button type="button" class="link-quiet select-src-btn" style="color:var(--hc-accent,#0284c7);font-weight:500;" data-src="${sec.id}" ${items.length === 0 ? "disabled" : ""}>Alles (${items.length})</button>
                              <button type="button" class="link-quiet deselect-src-btn" data-src="${sec.id}" ${selectedInSec === 0 ? "disabled" : ""}>Wis</button>
                            </div>
                          </div>
                          ${
                            items.length === 0
                              ? `<p class="mg-empty-inline" style="padding:12px 0;border-top:1px solid var(--hc-border);">Geen items gevonden voor dit filter.</p>`
                              : `<div class="mg-rows mg-border-y">
                                  ${items
                                    .map((item) => {
                                      const isSel = this._selectedIds.has(item.key);
                                      const vis = item.visual || { category: "other", color: "#64748b", label: "Item" };
                                      const summaryLine =
                                        item.aiDescription ||
                                        (item.tags && item.tags.length > 0
                                          ? item.tags.join(" · ")
                                          : item.friendlyState);
                                      const metaLine = [item.areaName || vis.label, item.friendlyState]
                                        .filter(Boolean)
                                        .join(" · ");
                                      return `
                                        <button type="button" class="cs-item-row ${isSel ? "selected" : ""}" data-key="${this._escapeHtml(item.key)}" data-src="${sec.id}" aria-pressed="${isSel}">
                                          <span class="cs-icon-box" style="color:${vis.color};background:${vis.color}18;">
                                            ${this._domainIconSvg(vis.category, 14)}
                                          </span>
                                          <span class="mg-row-main">
                                            <span class="mg-row-name">${this._escapeHtml(item.name)}</span>
                                            <span class="mg-row-desc" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${this._escapeHtml(summaryLine)}</span>
                                            ${
                                              this._showEntityIds
                                                ? `<span class="entity-id-line" style="margin-top:2px;" title="${this._escapeHtml(item.technicalId)}">${item.spatialBadge ? `${this._escapeHtml(item.spatialBadge)} · ` : ""}${this._escapeHtml(item.technicalId)}</span>`
                                                : ""
                                            }
                                          </span>
                                          <span class="cs-row-meta mobile-hide">${this._escapeHtml(metaLine)}</span>
                                          <span class="check-dot ${isSel ? "active hc-check-pop" : ""}" aria-hidden="true">${isSel ? "✓" : ""}</span>
                                        </button>`;
                                    })
                                    .join("")}
                                </div>`
                          }
                        </div>`;
                    })
                    .join("")
          }
        </div>`;
    } else {
      const selectedArr = Array.from(this._selectedIds);
      bodyHtml = `
        <div class="mg-step-body">
          <div class="mg-head-row">
            <div>
              <h3 class="mg-heading">Klaar voor je AI</h3>
              <p class="mg-sub">Controleer of bewerk de tekst en plak hem direct in ChatGPT, Gemini of Claude.</p>
            </div>
            <div style="text-align:right;">
              <span class="mg-summary-line" style="display:block;font-weight:500;">${charCount.toLocaleString()} tekens · ~${tokenEstimate.toLocaleString()} tokens</span>
              <div class="dock-meter-wrap" style="justify-content:flex-end;margin-top:6px;">
                <div class="token-meter" style="height:3px;">
                  <div class="token-meter-fill ${tokenMeta.level}" style="width:${tokenMeta.percent}%;"></div>
                </div>
                <span class="meta">${tokenMeta.label}</span>
              </div>
            </div>
          </div>

          ${
            selectedArr.length > 0
              ? `<div class="chip-row" style="padding-bottom:12px;border-bottom:1px solid var(--hc-border);">
                  ${selectedArr
                    .map(
                      (k) =>
                        `<button type="button" class="chip-btn selected-chip" data-remove-key="${this._escapeHtml(k)}">${this._escapeHtml(this._getItemLabelByKey(k))} <span aria-hidden="true">×</span></button>`
                    )
                    .join("")}
                </div>`
              : ""
          }

          ${
            this._customCards.length > 0
              ? `<p class="mg-sub" style="margin:0;">Meegegeven custom cards: <strong>${this._escapeHtml(this._customCards.join(", "))}</strong></p>`
              : ""
          }

          ${
            tokenEstimate > TOKEN_WARNING_THRESHOLD
              ? `<div class="warn-box">Let op: deze context is ~${tokenEstimate.toLocaleString()} tokens groot. Overweeg een subselectie per kamer of zet diagnostiek uit.</div>`
              : ""
          }

          <textarea id="outputArea" class="mg-textarea mono" rows="12" style="min-height:240px;" placeholder="Selecteer bij stap 3 een of meer items om je prompt op te bouwen...">${this._escapeHtml(this._outputText)}</textarea>
        </div>`;
    }

    return `
      <div class="mg-shell hc-step-enter">
        <div class="mg-top-row">
          <div>
            <h2 class="step-title" style="font-size:20px;">Context Studio</h2>
            <p class="step-sub">Stel in vier rustige stappen een schone context voor je AI samen.</p>
          </div>
          <p class="mg-summary-line">
            ${this._activeSources.size} ${this._activeSources.size === 1 ? "bron" : "bronnen"} · ${selCount} gekozen · ~${tokenEstimate.toLocaleString()} tokens
          </p>
        </div>

        <div class="mg-stepper-wrap">
          <nav class="mg-stepper" aria-label="Context Studio stappenplan">
            ${wizardSteps
              .map((ws) => {
                const isAct = step === ws.num;
                return `
                  <button type="button" class="mg-step-btn ${isAct ? "active" : ""} ${ws.done && !isAct ? "done" : ""}" data-wizard-step="${ws.num}" ${isAct ? 'aria-current="step"' : ""}>
                    <span class="mg-step-num">${ws.done && !isAct ? "✓" : ws.num}</span>
                    <span class="mg-step-text">
                      <span class="mg-step-label">${ws.label}</span>
                      <span class="mg-step-sub">${this._escapeHtml(ws.sub)}</span>
                    </span>
                  </button>`;
              })
              .join("")}
          </nav>
          <div class="mg-progress-track" aria-hidden="true">
            <div class="mg-progress-fill" style="transform:scaleX(${step / 4});"></div>
          </div>
        </div>

        <div class="mg-stage ${dirClass}">
          ${bodyHtml}

          <div class="mg-footer">
            <div style="display:flex;align-items:center;gap:12px;">
              ${
                step > 1
                  ? `<button type="button" class="link-quiet" data-wizard-step="${step - 1}">← ${step === 4 ? "Selectie aanpassen" : "Terug"}</button>`
                  : `<span class="meta">${this._escapeHtml(activePreset.tip)}</span>`
              }
              ${step === 4 ? `<button type="button" class="link-quiet" id="clearBtn">Wis alles</button>` : ""}
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-left:auto;">
              ${step === 1 ? `<button type="button" class="link-quiet" data-wizard-step="3">Direct naar kiezen</button><button type="button" class="btn-primary" data-wizard-step="2">Verder naar bronnen →</button>` : ""}
              ${step === 2 ? `<button type="button" class="btn-primary" data-wizard-step="3" ${this._activeSources.size === 0 ? "disabled" : ""}>Verder naar kiezen →</button>` : ""}
              ${step === 3 ? `<button type="button" class="btn-primary" data-wizard-step="4">Bekijk prompt →</button>` : ""}
              ${step === 4 ? `<button type="button" class="btn-primary ${this._copied ? "btn-copied" : ""}" id="copyBtn" ${!this._outputText ? "disabled" : ""}>${this._copied ? "✓ Gekopieerd!" : "Kopieer prompt"}</button>` : ""}
            </div>
          </div>
        </div>

        ${renderDock()}
      </div>
    `;
  }

  _renderManageView() {
    const descEntries = Object.entries(this._descriptions);
    const catDefs = [
      { id: "automations", label: "Automations", domain: "automation" },
      { id: "scripts", label: "Scripts", domain: "script" },
      { id: "scenes", label: "Scenes", domain: "scene" },
    ];
    const activeCat = catDefs.find((c) => c.id === this._feedbackCategory) || catDefs[0];
    const totalInCat = this._entities.filter((e) => e.domain === activeCat.domain);
    const missingInCat = totalInCat.filter((e) => !this._descriptions[e.entity_id]);
    const targetCount = this._feedbackOnlyMissing ? missingInCat.length : totalInCat.length;
    const totalPlacedDevices = this._floorplans.reduce((acc, f) => acc + (f.devices?.length || 0), 0);
    const step = this._manageStep || 1;
    const dirClass = this._manageDir === "back" ? "hc-wiz-enter-back" : "hc-wiz-enter-fwd";

    const manageSteps = [
      {
        num: 1,
        label: "Categorie",
        sub: activeCat.label,
        done: Boolean(this._feedbackExportPrompt) || step > 1,
      },
      {
        num: 2,
        label: "AI-prompt",
        sub: this._feedbackParseResult?.ok
          ? "Klaar om op te slaan"
          : this._feedbackExportPrompt
            ? "Prompt klaar"
            : "Kopieer & plak",
        done: Boolean(this._feedbackParseResult?.ok),
      },
      {
        num: 3,
        label: "Voorkeuren",
        sub: `${this._customCards.length} kaart${this._customCards.length === 1 ? "" : "en"} actief`,
        done: step > 3,
      },
      {
        num: 4,
        label: "Opgeslagen",
        sub: `${descEntries.length} items`,
        done: false,
      },
    ];

    const extraCustomCards = this._customCards.filter((c) => !AVAILABLE_CUSTOM_CARDS.includes(c));
    const q = (this._savedDescSearch || "").trim().toLowerCase();
    const filteredSaved = descEntries.filter(
      ([id, text]) => !q || `${id} ${text}`.toLowerCase().includes(q)
    );

    let stepBodyHtml = "";
    if (step === 1) {
      stepBodyHtml = `
        <div class="mg-step-body">
          <div>
            <h3 class="mg-heading">Kies wat je wilt samenvatten</h3>
            <p class="mg-sub">Selecteer een onderdeel. Je krijgt daarna één kant-en-klare prompt voor ChatGPT, Gemini of Claude — zonder API-sleutel.</p>
          </div>

          <div class="mg-cat-grid" role="group" aria-label="Categorie kiezen">
            ${catDefs
              .map((cat) => {
                const allItems = this._entities.filter((e) => e.domain === cat.domain);
                const missItems = allItems.filter((e) => !this._descriptions[e.entity_id]);
                const active = this._feedbackCategory === cat.id;
                return `
                  <button type="button" class="mg-cat-card ${active ? "active" : ""}" data-fb-cat="${cat.id}" aria-pressed="${active ? "true" : "false"}">
                    <span class="mg-cat-title">${this._escapeHtml(cat.label)}</span>
                    <span class="mg-cat-sub">${missItems.length === 0 ? `Alle ${allItems.length} klaar` : `${missItems.length} van ${allItems.length} ontbreekt`}</span>
                  </button>`;
              })
              .join("")}
          </div>

          <div class="mg-list-block">
            <div class="mg-list-head">
              <span class="mg-list-title">${this._escapeHtml(activeCat.label)} (${totalInCat.length})</span>
              <label class="toggle-check" style="font-size:12px;">
                <input type="checkbox" id="fbOnlyMissing" ${this._feedbackOnlyMissing ? "checked" : ""} />
                Alleen zonder uitleg (${missingInCat.length})
              </label>
            </div>
            ${
              totalInCat.length === 0
                ? `<p class="mg-empty-inline">Geen ${this._escapeHtml(activeCat.label.toLowerCase())} gevonden.</p>`
                : `<div class="mg-rows mg-scroll-list">
                    ${totalInCat
                      .map((ent) => {
                        const existingDesc = this._descriptions[ent.entity_id];
                        return `
                          <div class="mg-row">
                            <div class="mg-row-main">
                              <span class="mg-row-name">${this._escapeHtml(ent.name || ent.entity_id)}</span>
                              <span class="mg-row-desc ${existingDesc ? "" : "missing"}">${this._escapeHtml(existingDesc || "Nog geen samenvatting")}</span>
                            </div>
                            <span class="mg-row-status ${existingDesc ? "done" : ""}">${existingDesc ? "Klaar" : "Ontbreekt"}</span>
                          </div>`;
                      })
                      .join("")}
                  </div>`
            }
          </div>
        </div>`;
    } else if (step === 2) {
      stepBodyHtml = `
        <div class="mg-step-body">
          <div>
            <h3 class="mg-heading">Kopieer de prompt &amp; plak het antwoord terug</h3>
            <p class="mg-sub">Stuur de prompt hieronder naar je favoriete AI en plak daarna het JSON-resultaat terug om direct op te slaan.</p>
          </div>

          <div class="mg-sub-block">
            <div class="mg-list-head">
              <span class="mg-list-title">Stap A · Prompt voor ChatGPT, Gemini of Claude</span>
              <button type="button" class="link-quiet" id="generateBatchBtn" ${this._feedbackGenerating || targetCount === 0 ? "disabled" : ""} style="color:var(--hc-accent,#0284c7);font-weight:600;">
                ${this._feedbackGenerating ? "Ophalen..." : this._feedbackExportPrompt ? "Opnieuw genereren" : "Prompt aanmaken"}
              </button>
            </div>
            ${
              this._feedbackExportPrompt
                ? `<textarea class="mono mg-textarea" id="feedbackPromptArea" readonly rows="5">${this._escapeHtml(this._feedbackExportPrompt)}</textarea>
                   <div style="display:flex;flex-wrap:wrap;gap:8px;">
                     <button type="button" class="btn-primary" data-fb-launch="gemini">Kopieer → Gemini ↗</button>
                     <button type="button" class="btn-secondary" data-fb-launch="chatgpt">Kopieer → ChatGPT ↗</button>
                     <button type="button" class="btn-secondary" data-fb-launch="claude">Kopieer → Claude ↗</button>
                     <button type="button" class="btn-secondary" id="copyFeedbackPromptBtn">
                       ${this._feedbackExportCopied ? "✓ Gekopieerd" : "Alleen kopiëren"}
                     </button>
                   </div>`
                : `<div class="mg-dashed-box">
                     <p class="mg-empty-inline">${targetCount === 0 ? "Alle items in deze categorie hebben al een samenvatting." : `Nog geen prompt aangemaakt voor ${this._escapeHtml(activeCat.label.toLowerCase())}.`}</p>
                     ${targetCount > 0 ? `<button type="button" class="btn-primary" id="generateBatchEmptyBtn">Genereer prompt</button>` : ""}
                   </div>`
            }
          </div>

          <div class="mg-sub-block mg-divider-top">
            <label for="feedbackJsonInput" class="mg-list-title">Stap B · Plak het JSON-antwoord van je AI</label>
            <textarea id="feedbackJsonInput" class="mono mg-textarea" rows="4" placeholder='{"automation.voorbeeld": "Schakelt halverlichting aan bij beweging na zonsondergang"}'>${this._escapeHtml(this._feedbackJsonInput)}</textarea>
            <div class="actions" style="justify-content:flex-start;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn-primary" id="pasteFeedbackClipboardBtn">Plak uit klembord</button>
              <button type="button" class="btn-secondary" id="validateFeedbackBtn">Controleer antwoord</button>
              ${
                this._feedbackParseResult?.ok
                  ? `<button type="button" class="btn-primary" style="background:#059669;" id="commitFeedbackBtn">✓ Opslaan (${Object.keys(this._feedbackParseResult.entries).length})</button>`
                  : ""
              }
            </div>
            ${
              this._feedbackParseResult
                ? this._feedbackParseResult.ok
                  ? `<div class="tip"><strong>Geldig antwoord:</strong> ${Object.keys(this._feedbackParseResult.entries).length} samenvatting(en) klaar om op te slaan.${
                      this._feedbackParseResult.unknownIds.length
                        ? ` Onbekende ID's: ${this._escapeHtml(this._feedbackParseResult.unknownIds.join(", "))}`
                        : ""
                    }</div>`
                  : `<div class="warn-box"><strong>Controle nodig:</strong> ${this._escapeHtml(this._feedbackParseResult.error || "Controle mislukt")}</div>`
                : ""
            }
          </div>
        </div>`;
    } else if (step === 3) {
      stepBodyHtml = `
        <div class="mg-step-body">
          <div>
            <h3 class="mg-heading">Voorkeuren &amp; privacy</h3>
            <p class="mg-sub">Stel in welke bescherming en dashboardkaarten standaard actief zijn in Context Studio.</p>
          </div>

          <div class="mg-rows mg-border-y">
            <label class="mg-switch-row">
              <div class="mg-row-main">
                <span class="mg-row-name">Diagnostische ruis verbergen</span>
                <span class="mg-row-desc">Laat updates, signaalsterkte en interne sensoren standaard buiten je selectie.</span>
              </div>
              <input type="checkbox" class="mg-switch-input" id="settingHideNoise" ${!this._includeNoise ? "checked" : ""} />
              <span class="mg-switch-track" aria-hidden="true"><span class="mg-switch-thumb"></span></span>
            </label>
            <label class="mg-switch-row">
              <div class="mg-row-main">
                <span class="mg-row-name">Gevoelige gegevens maskeren</span>
                <span class="mg-row-desc">Vervangt GPS-coördinaten, IP-adressen en tokens automatisch voordat je kopieert.</span>
              </div>
              <input type="checkbox" class="mg-switch-input" id="settingMaskSensitive" ${this._maskSensitive ? "checked" : ""} />
              <span class="mg-switch-track" aria-hidden="true"><span class="mg-switch-thumb"></span></span>
            </label>
            <label class="mg-switch-row">
              <div class="mg-row-main">
                <span class="mg-row-name">Opgeslagen uitleg meesturen</span>
                <span class="mg-row-desc">Voegt je korte samenvattingen automatisch toe aan elke Context Studio prompt.</span>
              </div>
              <input type="checkbox" class="mg-switch-input" id="settingIncludeEnriched" ${this._includeEnriched ? "checked" : ""} />
              <span class="mg-switch-track" aria-hidden="true"><span class="mg-switch-thumb"></span></span>
            </label>
          </div>

          <div class="mg-sub-block">
            <div>
              <h4 class="mg-list-title">Custom cards voor dashboard-prompts</h4>
              <p class="mg-row-desc">Aangevinkte kaarten worden automatisch als voorkeur meegegeven.</p>
            </div>
            <div class="mg-card-grid">
              ${AVAILABLE_CUSTOM_CARDS.map((card) => {
                const active = this._customCards.includes(card);
                return `
                  <button type="button" class="mg-card-btn ${active ? "active" : ""}" data-card="${this._escapeHtml(card)}" aria-pressed="${active ? "true" : "false"}">
                    <span>${this._escapeHtml(card)}</span>
                    ${active ? `<span aria-hidden="true" style="color:var(--hc-accent,#0284c7);">✓</span>` : ""}
                  </button>`;
              }).join("")}
            </div>
            <div style="display:flex;gap:8px;max-width:440px;">
              <input type="text" id="customCardInput" placeholder="Andere kaartnaam (bijv. horizon-card)..." value="${this._escapeHtml(this._customCardInput)}" />
              <button type="button" class="btn-secondary" id="addCustomCardBtn" style="white-space:nowrap;">+ Toevoegen</button>
            </div>
            ${
              extraCustomCards.length > 0
                ? `<div class="chip-row">${extraCustomCards
                    .map(
                      (extra) =>
                        `<button type="button" class="chip-btn" data-card="${this._escapeHtml(extra)}">${this._escapeHtml(extra)} ×</button>`
                    )
                    .join("")}</div>`
                : ""
            }
          </div>
        </div>`;
    } else {
      stepBodyHtml = `
        <div class="mg-step-body">
          <div class="mg-head-row">
            <div>
              <h3 class="mg-heading">Opgeslagen uitleg</h3>
              <p class="mg-sub">Bekijk, pas aan of verwijder opgeslagen samenvattingen.</p>
            </div>
            ${
              descEntries.length > 0
                ? `<input type="search" id="savedDescSearchInput" class="mg-search" placeholder="Zoek uitleg..." aria-label="Zoek in opgeslagen uitleg" value="${this._escapeHtml(this._savedDescSearch || "")}" />`
                : ""
            }
          </div>
          ${
            descEntries.length === 0
              ? `<div class="mg-dashed-box">
                   <p class="mg-empty-inline">Nog geen samenvattingen opgeslagen.</p>
                   <button type="button" class="btn-primary" data-manage-step="1">Start bij stap 1</button>
                 </div>`
              : filteredSaved.length === 0
                ? `<p class="mg-empty-inline" style="text-align:center;padding:24px 0;">Geen resultaten voor "${this._escapeHtml(this._savedDescSearch)}".</p>`
                : `<div class="mg-rows mg-border-y mg-scroll-list-tall">
                    ${filteredSaved
                      .map(
                        ([itemId, text]) => `
                      <div class="mg-saved-row">
                        <div class="mg-saved-top">
                          <code class="mg-code">${this._escapeHtml(itemId)}</code>
                          <div style="display:flex;gap:6px;">
                            <button type="button" class="link-quiet edit-desc-btn" data-id="${this._escapeHtml(itemId)}">Bewerk</button>
                            <button type="button" class="link-quiet del-desc-btn" data-id="${this._escapeHtml(itemId)}" style="color:#e11d48;">Wis</button>
                          </div>
                        </div>
                        ${
                          this._editingDescriptionId === itemId
                            ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
                                <input type="text" id="editDescField" style="flex:1;min-width:180px;" value="${this._escapeHtml(this._editingDescriptionText)}" />
                                <button type="button" class="btn-primary" id="saveEditDescBtn">Opslaan</button>
                                <button type="button" class="btn-secondary" id="cancelEditDescBtn">Annuleer</button>
                              </div>`
                            : `<p class="mg-saved-text">${this._escapeHtml(text)}</p>`
                        }
                      </div>`
                      )
                      .join("")}
                  </div>`
          }
        </div>`;
    }

    return `
      <div class="mg-shell hc-step-enter">
        <div class="mg-top-row">
          <div>
            <h2 class="step-title" style="font-size:20px;">Beheer</h2>
            <p class="step-sub">Verrijk je slimme huis stap voor stap — alles blijft lokaal opgeslagen.</p>
          </div>
          <p class="mg-summary-line">
            ${descEntries.length} uitleg · ${totalPlacedDevices} op kaart · ${this._customCards.length} cards · ${this._maskSensitive ? "Masking aan" : "Masking uit"}
          </p>
        </div>

        ${
          this._statusMessage
            ? `<div class="tip hc-inline-notice">
                <span>${this._escapeHtml(this._statusMessage)}</span>
                <button type="button" class="btn-secondary" id="dismissStatusBtn">Sluiten</button>
              </div>`
            : ""
        }

        <div class="mg-stepper-wrap">
          <nav class="mg-stepper" aria-label="Beheer stappenplan">
            ${manageSteps
              .map((ms) => {
                const isAct = step === ms.num;
                return `
                  <button type="button" class="mg-step-btn ${isAct ? "active" : ""} ${ms.done && !isAct ? "done" : ""}" data-manage-step="${ms.num}" ${isAct ? 'aria-current="step"' : ""}>
                    <span class="mg-step-num">${ms.done && !isAct ? "✓" : ms.num}</span>
                    <span class="mg-step-text">
                      <span class="mg-step-label">${ms.label}</span>
                      <span class="mg-step-sub">${this._escapeHtml(ms.sub)}</span>
                    </span>
                  </button>`;
              })
              .join("")}
          </nav>
          <div class="mg-progress-track" aria-hidden="true">
            <div class="mg-progress-fill" style="transform:scaleX(${step / 4});"></div>
          </div>
        </div>

        <div class="mg-stage ${dirClass}">
          ${stepBodyHtml}

          <div class="mg-footer">
            <div>
              ${
                step > 1
                  ? `<button type="button" class="btn-secondary" data-manage-step="${step - 1}">← Vorige</button>`
                  : `<span class="meta" style="font-variant-numeric:tabular-nums;">${targetCount} geselecteerd</span>`
              }
            </div>
            <div>
              ${
                step === 1
                  ? `<button type="button" class="btn-primary" id="mgNextGenerateBtn" ${this._feedbackGenerating || targetCount === 0 ? "disabled" : ""}>${this._feedbackGenerating ? "Ophalen..." : targetCount === 0 ? "Naar AI-prompt →" : "Genereer prompt →"}</button>`
                  : step === 2
                    ? `<button type="button" class="btn-secondary" data-manage-step="3">Voorkeuren →</button>`
                    : step === 3
                      ? `<button type="button" class="btn-primary" data-manage-step="4">Opgeslagen →</button>`
                      : `<button type="button" class="btn-secondary" data-manage-step="1">Nieuwe uitleg maken →</button>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _renderFloorplanView() {
    const activeFloor =
      this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0] || null;
    const selectedRoom = activeFloor
      ? (activeFloor.rooms || []).find((r) => r.id === this._selectedRoomId) || null
      : null;
    const selectedDevice = activeFloor
      ? (activeFloor.devices || []).find((d) => d.entity_id === this._selectedDeviceId) || null
      : null;
    const selectedDeviceEnt = selectedDevice
      ? this._entities.find((e) => e.entity_id === selectedDevice.entity_id) || null
      : null;
    const groupedZones = activeFloor ? this._getGroupedZonesForFloor(activeFloor) : [];

    const placedAllIds = new Set();
    for (const fl of this._floorplans) {
      for (const d of fl.devices || []) placedAllIds.add(d.entity_id);
    }

    const NON_PHYSICAL_DOMAINS = new Set([
      "automation", "script", "scene", "ai_task", "tts", "stt", "conversation",
      "button", "event", "update", "todo", "calendar", "zone", "person", "sun",
      "notify", "weather", "backup", "number", "select", "text", "time", "date",
      "datetime", "persistent_notification", "tag", "counter", "timer", "schedule",
    ]);
    const isLikelySystemNoise = (e) => {
      if (NON_PHYSICAL_DOMAINS.has(e.domain)) return true;
      if (e.domain === "device_tracker" && /router|archer|fritz|unifi|ping|iphone|android|pixel|galaxy/i.test(`${e.name} ${e.entity_id}`)) {
        return true;
      }
      return false;
    };

    const q = this._devicePaletteSearch.trim().toLowerCase();
    const deviceCandidates = this._entities.filter((e) => {
      if (["automation", "script", "scene"].includes(e.domain)) return false;
      const alreadyPlaced = placedAllIds.has(e.entity_id);
      if (!alreadyPlaced && !this._fpShowAllDomains && !q && isLikelySystemNoise(e)) return false;
      if (this._fpDomainFilter !== "all") {
        const vis = this._getDeviceDomainVisual(e.entity_id, e.domain);
        if (vis.category !== this._fpDomainFilter) return false;
      }
      if (!q) return true;
      return `${e.name} ${e.entity_id} ${e.area_name || ""}`.toLowerCase().includes(q);
    });
    const hiddenSystemCount = this._entities.filter(
      (e) => !["automation", "script", "scene"].includes(e.domain) && !placedAllIds.has(e.entity_id) && isLikelySystemNoise(e)
    ).length;

    const showEmptyRoomsOverlay =
      activeFloor && (activeFloor.rooms || []).length === 0 && !this._fpFullscreen;

    const fpStep =
      this._editorMode === "openings"
        ? 2
        : this._editorMode === "devices"
          ? 3
          : this._editorMode === "select" || this._editorMode === "locked"
            ? 4
            : 1;
    const fpRoomCount = activeFloor ? (activeFloor.rooms || []).length : 0;
    const fpOpeningCount = activeFloor ? (activeFloor.openings || []).length : 0;
    const fpDevCount = activeFloor ? (activeFloor.devices || []).length : 0;
    const fpSteps = [
      { num: 1, label: "Ruimte", sub: `${fpRoomCount} ${fpRoomCount === 1 ? "kamer" : "kamers"}`, done: fpStep > 1 && fpRoomCount > 0 },
      { num: 2, label: "Openingen", sub: `${fpOpeningCount} geplaatst`, done: fpStep > 2 && fpOpeningCount > 0 },
      { num: 3, label: "Apparaten", sub: `${fpDevCount} op kaart`, done: fpStep > 3 && fpDevCount > 0 },
      { num: 4, label: "Klaar", sub: this._selectedIds.size > 0 ? `${this._selectedIds.size} voor prompt` : "Overzicht & prompt", done: false },
    ];

    return `
      ${
        this._statusMessage
          ? `<div class="tip hc-inline-notice">
              <span>${this._escapeHtml(this._statusMessage)}</span>
              <button class="btn-secondary" id="dismissFpStatusBtn">Sluiten</button>
            </div>`
          : ""
      }

      <section class="${this._fpFullscreen ? "hc-fs-enter fp-fs-card" : "fp-shell-clean hc-step-enter"}">
        ${
          !this._fpFullscreen
            ? `<div class="fp-wiz-header">
                <div class="mg-top-row">
                  <div>
                    <h2 class="step-title" style="font-size:20px;">2D Plattegrond</h2>
                    <p class="step-sub">Stel je verdieping stap voor stap samen op schaal.</p>
                  </div>
                  ${
                    activeFloor
                      ? `<p class="mg-summary-line">
                          ${fpRoomCount} ${fpRoomCount === 1 ? "kamer" : "kamers"} · ${fpOpeningCount} ${fpOpeningCount === 1 ? "opening" : "openingen"} · ${fpDevCount} ${fpDevCount === 1 ? "apparaat" : "apparaten"} · <span data-fp-save-status data-state="${this._escapeHtml(this._fpSaveState)}">${this._escapeHtml(this._getFpSaveStatusText())}</span>
                        </p>`
                      : ""
                  }
                </div>
                ${
                  activeFloor
                    ? `<div class="mg-stepper-wrap">
                        <nav class="mg-stepper" aria-label="Plattegrond stappenplan">
                          ${fpSteps
                            .map((fs) => {
                              const isAct = fpStep === fs.num;
                              return `
                                <button type="button" class="mg-step-btn ${isAct ? "active" : ""} ${fs.done && !isAct ? "done" : ""}" data-fp-step="${fs.num}" ${isAct ? 'aria-current="step"' : ""}>
                                  <span class="mg-step-num">${fs.done && !isAct ? "✓" : fs.num}</span>
                                  <span class="mg-step-text">
                                    <span class="mg-step-label">${fs.label}</span>
                                    <span class="mg-step-sub">${this._escapeHtml(fs.sub)}</span>
                                  </span>
                                </button>`;
                            })
                            .join("")}
                        </nav>
                        <div class="mg-progress-track" aria-hidden="true">
                          <div class="mg-progress-fill" style="transform:scaleX(${fpStep / 4});"></div>
                        </div>
                      </div>`
                    : ""
                }
              </div>

              <div class="fp-topbar fp-topbar-clean" role="toolbar" aria-label="Plattegrond werkbalk">
                <div class="fp-topbar-left">
                  ${
                    this._floorplans.length > 0
                      ? `<select id="fpFloorSelect" class="fp-topbar-select" aria-label="Actieve verdieping">
                          ${this._floorplans
                            .map((f) => {
                              const fd = this._getFloorDims(f);
                              return `<option value="${this._escapeHtml(f.id)}" ${activeFloor?.id === f.id ? "selected" : ""}>${this._escapeHtml(f.name)} · ${fd.width_m}×${fd.depth_m}m</option>`;
                            })
                            .join("")}
                        </select>`
                      : `<span class="meta" style="font-weight:600;">Plattegrond</span>`
                  }
                  <button type="button" class="fp-tb-btn fp-tb-icon ${this._fpAddFloorOpen ? "is-open" : ""}" id="fpAddFloorToggleBtn" title="Nieuwe verdieping toevoegen" aria-label="Nieuwe verdieping toevoegen">+</button>

                  ${
                    activeFloor
                      ? `<span class="fp-tb-sep" aria-hidden="true"></span>
                        ${
                          fpStep === 1
                            ? `<button type="button" class="btn-primary" id="addRoomBtn" style="padding:6px 12px;font-size:12px;">+ Kamer toevoegen</button>
                               <button type="button" class="fp-tb-btn fp-desktop-only ${this._editorMode === "draw" && !this._fpPanMode ? "is-open" : ""}" data-editor-mode="${this._editorMode === "draw" ? "rooms" : "draw"}">Tekenen</button>
                               <div class="fp-seg fp-desktop-only" role="group" aria-label="Prompt export en import">
                                 <button type="button" class="fp-seg-btn ${this._fpQuickPromptCopied ? "active" : ""}" id="fpQuickExportPromptBtn" title="Kopieer de volledige plattegrond als prompt voor je LLM">${this._fpQuickPromptCopied ? "Gekopieerd" : "Prompt"}</button>
                                 <button type="button" class="fp-seg-btn" id="fpAiLayoutBtn" title="Plak een JSON-antwoord van een LLM om de plattegrond bij te werken">Import</button>
                               </div>`
                            : fpStep === 2
                              ? `<div class="fp-seg" role="group" aria-label="Type opening">
                                   <button type="button" class="fp-seg-btn ${this._fpOpeningKind === "door" ? "active" : ""}" data-opening-kind="door">Deur</button>
                                   <button type="button" class="fp-seg-btn ${this._fpOpeningKind === "window" ? "active" : ""}" data-opening-kind="window">Raam</button>
                                 </div>
                                 <span class="meta">Klik op een muur om een ${this._fpOpeningKind === "door" ? "deur" : "raam"} te plaatsen.</span>`
                              : fpStep === 3
                                ? `<span class="meta">Kies een apparaat rechts en tik op de kaart om te plaatsen.</span>`
                                : `<div class="fp-seg" role="group" aria-label="Overzicht modus">
                                     <button type="button" class="fp-seg-btn ${this._editorMode === "select" ? "active" : ""}" data-editor-mode="select">Selecteren</button>
                                     <button type="button" class="fp-seg-btn ${this._editorMode === "locked" ? "active" : ""}" data-editor-mode="locked">Vergrendeld</button>
                                   </div>
                                   <span class="meta mobile-hide">${this._editorMode === "select" ? "Selecteer apparaten om direct mee te nemen naar Context Studio." : "Alleen bekijken — niets verschuift per ongeluk."}</span>`
                        }`
                      : ""
                  }
                </div>

                ${
                  activeFloor
                    ? `<div class="fp-topbar-right">
                        <div class="fp-desktop-only" style="display:inline-flex;align-items:center;gap:4px;">
                          <button type="button" class="fp-tb-btn fp-tb-icon" id="fpUndoBtn" title="Ongedaan maken (Ctrl+Z)" aria-label="Ongedaan maken" ${!this._fpHistoryPast?.length ? "disabled" : ""}>↶</button>
                          <button type="button" class="fp-tb-btn fp-tb-icon" id="fpRedoBtn" title="Opnieuw uitvoeren (Ctrl+Y)" aria-label="Opnieuw uitvoeren" ${!this._fpHistoryFuture?.length ? "disabled" : ""}>↷</button>
                        </div>

                        <div class="fp-menu-anchor">
                          <button type="button" class="fp-tb-btn ${this._fpViewMenuOpen ? "is-open" : ""}" id="fpViewMenuBtn" aria-expanded="${this._fpViewMenuOpen ? "true" : "false"}">
                            Weergave ▾
                          </button>
                          ${
                            this._fpViewMenuOpen
                              ? (() => {
                                  const dimsM = this._getFloorDims(activeFloor);
                                  const allLockedM =
                                    (activeFloor.rooms || []).length > 0 &&
                                    activeFloor.rooms.every((r) => Boolean(r.locked));
                                  return `<div class="fp-view-popover" role="menu" aria-label="Weergave en schaal">
                                    <div class="fp-pop-group">
                                      <span class="fp-pop-label">Apparaatfilters</span>
                                      <div class="fp-pop-chips">
                                        <button type="button" class="fp-pop-chip ${this._fpDomainFilter === "all" ? "active" : ""}" data-fp-filter="all">Alle</button>
                                        <button type="button" class="fp-pop-chip ${this._fpDomainFilter === "light" ? "active" : ""}" data-fp-filter="light">Lampen</button>
                                        <button type="button" class="fp-pop-chip ${this._fpDomainFilter === "sensor" ? "active" : ""}" data-fp-filter="sensor">Sensoren</button>
                                        <button type="button" class="fp-pop-chip ${this._fpDomainFilter === "switch" ? "active" : ""}" data-fp-filter="switch">Schak.</button>
                                        <button type="button" class="fp-pop-chip ${this._fpDomainFilter === "climate" ? "active" : ""}" data-fp-filter="climate">Klimaat</button>
                                      </div>
                                    </div>
                                    <div class="fp-pop-group">
                                      <span class="fp-pop-label">Labels</span>
                                      <div class="fp-pop-chips">
                                        <button type="button" class="fp-pop-chip ${this._fpLabelMode === "pins" ? "active" : ""}" data-fp-label="pins">Pinnen</button>
                                        <button type="button" class="fp-pop-chip ${this._fpLabelMode === "names" ? "active" : ""}" data-fp-label="names">Namen</button>
                                        <button type="button" class="fp-pop-chip ${this._fpLabelMode === "full" ? "active" : ""}" data-fp-label="full">Met maten</button>
                                      </div>
                                    </div>
                                    <div class="fp-pop-sep"></div>
                                    <button type="button" class="fp-pop-row ${this._fpAmbientLighting ? "active" : ""}" id="fpAmbientToggleBtn">
                                      <span>Sfeerlicht</span><span>${this._fpAmbientLighting ? "Aan" : "Uit"}</span>
                                    </button>
                                    <button type="button" class="fp-pop-row ${this._fpPanMode ? "active" : ""}" id="fpPanModeBtn">
                                      <span>Beeld verschuiven (Pan)</span><span>${this._fpPanMode ? "Aan" : "Uit"}</span>
                                    </button>
                                    <button type="button" class="fp-pop-row fp-desktop-only ${this._fpShowOverlayPanel || activeFloor.bg_image ? "active" : ""}" id="fpOverlayToggleBtn">
                                      <span>Overtrekfoto</span><span>${this._fpShowOverlayPanel ? "Open" : activeFloor.bg_image ? "Actief" : "Uit"}</span>
                                    </button>
                                    <button type="button" class="fp-pop-row fp-desktop-only ${this._fpShowFurniturePanel || (activeFloor.furniture && activeFloor.furniture.length > 0) ? "active" : ""}" id="fpFurnitureToggleBtn">
                                      <span>Inrichting</span><span>${this._fpShowFurniturePanel ? "Open" : (activeFloor.furniture?.length || 0) > 0 ? `${activeFloor.furniture.length}` : "Uit"}</span>
                                    </button>
                                    <div class="fp-pop-sep fp-desktop-only"></div>
                                    <div class="fp-pop-group fp-desktop-only">
                                      <div style="display:flex;align-items:center;justify-content:space-between;">
                                        <span class="fp-pop-label">Schaal (${dimsM.unit})</span>
                                        <div class="fp-pop-chips">
                                          <button type="button" class="fp-pop-chip ${dimsM.unit === "m" ? "active" : ""}" data-unit="m">m</button>
                                          <button type="button" class="fp-pop-chip ${dimsM.unit === "cm" ? "active" : ""}" data-unit="cm">cm</button>
                                        </div>
                                      </div>
                                      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                                        <label class="fp-pop-field">Breedte<input type="number" id="floorWidthInput" step="${dimsM.unit === "cm" ? 25 : 0.5}" min="${dimsM.unit === "cm" ? 200 : 2}" max="${dimsM.unit === "cm" ? 5000 : 50}" value="${dimsM.unit === "cm" ? Math.round(dimsM.width_m * 100) : dimsM.width_m}" /></label>
                                        <label class="fp-pop-field">Diepte<input type="number" id="floorDepthInput" step="${dimsM.unit === "cm" ? 25 : 0.5}" min="${dimsM.unit === "cm" ? 200 : 2}" max="${dimsM.unit === "cm" ? 5000 : 50}" value="${dimsM.unit === "cm" ? Math.round(dimsM.depth_m * 100) : dimsM.depth_m}" /></label>
                                      </div>
                                      <div style="display:flex;align-items:center;gap:6px;">
                                        <button type="button" class="fp-pop-chip ${dimsM.snap_enabled ? "active" : ""}" id="toggleSnapBtn" style="flex:1;">Snap ${dimsM.snap_enabled ? "Aan" : "Uit"}</button>
                                        ${
                                          dimsM.snap_enabled
                                            ? `<select id="snapStepSelect" class="fp-pop-select">
                                                <option value="10" ${dimsM.snap_step_cm === 10 ? "selected" : ""}>10 cm</option>
                                                <option value="25" ${dimsM.snap_step_cm === 25 ? "selected" : ""}>25 cm</option>
                                                <option value="50" ${dimsM.snap_step_cm === 50 ? "selected" : ""}>50 cm</option>
                                              </select>`
                                            : ""
                                        }
                                      </div>
                                      <label class="fp-pop-field">Voorzijde / Raamkant
                                        <select id="frontEdgeSelect" class="fp-pop-select" style="width:100%;">
                                          ${Object.entries(FRONT_EDGE_LABELS)
                                            .map(
                                              ([k, lbl]) =>
                                                `<option value="${k}" ${activeFloor.front_edge === k ? "selected" : ""}>${this._escapeHtml(lbl)}</option>`
                                            )
                                            .join("")}
                                        </select>
                                      </label>
                                    </div>
                                    <div class="fp-pop-sep fp-desktop-only"></div>
                                    <div class="fp-desktop-only" style="display:flex;flex-direction:column;gap:2px;">
                                      ${
                                        (activeFloor.rooms || []).length > 0
                                          ? `<button type="button" class="fp-pop-row" id="toggleAllLockBtn">
                                              <span>${allLockedM ? "Alle kamers ontgrendelen" : "Alle kamers vergrendelen"}</span>
                                            </button>`
                                          : ""
                                      }
                                      <button type="button" class="fp-pop-row" id="saveFloorplansBtn" ${this._savingFloorplans ? "disabled" : ""}>
                                        <span>${this._savingFloorplans ? "Opslaan..." : "Nu opslaan"}</span>
                                      </button>
                                      <button type="button" class="fp-pop-row danger" id="deleteFloorBtn">
                                        <span>Verwijder verdieping</span>
                                      </button>
                                    </div>
                                  </div>`;
                                })()
                              : ""
                          }
                        </div>

                        <button type="button" class="fp-tb-btn fp-tb-icon fp-desktop-only" id="toggleFpFullscreenBtn" title="Volledig scherm" aria-label="Volledig scherm">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                        </button>
                      </div>`
                    : ""
                }
              </div>

              ${
                this._fpAddFloorOpen
                  ? `<div class="fp-inline-bar hc-step-enter">
                      <input type="text" id="newFloorNameInput" placeholder="Naam verdieping (bijv. Eerste verdieping)..." value="${this._escapeHtml(this._newFloorName)}" style="flex:1;min-width:180px;" />
                      <button type="button" class="btn-primary" id="addFloorBtn">Toevoegen</button>
                      <button type="button" class="btn-secondary" id="fpAddFloorCancelBtn">Sluit</button>
                    </div>`
                  : ""
              }`
            : activeFloor
              ? (() => {
                  const fsDims = this._getFloorDims(activeFloor);
                  return `<header class="fp-fs-topbar hc-dock-top" role="toolbar" aria-label="2D editor balk">
                    <div class="fp-fs-tb-group fp-fs-tb-left">
                      <button type="button" class="fp-fs-btn ${this._fpFsLeftOpen ? "soft-active" : ""}" id="fpFsLeftBtn" aria-pressed="${this._fpFsLeftOpen ? "true" : "false"}" title="Structuur &amp; invoegen zijbalk">Structuur</button>
                      <select id="fpFsFloorSelect" class="fp-fs-select" aria-label="Actieve verdieping">
                        ${this._floorplans
                          .map(
                            (f) => `<option value="${this._escapeHtml(f.id)}" ${activeFloor.id === f.id ? "selected" : ""}>${this._escapeHtml(f.name)}</option>`
                          )
                          .join("")}
                      </select>
                      <span class="fp-fs-sep fp-desktop-only" aria-hidden="true"></span>
                      <div class="fp-fs-tb-pair fp-desktop-only">
                        <button type="button" class="fp-fs-btn fp-fs-icon" id="fpFsUndoBtn" title="Ongedaan maken (Ctrl+Z)" aria-label="Ongedaan maken" ${!this._fpHistoryPast?.length ? "disabled" : ""}>↶</button>
                        <button type="button" class="fp-fs-btn fp-fs-icon" id="fpFsRedoBtn" title="Opnieuw uitvoeren (Ctrl+Y)" aria-label="Opnieuw uitvoeren" ${!this._fpHistoryFuture?.length ? "disabled" : ""}>↷</button>
                      </div>
                    </div>
                    <div class="fp-fs-modes" role="group" aria-label="Bewerkingsmodus">
                      <button type="button" class="fp-fs-btn ${this._editorMode === "rooms" && !this._fpPanMode ? "active" : ""}" data-fs-mode="rooms" title="Kamers bewerken">Kamers</button>
                      <button type="button" class="fp-fs-btn ${this._editorMode === "draw" && !this._fpPanMode ? "active" : ""}" data-fs-mode="draw" title="Kamer tekenen">Tekenen</button>
                      <button type="button" class="fp-fs-btn ${this._editorMode === "openings" && !this._fpPanMode ? "active" : ""}" data-fs-mode="openings" title="Deur of raam plaatsen">Deur/Raam</button>
                      <button type="button" class="fp-fs-btn ${this._editorMode === "devices" && !this._fpPanMode ? "active" : ""}" data-fs-mode="devices" title="Apparaten plaatsen">Apparaten</button>
                      <button type="button" class="fp-fs-btn ${this._editorMode === "select" && !this._fpPanMode ? "active" : ""}" data-fs-mode="select" title="Selecteer voor prompt">Select</button>
                      <button type="button" class="fp-fs-btn ${this._fpPanMode ? "active" : ""}" id="fpFsPanBtn" title="Verschuif beeld">Pan</button>
                    </div>
                    <div class="fp-fs-tb-group fp-fs-tb-right">
                      <span class="fp-fs-meta">${fsDims.width_m}×${fsDims.depth_m}m · ${(activeFloor.rooms || []).length}k</span>
                      <div class="fp-fs-tb-seg fp-desktop-only">
                        <button type="button" class="fp-fs-btn ${this._fpQuickPromptCopied ? "soft-active" : ""}" id="fpFsPromptBtn" title="Kopieer de volledige plattegrond als prompt voor je LLM">${this._fpQuickPromptCopied ? "Gekopieerd" : "Prompt"}</button>
                        <button type="button" class="fp-fs-btn" id="fpFsAiBtn" title="Importeer aangepaste JSON uit je LLM">Import</button>
                      </div>
                      <button type="button" class="fp-fs-btn ${this._fpFsDrawerOpen ? "soft-active" : ""}" id="fpFsDrawerBtn" aria-pressed="${this._fpFsDrawerOpen ? "true" : "false"}">Eigenschappen</button>
                      <button type="button" class="fp-fs-close" id="fpFsCloseBtn" title="Sluit volledig scherm (Esc)">Sluit <span class="fp-fs-esc">(Esc)</span></button>
                    </div>
                  </header>
                  ${
                    this._fpAddFloorOpen
                      ? `<div class="fp-inline-bar fp-fs-subbar hc-dock-top">
                          <input type="text" id="newFloorNameInput" placeholder="Naam verdieping (bijv. Eerste verdieping)..." value="${this._escapeHtml(this._newFloorName)}" style="flex:1;min-width:180px;" />
                          <button type="button" class="btn-primary" id="addFloorBtn">Toevoegen</button>
                          <button type="button" class="btn-secondary" id="fpAddFloorCancelBtn">Sluit</button>
                        </div>`
                      : ""
                  }`;
                })()
              : ""
        }

        ${
          !activeFloor
            ? `<div class="fp-empty-state">
                <h2 class="step-title">Start met je eerste verdieping</h2>
                <p class="step-sub">Maak een verdieping aan zoals Begane grond of Zolder om kamers en apparaten in kaart te brengen.</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;max-width:420px;margin-top:6px;">
                  <input type="text" id="fpEmptyFloorInput" placeholder="Bijv. Begane grond" value="${this._escapeHtml(this._newFloorName)}" style="flex:1;min-width:180px;" />
                  <button type="button" class="btn-primary" id="fpEmptyCreateFloorBtn">Aanmaken</button>
                </div>
              </div>`
            : (() => {
                const dims = this._getFloorDims(activeFloor);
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

                const visibleDevices = (activeFloor.devices || []).filter((dev) => {
                  if (this._fpDomainFilter === "all") return true;
                  const ent = this._entities.find((e) => e.entity_id === dev.entity_id);
                  return this._getDeviceDomainVisual(dev.entity_id, ent?.domain).category === this._fpDomainFilter;
                });

                const minPinDist =
                  this._fpLabelMode === "pins" ? 30 : this._fpLabelMode === "names" ? 44 : 54;
                const estW = Math.max(480, Math.round((this._fpCanvasPx.w * this._fpZoomPct) / 100));
                const estH = Math.max(320, Math.round(estW * (dims.depth_m / dims.width_m)));
                const pinLayouts = new Map(
                  this._computeDevicePinLayout(visibleDevices, estW, estH, minPinDist).map((item) => [
                    item.entity_id,
                    item,
                  ])
                );

                return `
          ${
            this._fpShowOverlayPanel
              ? `<div class="fp-inline-bar ${this._fpFullscreen ? "fp-fs-subbar hc-dock-top" : ""}" style="justify-content:space-between;">
                  <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;flex:1;min-width:220px;">
                    <input type="file" id="fpOverlayFileInput" accept="image/*" style="display:none;" />
                    <button class="btn-secondary" id="fpOverlayUploadBtn" style="padding:5px 10px;">Upload foto</button>
                    <input type="text" id="fpOverlayUrlInput" placeholder="Of plak afbeeldings-URL..." value="${this._escapeHtml(activeFloor.bg_image && !String(activeFloor.bg_image).startsWith("data:") ? activeFloor.bg_image : "")}" style="flex:1;min-width:160px;max-width:280px;padding:5px 8px;font-size:11px;" />
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                    <label style="font-size:11px;display:flex;align-items:center;gap:6px;">
                      <span>Dekking</span> <strong style="font-family:monospace;min-width:34px;">${typeof activeFloor.bg_opacity === "number" ? activeFloor.bg_opacity : 35}%</strong>
                      <input type="range" id="fpOverlayOpacity" min="0" max="100" step="1" value="${typeof activeFloor.bg_opacity === "number" ? activeFloor.bg_opacity : 35}" style="width:96px;accent-color:var(--hc-accent);" />
                    </label>
                    <div class="chip-row">
                      <button class="chip-btn ${(activeFloor.bg_fit || "contain") === "contain" ? "soft-active" : ""}" data-bg-fit="contain">Passend</button>
                      <button class="chip-btn ${activeFloor.bg_fit === "cover" ? "soft-active" : ""}" data-bg-fit="cover">Vullend</button>
                    </div>
                    ${activeFloor.bg_image ? `<button class="btn-secondary" id="fpOverlayClearBtn" style="padding:4px 8px;color:#e11d48;">Wis</button>` : ""}
                  </div>
                </div>`
              : ""
          }

          ${
            this._fpShowFurniturePanel
              ? (() => {
                  const selFurn = (activeFloor.furniture || []).find((f) => f.id === this._fpSelectedFurnitureId) || null;
                  return `<div class="fp-inline-bar ${this._fpFullscreen ? "fp-fs-subbar hc-dock-top" : ""}" style="justify-content:space-between;">
                    <div class="chip-row" style="gap:4px;">
                      ${this._getFurniturePresets()
                        .map(
                          (p) =>
                            `<button type="button" class="chip-btn" data-add-furn="${p.kind}" style="padding:3px 8px;font-size:11px;">+ ${this._escapeHtml(p.label)}</button>`
                        )
                        .join("")}
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                      ${
                        selFurn
                          ? `<div style="display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border-radius:6px;border:1px solid var(--hc-border-strong);background:var(--hc-surface);">
                              <input type="text" id="fpFurnLabelInput" value="${this._escapeHtml(selFurn.label || "")}" placeholder="${this._escapeHtml(this._getFurnitureDefaultLabel(selFurn.kind))}" style="width:92px;padding:2px 5px;font-size:11px;" />
                              <button type="button" class="btn-secondary" id="fpFurnRotateBtn" title="Draai 90°" style="padding:2px 6px;font-size:11px;">↻</button>
                              <button type="button" class="btn-secondary" id="fpFurnShrinkBtn" title="Kleiner" style="padding:2px 6px;font-size:11px;">−</button>
                              <button type="button" class="btn-secondary" id="fpFurnGrowBtn" title="Groter" style="padding:2px 6px;font-size:11px;">+</button>
                              <button type="button" class="btn-secondary" id="fpFurnDeleteBtn" title="Verwijder" style="padding:2px 6px;font-size:11px;color:#e11d48;">Wis</button>
                            </div>`
                          : ""
                      }
                      <button type="button" class="btn-secondary" id="fpFurnLayerToggleBtn" style="padding:3px 8px;font-size:11px;">
                        ${this._fpShowFurnitureLayer ? "Zichtbaar" : "Verborgen"}
                      </button>
                    </div>
                  </div>`;
                })()
              : ""
          }

          ${
            this._editorMode === "openings"
              ? `<div class="fp-inline-bar ${this._fpFullscreen ? "fp-fs-subbar hc-dock-top" : ""}" style="justify-content:space-between;">
                  <span class="meta">Klik op een muur om een ${this._fpOpeningKind === "door" ? "deur" : "raam"} te plaatsen, of op een opening om te verwijderen.</span>
                  <div class="fp-seg">
                    <button type="button" class="fp-seg-btn ${this._fpOpeningKind === "door" ? "active" : ""}" data-opening-kind="door">Deur</button>
                    <button type="button" class="fp-seg-btn ${this._fpOpeningKind === "window" ? "active" : ""}" data-opening-kind="window">Raam</button>
                  </div>
                </div>`
              : ""
          }

          ${
            this._editorMode === "select"
              ? (() => {
                  const selOnFloor = (activeFloor.devices || []).filter((d) =>
                    this._selectedIds.has(d.entity_id)
                  ).length;
                  return `<div class="fp-inline-bar ${this._fpFullscreen ? "fp-fs-subbar hc-dock-top" : ""}" style="justify-content:space-between;">
                    <span class="meta">${selOnFloor} op deze verdieping · <strong style="color:var(--primary-text-color);">${this._selectedIds.size}</strong> totaal gekozen</span>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      ${selOnFloor > 0 ? `<button class="btn-secondary" id="clearFloorSelBtn" style="padding:5px 10px;">Wis verdieping</button>` : ""}
                      <button class="btn-primary" id="sendFloorSelBtn" style="padding:5px 12px;">Naar Studio (${this._selectedIds.size})</button>
                    </div>
                  </div>`;
                })()
              : ""
          }

          ${
            this._armedEntityId
              ? `<div class="fp-inline-bar ${this._fpFullscreen ? "fp-fs-subbar hc-dock-top" : ""}" style="justify-content:space-between;border-color:var(--hc-accent-border);">
                  <span class="meta">Tik op de plattegrond om <strong style="color:var(--primary-text-color);">${this._escapeHtml(this._armedEntityId)}</strong> te plaatsen.</span>
                  <button class="btn-secondary" id="cancelArmedBtn" style="padding:4px 10px;">Annuleer</button>
                </div>`
              : ""
          }

          <div class="fp-layout ${this._fpFullscreen ? `${this._fpFsLeftOpen ? "has-fs-left" : ""} ${this._fpFsDrawerOpen ? "has-fs-right" : ""}` : ""}">
            ${
              this._fpFullscreen && this._fpFsLeftOpen
                ? `<aside class="fp-fs-left" aria-label="Structuur en invoegen">
                    <div class="fp-side-tabs" role="tablist" aria-label="Linker zijbalk">
                      <button type="button" class="fp-side-tab ${this._fpFsLeftTab === "structure" ? "active" : ""}" data-fp-fs-left-tab="structure" role="tab" aria-selected="${this._fpFsLeftTab === "structure"}">Structuur</button>
                      <button type="button" class="fp-side-tab ${this._fpFsLeftTab === "insert" ? "active" : ""}" data-fp-fs-left-tab="insert" role="tab" aria-selected="${this._fpFsLeftTab === "insert"}">Invoegen</button>
                    </div>
                    <div class="fp-fs-left-scroll">
                      ${
                        this._fpFsLeftTab === "structure"
                          ? `<div class="fp-fs-section">
                              <div class="fp-fs-sec-label">Kamers (${(activeFloor.rooms || []).length})</div>
                              ${
                                (activeFloor.rooms || []).length === 0
                                  ? `<p class="meta" style="margin:2px 0;font-size:11.5px;">Nog geen kamers. Open Invoegen om te starten.</p>`
                                  : `<div class="fp-fs-tree">
                                      ${(activeFloor.rooms || [])
                                        .map((rm) => {
                                          const isSel = this._selectedRoomId === rm.id;
                                          const wStr = this._formatPhysSpan(rm.width, dims.width_m, dims.unit);
                                          const hStr = this._formatPhysSpan(rm.height, dims.depth_m, dims.unit);
                                          return `<button type="button" class="fp-fs-tree-item ${isSel ? "active" : ""}" data-fp-fs-select-room="${this._escapeHtml(rm.id)}">
                                            <span class="fp-fs-tree-name">${this._escapeHtml(rm.area_name || rm.area_id || "Kamer")}${rm.locked ? " · Slot" : ""}</span>
                                            <span class="fp-fs-tree-dims">${this._escapeHtml(wStr)}×${this._escapeHtml(hStr)}</span>
                                          </button>`;
                                        })
                                        .join("")}
                                    </div>`
                              }
                            </div>
                            <div class="fp-fs-section fp-fs-section-sep">
                              <div class="fp-fs-sec-label">Overzicht</div>
                              <div class="fp-fs-stat-row"><span>Openingen</span><strong>${(activeFloor.openings || []).length}</strong></div>
                              <div class="fp-fs-stat-row"><span>Apparaten</span><strong>${(activeFloor.devices || []).length}</strong></div>
                              <div class="fp-fs-stat-row"><span>Meubilair</span><strong>${(activeFloor.furniture || []).length}</strong></div>
                            </div>`
                          : `<div class="fp-fs-section">
                              <div class="fp-fs-sec-label">Ruimte &amp; wanden</div>
                              <button type="button" class="btn-primary" id="fpFsAddRoomBtn" style="width:100%;justify-content:center;font-size:12px;padding:8px 10px;">+ Kamer toevoegen (vorm)</button>
                              <div class="fp-fs-grid2">
                                <button type="button" class="btn-secondary" data-fp-fs-opening="door" style="justify-content:center;font-size:11.5px;padding:7px 8px;">Deur</button>
                                <button type="button" class="btn-secondary" data-fp-fs-opening="window" style="justify-content:center;font-size:11.5px;padding:7px 8px;">Raam</button>
                              </div>
                            </div>
                            <div class="fp-fs-section fp-fs-section-sep">
                              <div class="fp-fs-sec-label">Meubilair (optioneel)</div>
                              <div class="fp-fs-grid2">
                                ${this._getFurniturePresets()
                                  .map(
                                    (p) =>
                                      `<button type="button" class="fp-fs-mini-btn" data-add-furn="${p.kind}">+ ${this._escapeHtml(p.label)}</button>`
                                  )
                                  .join("")}
                              </div>
                            </div>
                            <div class="fp-fs-section fp-fs-section-sep">
                              <div class="fp-fs-sec-label">Weergave</div>
                              <label class="fp-fs-check"><span>Sfeerlicht</span><input type="checkbox" id="fpFsAmbientChk" ${this._fpAmbientLighting ? "checked" : ""} /></label>
                              <label class="fp-fs-check"><span>Meubilair tonen</span><input type="checkbox" id="fpFsFurnLayerChk" ${this._fpShowFurnitureLayer ? "checked" : ""} /></label>
                              <label class="fp-fs-check"><span>Snap (${dims.snap_step_cm} cm)</span><input type="checkbox" id="fpFsSnapChk" ${dims.snap_enabled ? "checked" : ""} /></label>
                              <div class="fp-fs-grid2" style="margin-top:4px;">
                                <button type="button" class="fp-fs-mini-btn ${this._fpShowOverlayPanel || activeFloor.bg_image ? "active" : ""}" id="fpFsOverlayBtn">Foto</button>
                                <button type="button" class="fp-fs-mini-btn ${document.fullscreenElement ? "active" : ""}" id="fpFsBrowserBtn">Volledig</button>
                              </div>
                            </div>`
                      }
                    </div>
                    <div class="fp-fs-left-foot">
                      <button type="button" class="fp-fs-add-floor" id="fpFsAddFloorBtn">+ Verdieping toevoegen</button>
                    </div>
                  </aside>`
                : ""
            }
            <div class="fp-canvas-col">
              <div class="fp-scroll-viewport">
                <div class="fp-zoom-stage" style="width:${this._fpFitStagePx > 0 ? `${Math.round((this._fpFitStagePx * this._fpZoomPct) / 100)}px` : `${this._fpZoomPct}%`};min-width:0;max-width:none;margin:auto;flex-shrink:0;">
                  <div class="fp-ruler-x">
                    ${ticksX.map((t) => `<span>${this._escapeHtml(t)}</span>`).join("")}
                  </div>
                  ${
                    activeFloor.front_edge === "top"
                      ? `<div class="fp-front-edge-outer">Voorzijde / Raamkant</div>`
                      : ""
                  }
                  <div style="display:flex;align-items:stretch;gap:6px;">
                    <div class="fp-ruler-y">
                      ${ticksY.map((t) => `<span>${this._escapeHtml(t)}</span>`).join("")}
                    </div>
                    ${
                      activeFloor.front_edge === "left"
                        ? `<div class="fp-front-edge-outer-vert">Voorzijde / Raamkant</div>`
                        : ""
                    }
                    <div id="floorplanCanvas" class="fp-canvas" data-front="${this._escapeHtml(activeFloor.front_edge || "bottom")}" style="flex:1;aspect-ratio:${dims.width_m}/${dims.depth_m};background-size:${gridPctX}% ${gridPctY}%;${this._fpPanMode ? "cursor:grab;" : this._editorMode === "select" || this._editorMode === "draw" || this._editorMode === "openings" ? "cursor:crosshair;" : ""}">
                      ${
                        activeFloor.bg_image
                          ? `<img class="fp-bg-overlay" src="${this._escapeHtml(activeFloor.bg_image)}" alt="" style="opacity:${(typeof activeFloor.bg_opacity === "number" ? activeFloor.bg_opacity : 35) / 100};object-fit:${activeFloor.bg_fit === "cover" ? "cover" : "contain"};" />`
                          : ""
                      }
                      ${this._renderFloorTexturesSvg(activeFloor)}
                      ${this._renderAmbientShaderSvg(activeFloor, visibleDevices)}
                      ${
                        showEmptyRoomsOverlay
                          ? `<div class="fp-canvas-empty">
                              <strong>Nog geen kamers op ${this._escapeHtml(activeFloor.name)}</strong>
                              <span class="meta">Teken zelf een kamer of laat AI de indeling op schaal neerzetten.</span>
                              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px;">
                                <button type="button" class="btn-secondary" id="fpEmptyDrawBtn">Zelf kamer tekenen</button>
                                <button type="button" class="btn-primary" id="fpEmptyAiBtn">Laten maken met AI</button>
                              </div>
                            </div>`
                          : ""
                      }
                      ${
                        this._fpShowFurnitureLayer
                          ? (activeFloor.furniture || [])
                              .map((item) => {
                                const isSelFurn = this._fpSelectedFurnitureId === item.id;
                                const label = (item.label && String(item.label).trim()) || this._getFurnitureDefaultLabel(item.kind);
                                const canDrag =
                                  !this._fpPanMode &&
                                  this._editorMode !== "locked" &&
                                  this._editorMode !== "select" &&
                                  this._editorMode !== "draw" &&
                                  this._editorMode !== "openings";
                                return `<div class="fp-furn-item" data-furn-id="${this._escapeHtml(item.id)}" title="${this._escapeHtml(label)} (sleep om te verplaatsen)" style="position:absolute;left:${item.x}%;top:${item.y}%;width:${item.width}%;height:${item.height}%;display:flex;align-items:center;justify-content:center;color:var(--secondary-text-color,#475569);z-index:${canDrag ? 3 : 2};cursor:${canDrag ? "grab" : "default"};pointer-events:${canDrag ? "auto" : "none"};${isSelFurn ? "outline:1.5px solid var(--hc-accent,#0284c7);border-radius:3px;" : ""}">${this._renderFurnitureGraphic(item.kind)}<span style="position:absolute;pointer-events:none;font-size:8px;font-weight:600;padding:0 3px;border-radius:3px;background:color-mix(in srgb, var(--hc-surface) 80%, transparent);max-width:92%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._escapeHtml(label)}</span></div>`;
                              })
                              .join("")
                          : ""
                      }
                      <div id="fpGuidesLayer" style="position:absolute;inset:0;pointer-events:none;z-index:6;"></div>
                      <div id="fpDrawBox" style="display:none;position:absolute;pointer-events:none;z-index:6;border:2px dashed var(--hc-accent);background:var(--hc-accent-soft);border-radius:4px;align-items:center;justify-content:center;"></div>
                      <div id="fpSelectBox" style="display:none;position:absolute;pointer-events:none;z-index:20;border:1px dashed var(--hc-accent);background:var(--hc-accent-soft);border-radius:4px;"></div>
                      <svg id="fpPolyRoomsSvg" viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;">
                        ${(activeFloor.rooms || [])
                          .filter((room) => Array.isArray(room.points) && room.points.length >= 3)
                          .map((room) => {
                            const isSel = selectedRoom?.id === room.id;
                            const isProtected = this._editorMode !== "rooms" || Boolean(room.locked);
                            const roomColor = this._escapeHtml(room.color || "#0284c7");
                            const ptsStr = room.points.map((p) => `${p.x},${p.y}`).join(" ");
                            return `<polygon
                              class="fp-room-poly-shape ${isSel ? "selected" : ""}"
                              data-room-id="${this._escapeHtml(room.id)}"
                              points="${ptsStr}"
                              fill="${roomColor}"
                              fill-opacity="${isSel ? "0.18" : "0.1"}"
                              stroke="${roomColor}"
                              stroke-width="${isSel ? "3.2" : "2.4"}"
                              stroke-linejoin="round"
                              vector-effect="non-scaling-stroke"
                              style="pointer-events:${this._fpPanMode || this._editorMode === "draw" || this._editorMode === "openings" ? "none" : "all"};cursor:${isProtected ? "pointer" : "move"};"
                            />`;
                          })
                          .join("")}
                      </svg>
                      ${(activeFloor.rooms || [])
                        .map((room) => {
                          const isSel = selectedRoom?.id === room.id;
                          const isPoly = Array.isArray(room.points) && room.points.length >= 3;
                          const isEditingVerts = isSel && this._fpEditVerticesRoomId === room.id && !room.locked && this._editorMode === "rooms";
                          const label = room.area_name || room.area_id || "Kamer";
                          const isProtected = this._editorMode !== "rooms" || Boolean(room.locked);
                          const spanW = this._formatPhysSpan(room.width, dims.width_m, dims.unit);
                          const spanH = this._formatPhysSpan(room.height, dims.depth_m, dims.unit);
                          const roomColor = this._escapeHtml(room.color || "#0284c7");
                          const handlesHtml =
                            !isProtected && isSel && !isEditingVerts
                              ? ["nw", "n", "ne", "e", "se", "s", "sw", "w"]
                                  .map(
                                    (dir) =>
                                      `<div class="fp-resize-handle fp-rh-${dir}" data-resize-dir="${dir}" data-resize-room="${this._escapeHtml(room.id)}" title="Sleep om kamer te schalen"></div>`
                                  )
                                  .join("")
                              : "";
                          const vertexHtml = isEditingVerts
                            ? (() => {
                                const pts = this._getRoomPolyPoints(room);
                                const dots = pts
                                  .map((pt, idx) => {
                                    const isPtSel = this._fpSelectedVertexIdx === idx;
                                    return `<div class="fp-vertex-handle ${isPtSel ? "is-selected" : ""}" data-vertex-room="${this._escapeHtml(room.id)}" data-vertex-idx="${idx}" style="left:${pt.x}%;top:${pt.y}%;" title="Selecteer of sleep punt (dubbelklik of Delete om te verwijderen)"></div>`;
                                  })
                                  .join("");
                                const mids = pts
                                  .map((pt, idx) => {
                                    const next = pts[(idx + 1) % pts.length];
                                    const mx = (pt.x + next.x) / 2;
                                    const my = (pt.y + next.y) / 2;
                                    return `<button type="button" class="fp-vertex-mid" data-mid-room="${this._escapeHtml(room.id)}" data-mid-idx="${idx}" style="left:${mx}%;top:${my}%;" title="Voeg hoekpunt toe op deze muur">+</button>`;
                                  })
                                  .join("");
                                return dots + mids;
                              })()
                            : "";
                          if (isPoly) {
                            return `
                              <div
                                class="fp-room fp-room-poly-box ${isSel ? "selected" : ""}"
                                data-room-box="${this._escapeHtml(room.id)}"
                                style="left:${room.x}%;top:${room.y}%;width:${room.width}%;height:${room.height}%;border:${isSel && !isEditingVerts ? `1px dashed ${roomColor}88` : "none"};background:transparent;box-shadow:none;pointer-events:none;z-index:${isSel ? 3 : 2};"
                              >
                                <div class="fp-room-label">
                                  <strong>${this._escapeHtml(label)}${room.locked ? " · slot" : ""}</strong>
                                  <span class="fp-zone-tag">${this._escapeHtml(spanW)} × ${this._escapeHtml(spanH)}</span>
                                  ${room.zone_name ? `<span class="fp-zone-tag">${this._escapeHtml(room.zone_name)}</span>` : ""}
                                </div>
                                ${handlesHtml ? `<div style="pointer-events:auto;">${handlesHtml}</div>` : ""}
                              </div>
                              ${vertexHtml}`;
                          }
                          return `
                            <div
                              class="fp-room ${isSel ? "selected" : ""} ${isProtected ? "locked" : ""}"
                              data-room-id="${this._escapeHtml(room.id)}"
                              style="left:${room.x}%;top:${room.y}%;width:${room.width}%;height:${room.height}%;border-color:${roomColor};background:${roomColor}14;box-shadow:${isSel ? `inset 0 0 0 1.5px ${roomColor}45, 0 0 0 1.5px var(--hc-accent, #03a9f4)` : `inset 0 0 0 1px ${roomColor}25`};"
                            >
                              <div class="fp-room-label">
                                <strong>${this._escapeHtml(label)}${room.locked ? " · slot" : ""}</strong>
                                <span class="fp-zone-tag">${this._escapeHtml(spanW)} × ${this._escapeHtml(spanH)}</span>
                                ${room.zone_name ? `<span class="fp-zone-tag">${this._escapeHtml(room.zone_name)}</span>` : ""}
                              </div>
                              ${handlesHtml}
                            </div>
                            ${vertexHtml}`;
                        })
                        .join("")}

                      ${this._renderOpeningsSvg(activeFloor.openings || [], this._editorMode === "openings")}

                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;">
                        ${visibleDevices
                          .map((dev) => {
                            const layout = pinLayouts.get(dev.entity_id);
                            if (!layout || layout.offsetPx <= 4) return "";
                            const ent = this._entities.find((e) => e.entity_id === dev.entity_id);
                            const vis = this._getDeviceDomainVisual(dev.entity_id, ent?.domain);
                            return `<line x1="${layout.anchorX}" y1="${layout.anchorY}" x2="${layout.displayX}" y2="${layout.displayY}" stroke="${vis.color}" stroke-width="0.35" stroke-dasharray="0.9 0.7" stroke-opacity="0.85" /><circle cx="${layout.anchorX}" cy="${layout.anchorY}" r="0.55" fill="${vis.color}" fill-opacity="0.9" />`;
                          })
                          .join("")}
                      </svg>

                      ${visibleDevices
                        .map((dev) => {
                          const ent = this._entities.find((e) => e.entity_id === dev.entity_id);
                          const label = ent ? ent.name : dev.entity_id;
                          const vis = this._getDeviceDomainVisual(dev.entity_id, ent?.domain);
                          const layout = pinLayouts.get(dev.entity_id) || {
                            displayX: dev.x,
                            displayY: dev.y,
                          };
                          const isSelDev = this._selectedDeviceId === dev.entity_id;
                          const isPromptSel = this._selectedIds.has(dev.entity_id);
                          const cLabel =
                            dims.unit === "cm"
                              ? `${this._pctToPhys(dev.x, dims.width_m, "cm")}×${this._pctToPhys(dev.y, dims.depth_m, "cm")}cm`
                              : `${this._pctToPhys(dev.x, dims.width_m, "m").toFixed(1)},${this._pctToPhys(dev.y, dims.depth_m, "m").toFixed(1)}m`;

                          const edgeX = layout.displayX > 72 ? "right" : layout.displayX < 28 ? "left" : "center";
                          const edgeY = layout.displayY < 16 ? "bottom" : "top";

                          const glowStyle =
                            ent?.state === "on" && vis.category === "light"
                              ? "box-shadow:0 0 0 5px rgba(245,158,11,0.22),0 0 14px 3px rgba(245,158,11,0.4);"
                              : ent?.state === "on" && vis.category === "sensor"
                                ? "box-shadow:0 0 0 4px rgba(14,165,233,0.22),0 0 12px 2px rgba(14,165,233,0.38);"
                                : "";
                          const unavailStyle =
                            ent?.state === "unavailable" ? "opacity:0.5;border-style:dashed;" : "";

                          return `
                            <div
                              class="fp-pin-wrap ${isSelDev ? "selected" : ""} ${isPromptSel ? "prompt-selected" : ""}"
                              data-dev-id="${this._escapeHtml(dev.entity_id)}"
                              style="left:${layout.displayX}%;top:${layout.displayY}%;${this._editorMode === "select" ? "cursor:pointer;" : ""}"
                              title="${this._escapeHtml(label)} — ${this._escapeHtml(cLabel)}"
                            >
                              <div class="fp-pin-btn" style="border-color:${isPromptSel ? "var(--hc-accent)" : vis.color};color:${isPromptSel ? "var(--hc-accent)" : vis.color};position:relative;${glowStyle}${unavailStyle}">
                                ${this._domainIconSvg(vis.category, 13)}
                                ${isPromptSel ? `<span class="fp-pin-check">✓</span>` : ""}
                              </div>
                              ${
                                this._fpLabelMode === "names"
                                  ? `<span class="fp-pin-caption">${this._escapeHtml(label)}</span>`
                                  : this._fpLabelMode === "full"
                                    ? `<span class="fp-pin-caption">${this._escapeHtml(label)} <span style="opacity:0.7;font-family:monospace;">${this._escapeHtml(cLabel)}</span></span>`
                                    : ""
                              }
                              <div class="fp-pin-tooltip" data-edge-x="${edgeX}" data-edge-y="${edgeY}">
                                <strong>${this._escapeHtml(label)}</strong> · <span style="font-family:monospace;">${this._escapeHtml(cLabel)}</span>
                              </div>
                            </div>`;
                        })
                        .join("")}
                    </div>
                    ${
                      activeFloor.front_edge === "right"
                        ? `<div class="fp-front-edge-outer-vert">Voorzijde / Raamkant</div>`
                        : ""
                    }
                  </div>
                  ${
                    !activeFloor.front_edge || activeFloor.front_edge === "bottom"
                      ? `<div class="fp-front-edge-outer" style="margin-top:4px;">Voorzijde / Raamkant</div>`
                      : ""
                  }
                </div>
              </div>
              ${
                !this._fpFullscreen
                  ? `<div class="fp-canvas-footer">
                      <span class="meta">
                        ${
                          this._editorMode === "rooms"
                            ? `Sleep kamers of hoekpunten · Snap ${dims.snap_enabled ? `${dims.snap_step_cm} cm` : "uit"}`
                            : this._editorMode === "draw"
                              ? "Sleep een rechthoek op het raster om een kamer te tekenen."
                              : this._editorMode === "openings"
                                ? "Klik op een muur om een deur of raam te plaatsen."
                                : this._editorMode === "devices"
                                  ? "Sleep apparaten vrij — kamers staan stil."
                                  : this._editorMode === "select"
                                    ? "Klik apparaten of een kamer om ze naar Context Studio te sturen."
                                    : "Vergrendeld tegen per ongeluk verschuiven."
                        }
                      </span>
                      <div class="fp-zoom-inline">
                        <button type="button" class="fp-tb-btn fp-tb-icon" id="fpZoomOutBtn" aria-label="Zoom uit">−</button>
                        <button type="button" class="fp-tb-btn" id="fpZoomResetBtn" style="font-family:monospace;padding:3px 7px;">${this._fpZoomPct}%</button>
                        <button type="button" class="fp-tb-btn fp-tb-icon" id="fpZoomInBtn" aria-label="Zoom in">+</button>
                      </div>
                    </div>`
                  : `<footer class="fp-fs-bottombar" role="contentinfo">
                      <span class="fp-fs-hint">Sleep kamers of hoekpunten · Ctrl+Z ongedaan maken · Esc sluiten</span>
                      <div class="fp-fs-zoom-controls">
                        <button type="button" class="fp-fs-btn fp-fs-icon" id="fpFsZoomOutBtn" aria-label="Zoom uit">−</button>
                        <span class="fp-fs-zoom-val">${this._fpZoomPct}%</span>
                        <button type="button" class="fp-fs-btn fp-fs-icon" id="fpFsZoomInBtn" aria-label="Zoom in">+</button>
                        <span class="fp-fs-sep" aria-hidden="true"></span>
                        <button type="button" class="fp-fs-btn ${this._fpZoomPct === 100 ? "soft-active" : ""}" id="fpFsFitBtn">Passend</button>
                        <button type="button" class="fp-fs-btn fp-fs-zoom-preset" data-fp-fs-zoom="75">75%</button>
                        <button type="button" class="fp-fs-btn fp-fs-zoom-preset" data-fp-fs-zoom="100">100%</button>
                        <button type="button" class="fp-fs-btn fp-fs-zoom-preset" data-fp-fs-zoom="125">125%</button>
                      </div>
                    </footer>`
              }
            </div>

            <aside class="fp-sidebar ${this._fpFullscreen && this._fpFsDrawerOpen ? "is-open hc-drawer-right" : ""}">
              ${
                this._fpFullscreen && this._fpFsDrawerOpen
                  ? `<div class="fp-fs-drawer-head">
                      <strong>Eigenschappen</strong>
                      <button type="button" class="fp-fs-btn fp-fs-icon" id="fpFsDrawerCloseBtn" aria-label="Sluit eigenschappen">✕</button>
                    </div>`
                  : ""
              }

              <div class="fp-side-tabs" role="tablist" aria-label="Zijpaneel">
                <button type="button" class="fp-side-tab ${this._fpSidebarTab === "inspect" ? "active" : ""}" data-fp-side-tab="inspect" role="tab" aria-selected="${this._fpSidebarTab === "inspect"}">
                  Selectie
                </button>
                <button type="button" class="fp-side-tab ${this._fpSidebarTab === "devices" ? "active" : ""}" data-fp-side-tab="devices" role="tab" aria-selected="${this._fpSidebarTab === "devices"}">
                  Apparaten (${activeFloor.devices?.length || 0})
                </button>
              </div>

              ${
                this._fpSidebarTab === "inspect"
                  ? `<div class="fp-side-scroll">
                      ${
                        selectedDevice
                          ? `<div class="fp-side-block">
                              <div class="actions">
                                <div style="min-width:0;flex:1;">
                                  <strong style="font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._escapeHtml(selectedDeviceEnt ? selectedDeviceEnt.name : selectedDevice.entity_id)}</strong>
                                  <span class="meta" style="font-size:10.5px;font-family:monospace;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._escapeHtml(selectedDevice.entity_id)}</span>
                                </div>
                                <button class="btn-secondary" id="removeSelectedDeviceBtn" style="padding:4px 8px;color:#e11d48;">Wis</button>
                              </div>
                              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11px;">
                                <label>X (${dims.unit})<input type="number" id="devXInput" ${this._editorMode === "locked" ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedDevice.x, dims.width_m, dims.unit)}" /></label>
                                <label>Y (${dims.unit})<input type="number" id="devYInput" ${this._editorMode === "locked" ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedDevice.y, dims.depth_m, dims.unit)}" /></label>
                              </div>
                            </div>`
                          : ""
                      }

                      ${
                        selectedRoom
                          ? `<div class="fp-side-block">
                              <div class="actions">
                                <strong style="font-size:13px;">${this._escapeHtml(selectedRoom.area_name || selectedRoom.area_id || "Kamer")}</strong>
                                <div style="display:flex;gap:5px;">
                                  <button class="btn-secondary" id="toggleRoomLockBtn" style="padding:4px 8px;font-size:11px;">${selectedRoom.locked ? "Ontgrendel" : "Slot"}</button>
                                  <button class="btn-secondary" id="deleteRoomBtn" style="padding:4px 8px;font-size:11px;color:#e11d48;">Wis</button>
                                </div>
                              </div>
                              <label class="field-lbl">Home Assistant Area
                                <select id="roomAreaSelect" class="hc-select" style="padding:6px 8px;font-size:12px;">
                                  <option value="">-- Kies Area --</option>
                                  ${this._areas
                                    .map(
                                      (a) =>
                                        `<option value="${this._escapeHtml(a.id)}" ${selectedRoom.area_id === a.id ? "selected" : ""}>${this._escapeHtml(a.name)}</option>`
                                    )
                                    .join("")}
                                </select>
                              </label>
                              <label class="field-lbl">Hoofdzone (optioneel)
                                <input type="text" id="roomZoneInput" placeholder="Bijv. Zolder" value="${this._escapeHtml(selectedRoom.zone_name || "")}" />
                              </label>
                              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11px;">
                                <label>X (${dims.unit})<input type="number" id="roomXInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.x, dims.width_m, dims.unit)}" /></label>
                                <label>Y (${dims.unit})<input type="number" id="roomYInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.y, dims.depth_m, dims.unit)}" /></label>
                                <label>Breedte (${dims.unit})<input type="number" id="roomWInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.width, dims.width_m, dims.unit)}" /></label>
                                <label>Diepte (${dims.unit})<input type="number" id="roomHInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selectedRoom.height, dims.depth_m, dims.unit)}" /></label>
                              </div>

                              <button type="button" class="fp-collapse-toggle" id="fpRoomMoreToggle" aria-expanded="${this._fpRoomMoreOpen ? "true" : "false"}">
                                <span>Vorm &amp; vloer</span>
                                <span>${this._fpRoomMoreOpen ? "−" : "+"}</span>
                              </button>
                              ${
                                this._fpRoomMoreOpen
                                  ? (() => {
                                      const isEditingVerts = this._fpEditVerticesRoomId === selectedRoom.id;
                                      const pts = this._getRoomPolyPoints(selectedRoom);
                                      const hasCustomShape = Array.isArray(selectedRoom.points) && selectedRoom.points.length >= 3;
                                      const selPt =
                                        isEditingVerts &&
                                        this._fpSelectedVertexIdx !== null &&
                                        pts[this._fpSelectedVertexIdx]
                                          ? pts[this._fpSelectedVertexIdx]
                                          : null;
                                      return `<div class="fp-collapse-body">
                                          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                                            <span class="meta" style="font-weight:600;">Vorm &amp; pad</span>
                                            ${
                                              hasCustomShape
                                                ? `<button type="button" class="link-quiet" id="fpResetRectBtn" ${selectedRoom.locked ? "disabled" : ""} style="font-size:10.5px;">Maak rechthoek</button>`
                                                : ""
                                            }
                                          </div>
                                          <button type="button" class="chip-btn ${isEditingVerts ? "soft-active" : ""}" id="toggleEditVerticesBtn" ${selectedRoom.locked ? "disabled" : ""} style="width:100%;justify-content:center;padding:6px 10px;font-size:11px;">
                                            ${isEditingVerts ? "Klaar met punten" : "Punten bewerken"}
                                          </button>
                                          ${
                                            isEditingVerts
                                              ? `<span class="meta" style="font-size:10.5px;line-height:1.4;">Klik op + op een wand om een punt toe te voegen, sleep om te vormen of gebruik de pijltjestoetsen.</span>`
                                              : ""
                                          }
                                          ${
                                            selPt
                                              ? `<div style="border:1px solid var(--hc-border);border-radius:8px;padding:7px;display:flex;flex-direction:column;gap:6px;background:var(--hc-surface-soft);">
                                                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                                                    <span style="font-size:10.5px;font-weight:600;">Punt ${this._fpSelectedVertexIdx + 1} van ${pts.length}</span>
                                                    <button type="button" class="link-quiet" id="fpDeletePtBtn" ${pts.length <= 3 || selectedRoom.locked ? "disabled" : ""} style="font-size:10.5px;color:#e11d48;">Verwijder punt</button>
                                                  </div>
                                                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:10.5px;">
                                                    <label>X (${dims.unit})<input type="number" id="fpPtXInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selPt.x, dims.width_m, dims.unit)}" /></label>
                                                    <label>Y (${dims.unit})<input type="number" id="fpPtYInput" ${selectedRoom.locked ? "disabled" : ""} step="${dims.unit === "cm" ? 10 : 0.1}" value="${this._pctToPhys(selPt.y, dims.depth_m, dims.unit)}" /></label>
                                                  </div>
                                                </div>`
                                              : ""
                                          }
                                          <span class="meta" style="font-weight:600;margin-top:4px;">Vloertextuur</span>
                                          <div class="chip-row" style="gap:4px;">
                                            ${this._getFloorTextureOptions()
                                              .map((opt) => {
                                                const isAct = (selectedRoom.floor_texture || "none") === opt.id;
                                                return `<button type="button" class="chip-btn ${isAct ? "soft-active" : ""}" data-floor-tex="${opt.id}" style="padding:3px 7px;font-size:10.5px;">${this._escapeHtml(opt.label)}</button>`;
                                              })
                                              .join("")}
                                          </div>
                                        </div>`;
                                    })()
                                  : ""
                              }
                            </div>`
                          : !selectedDevice
                            ? `<p class="meta" style="margin:6px 0;">Klik op een kamer of apparaat om de gegevens te bekijken en aan te passen.</p>`
                            : ""
                      }
                      ${
                        groupedZones.length > 0
                          ? `<div class="fp-side-block" style="padding-top:8px;">
                              <span class="meta" style="font-weight:600;">Hoofdzones</span>
                              <span class="meta">${groupedZones.map((g) => `${this._escapeHtml(g.zoneName)} (${this._escapeHtml(g.areaNames.join(" + "))})`).join(" · ")}</span>
                            </div>`
                          : ""
                      }
                    </div>`
                  : `<div class="fp-side-scroll">
                      <input type="text" id="paletteSearchInput" placeholder="Zoek apparaat..." value="${this._escapeHtml(this._devicePaletteSearch)}" />
                      <div class="fp-dev-list">
                        ${deviceCandidates
                          .slice(0, 80)
                          .map((ent) => {
                            const onThisFloor = (activeFloor.devices || []).find((d) => d.entity_id === ent.entity_id);
                            const placedElsewhere = !onThisFloor && placedAllIds.has(ent.entity_id);
                            const vis = this._getDeviceDomainVisual(ent.entity_id, ent.domain);
                            return `
                              <div class="fp-palette-item" draggable="${this._editorMode !== "locked"}" data-drag-entity="${this._escapeHtml(ent.entity_id)}">
                                <span style="width:24px;height:24px;border-radius:999px;border:1.5px solid ${vis.color};color:${vis.color};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                                  ${this._domainIconSvg(vis.category, 12)}
                                </span>
                                <div style="min-width:0;flex:1;">
                                  <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._escapeHtml(ent.name)}</div>
                                  <div class="meta" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                                    ${
                                      onThisFloor
                                        ? `${this._formatPhysSpan(onThisFloor.x, dims.width_m, dims.unit)} × ${this._formatPhysSpan(onThisFloor.y, dims.depth_m, dims.unit)}`
                                        : placedElsewhere
                                          ? "Andere verdieping"
                                          : ent.area_name || vis.label
                                    }
                                  </div>
                                </div>
                                ${
                                  onThisFloor
                                    ? `<button class="btn-secondary remove-fp-dev-btn" data-entity="${this._escapeHtml(ent.entity_id)}" style="padding:3px 8px;font-size:11px;">Wis</button>`
                                    : `<button class="btn-secondary arm-fp-dev-btn" data-entity="${this._escapeHtml(ent.entity_id)}" style="padding:3px 8px;font-size:11px;">Plaats</button>`
                                }
                              </div>`;
                          })
                          .join("")}
                      </div>
                      ${
                        hiddenSystemCount > 0 && !q
                          ? `<button type="button" class="fp-link-btn" id="fpShowAllDomainsBtn">
                              ${this._fpShowAllDomains ? "Verberg systeem-items" : `Toon ook ${hiddenSystemCount} systeem-items`}
                            </button>`
                          : ""
                      }
                    </div>`
              }
            </aside>
          </div>

          ${
            this._fpMobileSheetOpen && (selectedDevice || selectedRoom)
              ? `<div class="fp-mobile-sheet" id="fpMobileSheet" role="dialog" aria-label="Snelle bewerking">
                  <div class="fp-mobile-sheet-grab"></div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
                    <div style="min-width:0;flex:1;">
                      <strong style="font-size:14px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${
                          selectedDevice
                            ? this._escapeHtml(selectedDeviceEnt ? selectedDeviceEnt.name : selectedDevice.entity_id)
                            : this._escapeHtml(selectedRoom?.area_name || selectedRoom?.area_id || "Kamer")
                        }
                      </strong>
                      <span class="meta" style="font-size:11px;">
                        ${
                          selectedDevice
                            ? `${this._pctToPhys(selectedDevice.x, dims.width_m, dims.unit)} × ${this._pctToPhys(selectedDevice.y, dims.depth_m, dims.unit)} ${dims.unit}`
                            : `${this._escapeHtml(this._formatPhysSpan(selectedRoom.width, dims.width_m, dims.unit))} × ${this._escapeHtml(this._formatPhysSpan(selectedRoom.height, dims.depth_m, dims.unit))}`
                        }
                      </span>
                    </div>
                    <button type="button" class="btn-secondary" id="fpMobileSheetCloseBtn" style="padding:6px 12px;">Sluit</button>
                  </div>
                  ${
                    selectedDevice
                      ? `<div style="display:flex;gap:8px;">
                          <button type="button" class="btn-secondary" id="fpMobileRemoveDevBtn" style="color:#e11d48;flex:1;min-height:44px;">Verwijder van plattegrond</button>
                        </div>`
                      : `<div style="display:flex;flex-direction:column;gap:8px;">
                          <select id="fpMobileAreaSelect" class="hc-select" style="min-height:44px;font-size:14px;">
                            <option value="">-- Koppel Area --</option>
                            ${this._areas
                              .map(
                                (a) =>
                                  `<option value="${this._escapeHtml(a.id)}" ${selectedRoom.area_id === a.id ? "selected" : ""}>${this._escapeHtml(a.name)}</option>`
                              )
                              .join("")}
                          </select>
                          <div style="display:flex;gap:8px;">
                            <button type="button" class="btn-secondary" id="fpMobileToggleLockBtn" style="flex:1;min-height:44px;">${selectedRoom.locked ? "Ontgrendel" : "Vergrendel"}</button>
                            <button type="button" class="btn-secondary" id="fpMobileDeleteRoomBtn" style="color:#e11d48;min-height:44px;padding:0 16px;">Wis</button>
                          </div>
                        </div>`
                  }
                </div>`
              : ""
          }
          }`;
              })()
        }
        ${
          !this._fpFullscreen && activeFloor
            ? `<div class="mg-footer" style="margin-top:6px;">
                <button type="button" class="link-quiet" data-fp-step="${Math.max(1, fpStep - 1)}" ${fpStep === 1 ? "disabled" : ""}>← Terug</button>
                <div style="margin-left:auto;">
                  ${
                    fpStep < 4
                      ? `<button type="button" class="btn-primary" data-fp-step="${fpStep + 1}">${
                          fpStep === 1
                            ? "Verder naar openingen →"
                            : fpStep === 2
                              ? "Verder naar apparaten →"
                              : "Bekijk overzicht →"
                        }</button>`
                      : `<button type="button" class="btn-primary" id="fpFooterToStudioBtn">Naar Context Studio →</button>`
                  }
                </div>
              </div>`
            : ""
        }
      </section>
      ${this._renderAiModalHtml(activeFloor)}
      ${this._renderRoomPresetModalHtml(activeFloor)}
    `;
  }

  _renderRoomPresetModalHtml(activeFloor) {
    if (!this._fpRoomPresetModalOpen || !activeFloor) return "";
    const presets = [
      { id: "rect", label: "Rechthoek", desc: "Standaard blok", pts: "12,16 88,16 88,84 12,84" },
      { id: "l_br", label: "L-vorm", desc: "Hoek rechtsboven uit", pts: "12,14 56,14 56,48 88,48 88,86 12,86" },
      { id: "l_bl", label: "L-vorm links", desc: "Hoek linksboven uit", pts: "44,14 88,14 88,86 12,86 12,48 44,48" },
      { id: "l_tr", label: "L-vorm onder", desc: "Hoek rechtsonder uit", pts: "12,14 88,14 88,52 56,52 56,86 12,86" },
      { id: "u_top", label: "U-vorm", desc: "Inham bovenin", pts: "12,14 35,14 35,54 65,54 65,14 88,14 88,86 12,86" },
      { id: "t_top", label: "T-vorm", desc: "Brede voorzijde", pts: "12,14 88,14 88,48 66,48 66,86 34,86 34,48 12,48" },
    ];
    return `
      <div class="fp-ai-backdrop hc-fs-enter" id="fpPresetBackdrop" role="dialog" aria-modal="true" aria-labelledby="fpPresetModalTitle">
        <div class="fp-ai-dialog" style="max-width:520px;">
          <div class="fp-ai-head">
            <div>
              <h3 id="fpPresetModalTitle" class="fp-ai-title">Nieuwe kamer toevoegen</h3>
              <p class="fp-ai-sub">Kies een basisvorm. Daarna kun je op elke wand extra punten toevoegen of verplaatsen.</p>
            </div>
            <button type="button" class="fp-fs-btn fp-fs-icon" id="fpPresetCloseBtn" aria-label="Sluit venster">✕</button>
          </div>
          <div class="fp-preset-grid">
            ${presets
              .map(
                (p) => `
                  <button type="button" class="fp-preset-card" data-room-preset="${p.id}">
                    <svg viewBox="0 0 100 100" width="52" height="52" aria-hidden="true">
                      <polygon points="${p.pts}" fill="rgba(2,132,199,0.14)" stroke="var(--hc-accent, #0284c7)" stroke-width="3.5" stroke-linejoin="round" />
                    </svg>
                    <span class="fp-preset-label">${this._escapeHtml(p.label)}</span>
                    <span class="fp-preset-desc">${this._escapeHtml(p.desc)}</span>
                  </button>`
              )
              .join("")}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid var(--hc-border);padding-top:12px;font-size:12px;">
            <button type="button" class="link-quiet" id="fpPresetDrawBtn">Of teken zelf een blok op het raster</button>
            <button type="button" class="link-quiet" id="fpPresetAiBtn" style="color:var(--hc-accent, #0284c7);font-weight:600;">Laten maken met AI</button>
          </div>
        </div>
      </div>
    `;
  }

  _renderAiPreviewHtml(parsed) {
    if (!parsed) return "";
    if (parsed.ok) {
      const itemsText = parsed.previews
        .map(
          (p) =>
            `${p.name} (${p.widthM}×${p.depthM}m${p.isPolygon ? ", vorm" : ""}${p.linkedAreaName ? ` → ${p.linkedAreaName}` : ""})`
        )
        .join(" · ");
      const devPart = parsed.hasDevicesField ? `, ${parsed.devices.length} apparaat(en)` : "";
      const furnPart = parsed.hasFurnitureField ? `, ${parsed.furniture.length} meubel(s)` : "";
      return `
        <div class="fp-ai-preview ok">
          <div style="font-weight:600;margin-bottom:2px;">
            ${parsed.rooms.length} kamer(s), ${parsed.openings.length} opening(en)${devPart}${furnPart} herkend · ${parsed.floorWidthM} × ${parsed.floorDepthM} m
          </div>
          <div style="font-size:11px;opacity:0.9;">${this._escapeHtml(itemsText)}</div>
        </div>
      `;
    }
    return `<div class="fp-ai-preview err">${this._escapeHtml(parsed.error)}</div>`;
  }

  _renderAiModalHtml(activeFloor) {
    if (!this._fpAiModalOpen || !activeFloor) return "";
    const dims = this._getFloorDims(activeFloor);
    const hasRooms = (activeFloor.rooms || []).length > 0;
    const parsed = this._fpAiJsonInput.trim()
      ? this._parseFloorplanLayoutJson(this._fpAiJsonInput, activeFloor)
      : null;
    const previewPrompt = this._fpShowPromptPreview
      ? this._buildFloorplanLayoutPrompt(this._fpAiDescription, activeFloor)
      : "";

    return `
      <div class="fp-ai-backdrop hc-fs-enter" id="fpAiBackdrop" role="dialog" aria-modal="true" aria-labelledby="fpAiModalTitle">
        <div class="fp-ai-dialog">
          <div class="fp-ai-head">
            <div>
              <h3 id="fpAiModalTitle" class="fp-ai-title">${
                hasRooms
                  ? `Plattegrond exporteren &amp; importeren (${this._escapeHtml(activeFloor.name)})`
                  : `Kamers genereren met een LLM (${this._escapeHtml(activeFloor.name)})`
              }</h3>
              <p class="fp-ai-sub">${
                hasRooms
                  ? "Kopieer de volledige huidige plattegrond met instructies voor je LLM, laat aanpassingen doen en plak de nieuwe JSON terug."
                  : "Beschrijf je kamers en maten in gewone taal, kopieer de prompt naar ChatGPT of Gemini en plak de JSON-code terug."
              }</p>
            </div>
            <button type="button" class="fp-fs-btn fp-fs-icon" id="fpAiCloseBtn" aria-label="Sluit venster">✕</button>
          </div>

          <div class="fp-ai-section">
            <div class="fp-ai-row">
              <label for="fpAiDescInput" class="fp-ai-label">${
                hasRooms ? "1. Wat wil je aanpassen? (optioneel)" : "1. Hoe ziet je verdieping eruit?"
              }</label>
              <div style="display:flex;gap:12px;align-items:center;">
                <button type="button" class="link-quiet" id="fpAiTogglePromptBtn">${this._fpShowPromptPreview ? "Verberg prompt" : "Bekijk prompt"}</button>
                <button type="button" class="fp-ai-link" id="fpAiExampleBtn">Vul voorbeeld in</button>
              </div>
            </div>
            <textarea id="fpAiDescInput" rows="2" class="fp-ai-textarea" placeholder="${
              hasRooms
                ? "Bijv.: Maak de keuken 1 meter breder, verplaats de bank en voeg een deur toe tussen hal en woonkamer."
                : "Bijv.: Begane grond 10 bij 8 meter. Links een L-vormige woonkamer (6x8m), rechts achter de keuken (4x4.5m) en rechts voor de hal (4x3.5m)."
            }">${this._escapeHtml(this._fpAiDescription)}</textarea>
            ${
              this._fpShowPromptPreview
                ? `<textarea readonly rows="8" id="fpAiFullPromptText" class="fp-ai-textarea mono" style="font-size:11px;margin-top:6px;">${this._escapeHtml(previewPrompt)}</textarea>`
                : ""
            }
            <div class="fp-ai-row" style="margin-top:4px;">
              <span class="meta">${dims.width_m} × ${dims.depth_m} m · ${(activeFloor.rooms || []).length} kamers · ${(activeFloor.openings || []).length} openingen · ${(activeFloor.devices || []).length} apparaten · ${(this._areas || []).length} HA-ruimtes</span>
              <button type="button" class="btn-secondary ${this._fpAiCopied ? "btn-copied" : ""}" id="fpAiCopyPromptBtn">
                ${this._fpAiCopied ? "Prompt gekopieerd!" : "Kopieer volledige prompt"}
              </button>
            </div>
          </div>

          <div class="fp-ai-section" style="border-top:1px solid var(--hc-border);padding-top:14px;">
            <label for="fpAiJsonInput" class="fp-ai-label">2. Plak het JSON-antwoord van de LLM terug</label>
            <textarea id="fpAiJsonInput" rows="5" class="fp-ai-textarea mono" placeholder='Plak hier de {"rooms": [...]} code die ChatGPT, Gemini of Claude teruggeeft...'>${this._escapeHtml(this._fpAiJsonInput)}</textarea>
            <div id="fpAiPreviewSlot">${this._renderAiPreviewHtml(parsed)}</div>
          </div>

          <div class="fp-ai-foot">
            ${
              hasRooms
                ? `<div class="fp-ai-seg" role="group" aria-label="Invoegmodus">
                    <button type="button" class="fp-ai-seg-btn ${this._fpAiApplyMode === "replace" ? "active" : ""}" data-ai-apply-mode="replace">Vervang plattegrond</button>
                    <button type="button" class="fp-ai-seg-btn ${this._fpAiApplyMode === "append" ? "active" : ""}" data-ai-apply-mode="append">Toevoegen</button>
                  </div>`
                : `<span></span>`
            }
            <div style="display:flex;gap:8px;margin-left:auto;">
              <button type="button" class="btn-secondary" id="fpAiCancelBtn">Annuleren</button>
              <button type="button" class="btn-primary" id="fpAiApplyBtn" ${!parsed?.ok ? "disabled" : ""}>${
                hasRooms && this._fpAiApplyMode === "replace" ? "Importeer aanpassingen" : "Maak kamers"
              }</button>
            </div>
          </div>
        </div>
      </div>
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
          --hc-surface: var(--ha-card-background, var(--card-background-color, #ffffff));
          --hc-surface-elevated: color-mix(in srgb, var(--primary-text-color, #64748b) 5%, var(--hc-surface));
          --hc-surface-hover: color-mix(in srgb, var(--primary-text-color, #64748b) 10%, var(--hc-surface));
          --hc-border: color-mix(in srgb, var(--primary-text-color, #64748b) 16%, transparent);
          --hc-border-strong: color-mix(in srgb, var(--primary-text-color, #64748b) 28%, transparent);
          --hc-accent: var(--primary-color, #0284c7);
          --hc-accent-soft: color-mix(in srgb, var(--hc-accent) 14%, transparent);
          --hc-accent-border: color-mix(in srgb, var(--hc-accent) 55%, transparent);
          --hc-on-accent: var(--text-primary-color, #ffffff);
          background: var(--primary-background-color, #f4f6f8);
          color: var(--primary-text-color, #1e293b);
          font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, var(--primary-font-family, var(--mdc-typography-body1-font-family, Roboto, "Noto Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif))));
          line-height: 1.45;
          -webkit-font-smoothing: antialiased;
        }
        *, *::before, *::after {
          box-sizing: border-box;
        }
        button, input, textarea, select {
          font-family: inherit;
        }
        h1, h2, h3, .brand-title, .step-title {
          font-family: var(--ha-font-family-heading, var(--paper-font-headline_-_font-family, inherit));
        }
        .hc-shell {
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }
        @media (min-width: 1041px) {
          .hc-shell.is-fp-shell {
            height: 100dvh;
            min-height: 100dvh;
            overflow: hidden;
          }
          .hc-shell.is-fp-shell .flow.flow-wide {
            flex: 1;
            min-height: 0;
            width: 100%;
            max-width: none;
            padding: 12px 16px 14px;
            overflow: hidden;
            gap: 10px;
          }
        }
        .toolbar {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
          align-items: center;
          gap: 12px 16px;
          padding: 10px 20px;
          background: transparent;
          border-bottom: 1px solid var(--hc-border);
          color: var(--primary-text-color, #1e293b);
          flex-shrink: 0;
        }
        .toolbar-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          justify-self: start;
        }
        .toolbar-center {
          display: flex;
          justify-content: center;
          min-width: 0;
          justify-self: center;
        }
        .brand-lockup {
          display: flex;
          align-items: center;
          gap: 9px;
        }
        .brand-mark {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: var(--hc-accent-soft);
          border: 1px solid var(--hc-accent-border);
          color: var(--hc-accent);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .brand-title {
          font-size: 14.5px;
          font-weight: 700;
          letter-spacing: -0.01em;
          display: block;
          line-height: 1.15;
          white-space: nowrap;
        }
        .nav-tabs {
          position: relative;
          display: inline-flex;
          flex-wrap: nowrap;
          gap: 3px;
          padding: 3px;
          border-radius: 11px;
          background: color-mix(in srgb, var(--primary-text-color, #64748b) 6%, transparent);
          border: 1px solid var(--hc-border);
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          max-width: 100%;
        }
        .nav-tabs::-webkit-scrollbar {
          display: none;
        }
        .nav-tab-pill {
          position: absolute;
          top: 3px;
          bottom: 3px;
          left: 0;
          border-radius: 8px;
          background: color-mix(in srgb, var(--primary-text-color, #64748b) 10%, var(--primary-background-color, #ffffff));
          border: 1px solid var(--hc-border-strong);
          pointer-events: none;
          opacity: 0;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), width 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.15s ease;
          z-index: 0;
        }
        .nav-tab {
          position: relative;
          z-index: 1;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 6px 13px;
          border-radius: 7px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
          flex-shrink: 0;
          cursor: pointer;
          transition: color 0.16s ease, transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .nav-tab:active {
          transform: scale(0.97);
        }
        .nav-tab:hover {
          color: var(--primary-text-color);
        }
        .nav-tab.active {
          color: var(--primary-text-color);
        }
        .nav-tab.active svg {
          color: var(--hc-accent);
        }
        .token-status {
          display: inline-flex;
          align-items: center;
          justify-self: end;
          font-size: 12px;
          font-weight: 500;
          color: var(--secondary-text-color, #64748b);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        @media (max-width: 920px) {
          .toolbar {
            grid-template-columns: 1fr auto;
            padding: 10px 14px;
            gap: 10px;
          }
          .toolbar-center {
            grid-column: 1 / -1;
            justify-self: stretch;
          }
          .nav-tabs { width: 100%; justify-content: flex-start; }
        }
        .flow {
          max-width: 1100px;
          width: 100%;
          margin: 0 auto;
          padding: 20px 18px 44px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .flow.flow-wide {
          max-width: 1680px;
        }
        .flow.fp-fullscreen {
          position: fixed;
          inset: 0;
          z-index: 900;
          max-width: none;
          height: 100dvh;
          width: 100vw;
          margin: 0;
          padding: 0;
          overflow: hidden;
          gap: 0;
          background: var(--primary-background-color, #eef1f5);
        }
        .fp-fs-card {
          height: 100%;
          width: 100%;
          padding: 0;
          border: 0;
          border-radius: 0;
          background: transparent;
          box-shadow: none;
          gap: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          position: relative;
        }
        .fp-fs-topbar {
          height: 48px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0 12px;
          border-bottom: 1px solid var(--hc-border);
          background: var(--hc-surface);
          z-index: 930;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .fp-fs-topbar::-webkit-scrollbar { display: none; }
        .fp-fs-tb-group {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .fp-fs-tb-pair {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .fp-fs-tb-seg {
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--hc-border);
          border-radius: 8px;
          padding: 1px;
          gap: 1px;
        }
        .fp-fs-meta {
          font-family: monospace;
          font-size: 11px;
          color: var(--hc-muted);
          padding: 0 4px;
          white-space: nowrap;
        }
        @media (max-width: 1200px) {
          .fp-fs-meta { display: none; }
        }
        .fp-fs-bottombar {
          height: 40px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 0 14px;
          border-top: 1px solid var(--hc-border);
          background: var(--hc-surface);
        }
        .fp-fs-hint {
          font-size: 11px;
          color: var(--hc-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .fp-fs-zoom-controls {
          display: flex;
          align-items: center;
          gap: 3px;
          margin-left: auto;
          flex-shrink: 0;
        }
        .fp-fs-zoom-preset {
          font-family: monospace;
          font-size: 11px;
          color: var(--hc-muted);
          padding: 4px 6px;
        }
        @media (max-width: 760px) {
          .fp-fs-hint, .fp-fs-zoom-preset { display: none; }
        }
        .fp-fs-left {
          width: 248px;
          max-width: 85vw;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          border-right: 1px solid var(--hc-border);
          background: var(--hc-surface);
          overflow: hidden;
          z-index: 928;
        }
        .fp-fs-left-scroll {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .fp-fs-left-foot {
          flex-shrink: 0;
          border-top: 1px solid var(--hc-border);
          padding: 10px;
        }
        .fp-fs-add-floor {
          width: 100%;
          border: 1px dashed var(--hc-border-strong);
          background: transparent;
          color: var(--primary-text-color, #1e293b);
          font-size: 12px;
          font-weight: 500;
          padding: 8px 10px;
          border-radius: 8px;
          cursor: pointer;
          transition: border-color 140ms ease, color 140ms ease;
        }
        .fp-fs-add-floor:hover { border-color: var(--hc-accent); color: var(--hc-accent); }
        .fp-fs-section { display: flex; flex-direction: column; gap: 8px; }
        .fp-fs-section-sep { border-top: 1px solid var(--hc-border); padding-top: 12px; }
        .fp-fs-sec-label {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: var(--hc-muted);
        }
        .fp-fs-tree { display: flex; flex-direction: column; gap: 3px; }
        .fp-fs-tree-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          width: 100%;
          border: 1px solid transparent;
          background: transparent;
          color: var(--primary-text-color, #1e293b);
          font-size: 12px;
          padding: 6px 8px;
          border-radius: 8px;
          cursor: pointer;
          text-align: left;
        }
        .fp-fs-tree-item:hover { background: var(--hc-surface-hover); }
        .fp-fs-tree-item.active {
          background: var(--hc-accent-soft);
          border-color: var(--hc-accent-border);
          color: var(--hc-accent);
          font-weight: 600;
        }
        .fp-fs-tree-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .fp-fs-tree-dims { font-family: monospace; font-size: 10.5px; opacity: 0.72; flex-shrink: 0; }
        .fp-fs-stat-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
          color: var(--hc-muted);
        }
        .fp-fs-stat-row strong { color: var(--primary-text-color, #1e293b); font-family: monospace; }
        .fp-fs-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .fp-fs-mini-btn {
          border: 1px solid var(--hc-border);
          background: transparent;
          color: var(--primary-text-color, #1e293b);
          font-size: 11px;
          font-weight: 500;
          padding: 6px 7px;
          border-radius: 8px;
          cursor: pointer;
          text-align: center;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .fp-fs-mini-btn:hover { border-color: var(--hc-accent); }
        .fp-fs-mini-btn.active {
          background: var(--hc-accent-soft);
          border-color: var(--hc-accent-border);
          color: var(--hc-accent);
          font-weight: 600;
        }
        .fp-fs-check {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
          cursor: pointer;
        }
        .fp-fs-check input { accent-color: var(--hc-accent); }
        .fp-fs-select {
          height: 30px;
          max-width: 150px;
          border-radius: 9px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color, #1e293b);
          font-size: 12px;
          font-weight: 600;
          padding: 0 8px;
          flex-shrink: 0;
        }
        .fp-fs-sep {
          width: 1px;
          height: 18px;
          background: var(--hc-border);
          flex-shrink: 0;
        }
        .fp-fs-modes {
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 2px;
          border-radius: 10px;
          background: var(--hc-surface-elevated);
          flex-shrink: 0;
        }
        .fp-fs-btn {
          border: 1px solid transparent;
          background: transparent;
          color: var(--primary-text-color, #1e293b);
          font-size: 12px;
          font-weight: 500;
          padding: 5px 9px;
          border-radius: 8px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background-color 140ms ease, color 140ms ease, transform 100ms ease;
        }
        .fp-fs-btn:hover { background: var(--hc-surface-hover); }
        .fp-fs-btn:active { transform: scale(0.96); }
        .fp-fs-btn:disabled { opacity: 0.35; pointer-events: none; }
        .fp-fs-btn.active { background: var(--hc-accent); color: var(--hc-on-accent); }
        .fp-fs-btn.soft-active { background: var(--hc-accent-soft); border-color: var(--hc-accent-border); color: var(--hc-accent); font-weight: 600; }
        .fp-fs-btn.fp-fs-icon { padding: 5px 8px; font-size: 13px; }
        .fp-fs-close {
          border: 0;
          background: var(--primary-text-color, #0f172a);
          color: var(--hc-surface, #ffffff);
          font-size: 12px;
          font-weight: 600;
          padding: 6px 11px;
          border-radius: 9px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          transition: opacity 140ms ease, transform 100ms ease;
        }
        .fp-fs-close:hover { opacity: 0.9; }
        .fp-fs-close:active { transform: scale(0.96); }
        .fp-fs-esc { opacity: 0.65; font-size: 10px; font-weight: 400; }
        .fp-fs-subbar {
          position: fixed;
          top: calc(64px + env(safe-area-inset-top));
          left: 50%;
          transform: translateX(-50%);
          z-index: 925;
          max-width: min(94vw, 860px);
          border-radius: 14px;
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }
        .fp-fs-corner-bl {
          position: fixed;
          left: 14px;
          bottom: calc(14px + env(safe-area-inset-bottom));
          z-index: 930;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 6px;
          border-radius: 14px;
          border: 1px solid var(--hc-border-strong);
          background: color-mix(in srgb, var(--hc-surface) 88%, transparent);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
        }
        .fp-fs-zoom-val {
          min-width: 42px;
          text-align: center;
          font-family: monospace;
          font-size: 11px;
          font-weight: 700;
          color: var(--primary-text-color, #1e293b);
        }
        .fp-fs-corner-br {
          position: fixed;
          right: 14px;
          bottom: calc(14px + env(safe-area-inset-bottom));
          z-index: 930;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
        }
        .fp-fs-view-btn {
          border: 1px solid var(--hc-border-strong);
          background: color-mix(in srgb, var(--hc-surface) 88%, transparent);
          color: var(--primary-text-color, #1e293b);
          font-size: 12px;
          font-weight: 600;
          padding: 8px 14px;
          border-radius: 14px;
          cursor: pointer;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
          transition: background-color 140ms ease, color 140ms ease, transform 100ms ease;
        }
        .fp-fs-view-btn.active { background: var(--hc-accent); border-color: var(--hc-accent); color: var(--hc-on-accent); }
        .fp-fs-popover {
          width: 210px;
          padding: 6px;
          border-radius: 16px;
          border: 1px solid var(--hc-border-strong);
          background: color-mix(in srgb, var(--hc-surface) 94%, transparent);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.22);
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .fp-fs-menu-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          border: 0;
          background: transparent;
          color: var(--primary-text-color, #1e293b);
          font-size: 12px;
          font-weight: 500;
          padding: 8px 10px;
          border-radius: 10px;
          cursor: pointer;
          transition: background-color 120ms ease;
        }
        .fp-fs-menu-item:hover { background: var(--hc-surface-hover); }
        .fp-fs-menu-item.active { background: var(--hc-accent-soft); color: var(--hc-accent); font-weight: 600; }
        .fp-fs-menu-sep { height: 1px; background: var(--hc-border); margin: 4px 2px; }
        .fp-fs-drawer-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 8px;
          margin-bottom: 4px;
          border-bottom: 1px solid var(--hc-border);
          font-size: 13px;
        }
        @keyframes hcFsEnter {
          from { opacity: 0; transform: scale(0.985); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes hcDockTop {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes hcDrawerRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes hcPopoverUp {
          from { opacity: 0; transform: translateY(8px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .hc-fs-enter { animation: hcFsEnter 220ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .hc-dock-top { animation: hcDockTop 260ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .hc-drawer-right { animation: hcDrawerRight 240ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .hc-popover-up { animation: hcPopoverUp 180ms cubic-bezier(0.22, 1, 0.36, 1) both; transform-origin: bottom right; }
        .fp-fs-subbar.hc-dock-top { animation: hcFsEnter 200ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .fp-save-status, .fp-fs-status {
          font-size: 11px;
          font-weight: 500;
          color: var(--secondary-text-color, #64748b);
          white-space: nowrap;
        }
        .fp-fs-status { padding: 0 4px; }
        .fp-save-status[data-state="saving"], .fp-fs-status[data-state="saving"] { color: var(--hc-accent); }
        .fp-save-status[data-state="dirty"], .fp-fs-status[data-state="dirty"] { color: #d97706; }
        .fp-save-status[data-state="error"], .fp-fs-status[data-state="error"] { color: #e11d48; }
        .fp-ai-backdrop {
          position: fixed;
          inset: 0;
          z-index: 980;
          background: rgba(15, 23, 42, 0.48);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .fp-ai-dialog {
          width: 100%;
          max-width: 640px;
          max-height: 90dvh;
          overflow-y: auto;
          border-radius: 16px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface);
          padding: 20px 22px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .fp-ai-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--hc-border);
        }
        .fp-ai-title { margin: 0; font-size: 16px; font-weight: 700; color: var(--primary-text-color); }
        .fp-ai-sub { margin: 4px 0 0; font-size: 12px; color: var(--secondary-text-color, #64748b); }
        .fp-ai-section { display: flex; flex-direction: column; gap: 8px; }
        .fp-ai-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
        .fp-ai-label { font-size: 12px; font-weight: 600; color: var(--primary-text-color); }
        .fp-ai-link {
          border: 0;
          background: transparent;
          color: var(--hc-accent);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          padding: 0;
        }
        .fp-ai-link:hover { text-decoration: underline; }
        .fp-ai-textarea {
          width: 100%;
          box-sizing: border-box;
          border-radius: 10px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          padding: 9px 11px;
          font-family: inherit;
          font-size: 13px;
          resize: vertical;
        }
        .fp-ai-textarea.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
        .fp-ai-textarea:focus { outline: none; border-color: var(--hc-accent); }
        .fp-ai-preview {
          border-radius: 10px;
          padding: 9px 12px;
          font-size: 12px;
          border: 1px solid var(--hc-border);
        }
        .fp-ai-preview.ok {
          border-color: rgba(16, 185, 129, 0.35);
          background: rgba(16, 185, 129, 0.1);
          color: var(--primary-text-color);
        }
        .fp-ai-preview.err {
          border-color: rgba(225, 29, 72, 0.35);
          background: rgba(225, 29, 72, 0.08);
          color: #e11d48;
        }
        .fp-ai-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          padding-top: 12px;
          border-top: 1px solid var(--hc-border);
        }
        .fp-ai-seg {
          display: inline-flex;
          padding: 2px;
          border-radius: 9px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
        }
        .fp-ai-seg-btn {
          border: 0;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          font-size: 12px;
          font-weight: 500;
          padding: 5px 10px;
          border-radius: 7px;
          cursor: pointer;
        }
        .fp-ai-seg-btn.active {
          background: var(--hc-surface);
          color: var(--primary-text-color);
          font-weight: 600;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
        }
        .step-card {
          background: var(--hc-surface);
          border-radius: var(--ha-card-border-radius, 14px);
          border: 1px solid var(--hc-border);
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .step-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .step-title {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: -0.01em;
          margin: 0;
        }
        .step-sub {
          font-size: 13px;
          color: var(--secondary-text-color, #64748b);
          margin: 3px 0 0;
        }
        .toggle-check {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          color: var(--secondary-text-color, #64748b);
        }
        .bar-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
          gap: 10px;
        }
        .stat-box {
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
        }
        .wide-bar {
          text-align: left;
          padding: 12px 14px;
          border-radius: 11px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          cursor: pointer;
          transition: border-color 0.15s, background 0.15s;
        }
        .wide-bar:hover {
          border-color: var(--hc-border-strong);
          background: var(--hc-surface-hover);
        }
        .wide-bar.active {
          border-color: var(--hc-accent);
          background: var(--hc-accent-soft);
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
          gap: 7px;
          align-items: center;
        }
        .chip-btn {
          padding: 6px 12px;
          border-radius: 8px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }
        .chip-btn:hover {
          background: var(--hc-surface-hover);
          border-color: var(--hc-border-strong);
        }
        .chip-btn.active {
          background: var(--hc-accent);
          border-color: var(--hc-accent);
          color: var(--hc-on-accent);
          font-weight: 600;
        }
        .chip-btn.soft-active {
          background: var(--hc-surface);
          border-color: var(--hc-accent-border);
          color: var(--primary-text-color);
          font-weight: 600;
        }
        .item-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 245px), 1fr));
          gap: 10px;
        }
        .item-tile {
          text-align: left;
          padding: 13px 14px;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
          overflow: hidden;
          transition: border-color 0.15s, background 0.15s;
        }
        .item-tile:hover {
          border-color: var(--hc-border-strong);
          background: var(--hc-surface-hover);
        }
        .item-tile.selected {
          border-color: var(--hc-accent);
          background: var(--hc-accent-soft);
        }
        .tile-head {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          width: 100%;
          min-width: 0;
        }
        .tile-icon {
          width: 32px;
          height: 32px;
          border-radius: 9px;
          border: 1px solid var(--hc-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .tile-icon.sm {
          width: 28px;
          height: 28px;
          border-radius: 8px;
        }
        .tile-title {
          flex: 1;
          min-width: 0;
          font-size: 13px;
          font-weight: 600;
          line-height: 1.3;
          color: var(--primary-text-color);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          overflow-wrap: anywhere;
        }
        .tile-summary {
          font-size: 12px;
          line-height: 1.38;
          color: var(--secondary-text-color, #64748b);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          width: 100%;
        }
        .item-tile.selected .tile-summary {
          color: var(--primary-text-color);
          opacity: 0.9;
        }
        .tile-meta-line {
          margin-top: auto;
          font-size: 11px;
          color: var(--secondary-text-color, #64748b);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          width: 100%;
        }
        .check-dot {
          width: 20px;
          height: 20px;
          border-radius: 999px;
          border: 1.5px solid var(--hc-border-strong);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
          flex-shrink: 0;
        }
        .check-dot.sm {
          width: 17px;
          height: 17px;
          font-size: 10px;
        }
        .check-dot.active {
          background: var(--hc-accent);
          border-color: var(--hc-accent);
          color: var(--hc-on-accent);
        }
        /* Wizard flow, presets, related drawer, sticky dock, timeline & Punt 3 motion */
        .mobile-show { display: none; }
        @keyframes hcStepEnter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes hcCardReveal {
          from { opacity: 0; transform: translateY(9px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes hcCheckPop {
          0% { transform: scale(0.65); opacity: 0.45; }
          65% { transform: scale(1.16); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes hcDockSlideUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes hcShimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .hc-step-enter {
          animation: hcStepEnter 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .hc-card-reveal {
          animation: hcCardReveal 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
          animation-delay: min(calc(var(--hc-idx, 0) * 26ms), 220ms);
        }
        .hc-check-pop {
          animation: hcCheckPop 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .hc-dock-enter {
          animation: hcDockSlideUp 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .hc-skeleton {
          background: linear-gradient(
            90deg,
            color-mix(in srgb, var(--primary-text-color, #64748b) 8%, transparent) 25%,
            color-mix(in srgb, var(--primary-text-color, #64748b) 16%, transparent) 50%,
            color-mix(in srgb, var(--primary-text-color, #64748b) 8%, transparent) 75%
          );
          background-size: 200% 100%;
          animation: hcShimmer 1.35s ease-in-out infinite;
        }
        .hc-skeleton-card {
          height: 102px;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
        }
        .hc-accordion {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .hc-accordion[data-open="true"] {
          grid-template-rows: 1fr;
        }
        .hc-accordion-inner {
          overflow: hidden;
          min-height: 0;
        }
        .btn-primary:active:not(:disabled),
        .btn-secondary:active:not(:disabled),
        .chip-btn:active:not(:disabled),
        .wizard-nav-btn:active:not(:disabled),
        .preset-tile:active:not(:disabled),
        .item-tile:active:not(:disabled) {
          transform: scale(0.975);
        }
        .btn-copied {
          background: #10b981 !important;
          border-color: #10b981 !important;
          color: #ffffff !important;
        }
        @media (hover: hover) {
          .item-tile:hover, .preset-tile:hover {
            transform: translateY(-1px);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .hc-step-enter, .hc-card-reveal, .hc-check-pop, .hc-dock-enter, .hc-skeleton, .hc-fs-enter, .hc-dock-top, .hc-drawer-right, .hc-popover-up { animation: none !important; }
          .nav-tab-pill, .hc-accordion, .btn-primary, .btn-secondary, .chip-btn, .wizard-nav-btn, .preset-tile, .item-tile, .fp-fs-btn, .fp-fs-close, .fp-fs-view-btn, .fp-fs-menu-item { transition: none !important; }
          .item-tile:hover, .preset-tile:hover { transform: none !important; }
        }
        @media (max-width: 640px) {
          .mobile-hide { display: none !important; }
          .mobile-show { display: inline !important; }
          .toolbar { padding: 10px 12px; gap: 10px; }
          .nav-tabs { width: 100%; }
          .nav-tab { padding: 9px 12px; font-size: 12.5px; }
          .token-status { display: none; }
          .flow { padding: 12px 10px 28px; gap: 12px; }
          .step-card { padding: 14px; gap: 12px; }
          .wizard-nav { gap: 4px; padding: 6px; }
          .wizard-nav-btn { min-height: 44px; padding: 7px 9px; gap: 7px; }
          .chip-row {
            flex-wrap: nowrap;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            padding-bottom: 2px;
            max-width: 100%;
          }
          .chip-row::-webkit-scrollbar { display: none; }
          .chip-btn { white-space: nowrap; flex-shrink: 0; min-height: 36px; }
          .btn-primary, .btn-secondary { min-height: 40px; }
          input[type="text"], input[type="number"], textarea, .hc-select { font-size: 16px; }
          .selection-dock {
            bottom: 8px;
            padding: 9px 12px;
            padding-bottom: max(9px, env(safe-area-inset-bottom));
            flex-wrap: nowrap;
          }
          .dock-actions { gap: 6px; }
          .dock-actions .btn-primary, .dock-actions .btn-secondary { padding: 8px 11px; font-size: 12px; min-height: 38px; }
          .fp-canvas { min-height: 300px; }
          .step-footer { gap: 8px; }
          .footer-btns { width: auto; }
        }
        .wizard-nav {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 6px;
          padding: 8px;
          border-radius: var(--ha-card-border-radius, 14px);
          border: 1px solid var(--hc-border);
          background: var(--hc-surface);
        }
        @media (max-width: 680px) {
          .wizard-nav { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        .wizard-nav-btn {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 8px 11px;
          border-radius: 10px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          text-align: left;
          cursor: pointer;
          min-width: 0;
          transition: background 0.15s, border-color 0.15s, color 0.15s;
        }
        .wizard-nav-btn:hover {
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
        }
        .wizard-nav-btn.done {
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
        }
        .wizard-nav-btn.active {
          border-color: var(--hc-accent);
          background: var(--hc-accent-soft);
          color: var(--primary-text-color);
        }
        .wizard-nav-num {
          width: 24px;
          height: 24px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
          flex-shrink: 0;
          background: var(--hc-surface-hover);
          color: var(--secondary-text-color, #64748b);
        }
        .wizard-nav-btn.active .wizard-nav-num {
          background: var(--hc-accent);
          color: var(--hc-on-accent);
        }
        .wizard-nav-btn.done .wizard-nav-num {
          background: rgba(16, 185, 129, 0.18);
          color: #10b981;
          border: 1px solid rgba(16, 185, 129, 0.35);
        }
        .wizard-nav-text {
          min-width: 0;
          flex: 1;
        }
        .wizard-nav-label {
          display: block;
          font-size: 12.5px;
          font-weight: 600;
          line-height: 1.2;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .wizard-nav-sub {
          display: block;
          font-size: 11px;
          color: var(--secondary-text-color, #64748b);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-variant-numeric: tabular-nums;
        }
        .preset-tile {
          text-align: left;
          padding: 13px 14px;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          cursor: pointer;
          display: flex;
          align-items: flex-start;
          gap: 11px;
          min-width: 0;
          overflow: hidden;
          transition: border-color 0.15s, background 0.15s;
        }
        .preset-tile:hover {
          border-color: var(--hc-border-strong);
          background: var(--hc-surface-hover);
        }
        .preset-tile.active {
          border-color: var(--hc-accent);
          background: var(--hc-accent-soft);
        }
        .preset-body {
          min-width: 0;
          flex: 1;
        }
        .preset-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 8px;
        }
        .template-box {
          border-color: var(--hc-accent-border);
          background: color-mix(in srgb, var(--hc-accent) 7%, var(--hc-surface-elevated));
        }
        .field-lbl {
          display: block;
          font-size: 12px;
          font-weight: 500;
          color: var(--secondary-text-color, #64748b);
        }
        .field-lbl input, .field-lbl select {
          margin-top: 4px;
        }
        .hc-select {
          width: 100%;
          padding: 8px 10px;
          border-radius: 9px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface);
          color: var(--primary-text-color);
          font-size: 12.5px;
        }
        .field-divider {
          border-top: 1px solid var(--hc-border);
          padding-top: 14px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .step-footer {
          border-top: 1px solid var(--hc-border);
          padding-top: 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }
        .footer-btns {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-left: auto;
        }
        .step-footer > .footer-btns:first-child {
          margin-left: 0;
        }
        .source-section {
          border-top: 1px solid var(--hc-border);
          padding-top: 14px;
          display: flex;
          flex-direction: column;
          gap: 11px;
        }
        .related-drawer {
          border-radius: 11px;
          border: 1px solid var(--hc-accent-border);
          background: var(--hc-accent-soft);
          overflow: hidden;
        }
        .related-drawer-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          padding: 10px 13px;
        }
        .related-toggle {
          background: none;
          border: none;
          padding: 0;
          color: var(--primary-text-color);
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
        }
        .related-drawer-body {
          border-top: 1px solid var(--hc-accent-border);
          padding: 10px 13px;
        }
        .selection-dock {
          position: sticky;
          bottom: 12px;
          z-index: 25;
          border-radius: 12px;
          border: 1px solid var(--hc-accent-border);
          background: color-mix(in srgb, var(--hc-surface) 94%, transparent);
          backdrop-filter: blur(10px);
          padding: 11px 16px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }
        .dock-left {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .dock-count {
          font-size: 13px;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .dock-meter-wrap {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .token-meter {
          width: 92px;
          height: 6px;
          border-radius: 999px;
          background: var(--hc-surface-hover);
          overflow: hidden;
        }
        .token-meter-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.2s ease;
        }
        .token-meter-fill.compact { background: #10b981; }
        .token-meter-fill.ideal { background: var(--hc-accent); }
        .token-meter-fill.large { background: #f59e0b; }
        .dock-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-left: auto;
        }
        .selected-chip {
          background: var(--hc-accent-soft);
          border-color: var(--hc-accent-border);
        }
        .hc-timeline {
          position: relative;
          padding-left: 38px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .hc-timeline::before {
          content: "";
          position: absolute;
          left: 13px;
          top: 16px;
          bottom: 16px;
          width: 1px;
          background: var(--hc-border-strong);
        }
        .hc-timeline-item {
          position: relative;
        }
        .hc-timeline-dot {
          position: absolute;
          left: -38px;
          top: 14px;
          width: 27px;
          height: 27px;
          border-radius: 999px;
          border: 1.5px solid var(--hc-border-strong);
          background: var(--hc-surface);
          color: var(--secondary-text-color, #64748b);
          font-size: 12px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hc-timeline-dot.active {
          border-color: var(--hc-accent);
          background: var(--hc-accent);
          color: var(--hc-on-accent);
        }
        .hc-timeline-dot.done {
          border-color: rgba(16, 185, 129, 0.5);
          background: #10b981;
          color: #ffffff;
        }
        .wizard-step.is-active {
          border-color: var(--hc-accent-border);
        }
        .wizard-step.is-muted {
          opacity: 0.78;
        }
        .overview-box {
          border-radius: 10px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface);
          padding: 10px 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .overview-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 6px;
          font-size: 12.5px;
        }
        .overview-list {
          max-height: 220px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }
        .overview-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
          padding: 7px 0;
          border-top: 1px solid var(--hc-border);
        }
        .overview-name {
          display: block;
          font-size: 12.5px;
          font-weight: 600;
          color: var(--primary-text-color);
        }
        .overview-desc {
          display: block;
          font-size: 11.5px;
          color: var(--secondary-text-color, #64748b);
          margin-top: 1px;
        }
        .overview-desc.missing {
          opacity: 0.72;
        }
        .overview-status {
          font-size: 11px;
          font-weight: 600;
          color: var(--secondary-text-color, #64748b);
          white-space: nowrap;
          flex-shrink: 0;
        }
        .overview-status.done {
          color: var(--hc-accent);
        }
        .tile-foot {
          display: flex;
          flex-direction: column;
          gap: 3px;
          padding-top: 6px;
          border-top: 1px solid var(--hc-border);
        }
        .spatial-tag {
          font-size: 11px;
          font-weight: 600;
          color: var(--hc-accent);
        }
        .entity-id-line {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 10.5px;
          color: var(--secondary-text-color, #64748b);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: block;
        }
        .wizard-step {
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .wizard-step-head {
          display: flex;
          align-items: flex-start;
          gap: 10px;
        }
        .wizard-badge {
          padding: 3px 9px;
          border-radius: 7px;
          background: var(--hc-accent);
          color: var(--hc-on-accent);
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .wizard-empty {
          padding: 14px;
          border-radius: 9px;
          border: 1px dashed var(--hc-border-strong);
          font-size: 12.5px;
          color: var(--secondary-text-color, #64748b);
        }
        input[type="text"], input[type="number"], textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 9px 11px;
          border-radius: 9px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface-elevated);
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
          padding: 11px 13px;
          border-radius: 9px;
          border: 1px solid var(--hc-accent-border);
          background: var(--hc-accent-soft);
          font-size: 13px;
        }
        .warn-box {
          padding: 11px 13px;
          border-radius: 9px;
          border: 1px solid rgba(217, 119, 6, 0.45);
          background: rgba(245, 158, 11, 0.14);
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
          border-radius: 9px;
          border: 1px solid var(--hc-accent);
          background: var(--hc-accent);
          color: var(--hc-on-accent);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        .btn-primary:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .btn-secondary {
          padding: 8px 13px;
          border-radius: 9px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          cursor: pointer;
          font-size: 12px;
          font-weight: 500;
          transition: background 0.15s, border-color 0.15s;
        }
        .btn-secondary:hover:not(:disabled) {
          background: var(--hc-surface-hover);
        }
        .btn-secondary:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .meta {
          font-size: 12px;
          color: var(--secondary-text-color, #64748b);
          font-variant-numeric: tabular-nums;
        }
        /* v1.0.0 calm Manage & fullscreen 2D editor styles */
        .hc-inline-notice {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }
        .hc-manage-section {
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding-bottom: 24px;
          border-bottom: 1px solid var(--hc-border);
        }
        .hc-manage-section:last-child {
          border-bottom: 0;
          padding-bottom: 0;
        }
        /* Premium 4-step Beheer Wizard */
        @keyframes hcWizEnterFwd {
          from { opacity: 0; transform: translateX(14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes hcWizEnterBack {
          from { opacity: 0; transform: translateX(-14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .hc-wiz-enter-fwd {
          animation: hcWizEnterFwd 0.26s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .hc-wiz-enter-back {
          animation: hcWizEnterBack 0.26s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .mg-shell {
          max-width: 900px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 20px;
          padding: 4px 0 18px;
        }
        .mg-top-row {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 8px 16px;
        }
        .mg-summary-line {
          margin: 0;
          font-size: 12px;
          color: var(--secondary-text-color, #64748b);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .mg-stepper-wrap {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .mg-stepper {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .mg-stepper::-webkit-scrollbar { display: none; }
        @media (max-width: 680px) {
          .mg-stepper {
            grid-auto-flow: column;
            grid-template-columns: none;
            grid-auto-columns: minmax(140px, 1fr);
          }
        }
        .mg-step-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          min-height: 48px;
          padding: 8px 12px;
          border-radius: 12px;
          border: 0;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          text-align: left;
          cursor: pointer;
          transition: background-color 0.16s ease, color 0.16s ease, transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mg-step-btn:hover {
          background: color-mix(in srgb, var(--primary-text-color, #0f172a) 5%, transparent);
          color: var(--primary-text-color, #0f172a);
        }
        .mg-step-btn.active {
          background: color-mix(in srgb, var(--primary-text-color, #0f172a) 8%, transparent);
          color: var(--primary-text-color, #0f172a);
        }
        .mg-step-btn:active { transform: scale(0.98); }
        .mg-step-num {
          width: 24px;
          height: 24px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 11.5px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
          background: color-mix(in srgb, var(--primary-text-color, #0f172a) 10%, transparent);
          color: var(--secondary-text-color, #64748b);
          transition: background-color 0.18s ease, color 0.18s ease;
        }
        .mg-step-btn.active .mg-step-num {
          background: var(--hc-accent, #0284c7);
          color: #fff;
        }
        .mg-step-btn.done .mg-step-num {
          background: #059669;
          color: #fff;
        }
        .mg-step-text {
          min-width: 0;
          display: flex;
          flex-direction: column;
        }
        .mg-step-label {
          font-size: 12.5px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .mg-step-sub {
          font-size: 11px;
          opacity: 0.78;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .mg-progress-track {
          height: 2px;
          width: 100%;
          border-radius: 999px;
          overflow: hidden;
          background: var(--hc-border);
        }
        .mg-progress-fill {
          height: 100%;
          width: 100%;
          background: var(--hc-accent, #0284c7);
          transform-origin: left center;
          transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mg-stage {
          min-height: 360px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 28px;
          padding-top: 6px;
        }
        .mg-step-body {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .mg-head-row {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 12px;
        }
        .mg-heading {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
          letter-spacing: -0.01em;
        }
        .mg-sub {
          margin: 4px 0 0;
          font-size: 13px;
          color: var(--secondary-text-color, #64748b);
          max-width: 66ch;
        }
        .mg-cat-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 600px) {
          .mg-cat-grid { grid-template-columns: 1fr; }
        }
        .mg-cat-card {
          display: flex;
          flex-direction: column;
          gap: 3px;
          padding: 15px 16px;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: transparent;
          color: inherit;
          text-align: left;
          cursor: pointer;
          transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mg-cat-card:hover {
          border-color: color-mix(in srgb, var(--primary-text-color, #0f172a) 28%, transparent);
          transform: translateY(-1px);
        }
        .mg-cat-card.active {
          border-color: var(--hc-accent, #0284c7);
          background: color-mix(in srgb, var(--hc-accent, #0284c7) 10%, transparent);
        }
        .mg-cat-title { font-size: 14px; font-weight: 600; }
        .mg-cat-sub { font-size: 12px; color: var(--secondary-text-color, #64748b); font-variant-numeric: tabular-nums; }
        .mg-list-block, .mg-sub-block {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .mg-list-block, .mg-divider-top {
          border-top: 1px solid var(--hc-border);
          padding-top: 18px;
        }
        .mg-list-head {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .mg-list-title {
          font-size: 12.5px;
          font-weight: 600;
          margin: 0;
        }
        .mg-rows {
          display: flex;
          flex-direction: column;
        }
        .mg-border-y {
          border-top: 1px solid var(--hc-border);
          border-bottom: 1px solid var(--hc-border);
        }
        .mg-scroll-list { max-height: 240px; overflow-y: auto; }
        .mg-scroll-list-tall { max-height: 390px; overflow-y: auto; }
        .mg-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          padding: 10px 0;
          border-bottom: 1px solid var(--hc-border);
        }
        .mg-row:last-child { border-bottom: 0; }
        .mg-row-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
        .mg-row-name { font-size: 13.5px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .mg-row-desc { font-size: 12px; color: var(--secondary-text-color, #64748b); }
        .mg-row-desc.missing { font-style: italic; opacity: 0.72; }
        .mg-row-status { font-size: 11.5px; font-weight: 600; color: var(--secondary-text-color, #64748b); white-space: nowrap; flex-shrink: 0; }
        .mg-row-status.done { color: #059669; }
        .mg-textarea {
          width: 100%;
          box-sizing: border-box;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: color-mix(in srgb, var(--primary-text-color, #0f172a) 4%, transparent);
          padding: 10px 12px;
          font-size: 12px;
          color: inherit;
        }
        .mg-dashed-box {
          border: 1px dashed var(--hc-border);
          border-radius: 12px;
          padding: 24px 16px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .mg-empty-inline {
          margin: 0;
          font-size: 13px;
          color: var(--secondary-text-color, #64748b);
        }
        .mg-switch-row {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 15px 0;
          border-bottom: 1px solid var(--hc-border);
          cursor: pointer;
        }
        .mg-switch-row:last-child { border-bottom: 0; }
        .mg-switch-input {
          position: absolute;
          opacity: 0;
          width: 1px;
          height: 1px;
        }
        .mg-switch-track {
          position: relative;
          width: 42px;
          height: 24px;
          border-radius: 999px;
          flex-shrink: 0;
          background: color-mix(in srgb, var(--primary-text-color, #0f172a) 22%, transparent);
          transition: background-color 0.18s ease;
        }
        .mg-switch-thumb {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 18px;
          height: 18px;
          border-radius: 999px;
          background: #fff;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
          transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mg-switch-input:checked + .mg-switch-track {
          background: var(--hc-accent, #0284c7);
        }
        .mg-switch-input:checked + .mg-switch-track .mg-switch-thumb {
          transform: translateX(18px);
        }
        .mg-switch-input:focus-visible + .mg-switch-track {
          outline: 2px solid var(--hc-accent, #0284c7);
          outline-offset: 2px;
        }
        .mg-card-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
        }
        @media (max-width: 680px) {
          .mg-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        .mg-card-btn {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid var(--hc-border);
          background: transparent;
          color: inherit;
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mg-card-btn:hover { border-color: color-mix(in srgb, var(--primary-text-color, #0f172a) 28%, transparent); }
        .mg-card-btn.active {
          border-color: var(--hc-accent, #0284c7);
          background: color-mix(in srgb, var(--hc-accent, #0284c7) 10%, transparent);
          font-weight: 600;
        }
        .mg-search {
          width: 220px;
          max-width: 100%;
          box-sizing: border-box;
        }
        .mg-saved-row {
          padding: 13px 0;
          border-bottom: 1px solid var(--hc-border);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .mg-saved-row:last-child { border-bottom: 0; }
        .mg-saved-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .mg-code {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px;
          font-weight: 600;
        }
        .mg-saved-text {
          margin: 0;
          font-size: 12.5px;
          line-height: 1.45;
          color: var(--secondary-text-color, #64748b);
        }
        .mg-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          border-top: 1px solid var(--hc-border);
          padding-top: 14px;
        }
        @media (prefers-reduced-motion: reduce) {
          .hc-wiz-enter-fwd, .hc-wiz-enter-back { animation: none !important; }
          .mg-progress-fill, .mg-switch-track, .mg-switch-thumb, .mg-step-btn, .mg-cat-card, .mg-card-btn, .cs-preset-card, .cs-item-row, .cs-source-row, .cs-switch-pill, .cs-switch-knob, .gw-goal-card { transition: none !important; }
        }
        /* Calm Start / Intro screen */
        .gw-shell {
          max-width: 900px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 32px;
          padding: 18px 0 28px;
        }
        .gw-rail {
          display: flex;
          align-items: center;
          gap: 10px;
          overflow-x: auto;
          scrollbar-width: none;
          padding-bottom: 2px;
        }
        .gw-rail::-webkit-scrollbar { display: none; }
        .gw-rail-btn {
          border: 0;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 12.5px;
          font-weight: 500;
          padding: 4px 6px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .gw-rail-btn.active { color: var(--primary-text-color, #0f172a); font-weight: 600; }
        .gw-rail-btn.done { color: var(--primary-text-color, #0f172a); }
        .gw-rail-num {
          width: 22px;
          height: 22px;
          border-radius: 6px;
          border: 1px solid var(--hc-border);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 10.5px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }
        .gw-rail-btn.active .gw-rail-num {
          background: var(--hc-accent, #0284c7);
          border-color: var(--hc-accent, #0284c7);
          color: #fff;
        }
        .gw-rail-btn.done .gw-rail-num {
          background: color-mix(in srgb, #059669 15%, transparent);
          border-color: color-mix(in srgb, #059669 38%, transparent);
          color: #059669;
        }
        .gw-rail-line {
          height: 1px;
          flex: 1;
          min-width: 18px;
          background: var(--hc-border);
        }
        .gw-rail-line.done { background: color-mix(in srgb, var(--hc-accent, #0284c7) 45%, transparent); }
        .gw-stage {
          display: flex;
          flex-direction: column;
          gap: 24px;
          min-height: 320px;
        }
        .gw-head {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-width: 680px;
        }
        .gw-kicker {
          margin: 0;
          font-size: 12px;
          font-weight: 600;
          color: var(--hc-accent, #0284c7);
          font-variant-numeric: tabular-nums;
        }
        .gw-title {
          margin: 0;
          font-size: clamp(24px, 3vw, 32px);
          font-weight: 600;
          letter-spacing: -0.02em;
          line-height: 1.18;
          text-wrap: balance;
        }
        .gw-sub {
          margin: 0;
          font-size: 14px;
          line-height: 1.55;
          color: var(--secondary-text-color, #64748b);
        }
        .gw-goal-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 820px) { .gw-goal-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 540px) { .gw-goal-grid { grid-template-columns: 1fr; } }
        .gw-goal-card {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 14px;
          padding: 15px 16px;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: transparent;
          color: inherit;
          text-align: left;
          cursor: pointer;
          transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .gw-goal-card:hover { border-color: color-mix(in srgb, var(--primary-text-color, #0f172a) 28%, transparent); }
        .gw-goal-card.active {
          border-color: var(--hc-accent, #0284c7);
          background: color-mix(in srgb, var(--hc-accent, #0284c7) 9%, transparent);
        }
        .gw-goal-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .gw-goal-num { font-size: 11px; font-weight: 600; color: var(--secondary-text-color, #64748b); font-variant-numeric: tabular-nums; }
        .gw-goal-card.active .gw-goal-num { color: var(--hc-accent, #0284c7); }
        .gw-goal-icon {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: 1px solid var(--hc-border);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--secondary-text-color, #64748b);
        }
        .gw-goal-card.active .gw-goal-icon { border-color: var(--hc-accent-border); color: var(--hc-accent, #0284c7); background: var(--hc-accent-soft); }
        .gw-goal-body { display: flex; flex-direction: column; gap: 3px; }
        .gw-goal-title { font-size: 13.5px; font-weight: 600; }
        .gw-goal-desc { font-size: 12px; line-height: 1.45; color: var(--secondary-text-color, #64748b); }
        .gw-onboard {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 18px;
          border-radius: 12px;
          border: 1px solid var(--hc-accent-border);
          background: color-mix(in srgb, var(--hc-accent, #0284c7) 6%, transparent);
        }
        .gw-onboard-copy { display: flex; flex-direction: column; gap: 5px; flex: 1; min-width: 240px; }
        .gw-onboard-top { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
        .gw-progress-track { height: 6px; max-width: 360px; border-radius: 99px; background: var(--hc-border); overflow: hidden; margin-top: 4px; }
        .gw-progress-fill { height: 100%; background: var(--hc-accent, #0284c7); border-radius: 99px; transition: width 0.25s ease; }
        .gw-cat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
        @media (max-width: 600px) { .gw-cat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        .gw-q-list { display: flex; flex-direction: column; max-height: 310px; overflow-y: auto; border-top: 1px solid var(--hc-border); }
        .gw-q-row {
          display: grid;
          grid-template-columns: minmax(160px, 1.1fr) minmax(110px, 0.8fr) minmax(180px, 1.4fr);
          gap: 8px;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid var(--hc-border);
        }
        @media (max-width: 700px) { .gw-q-row { grid-template-columns: 1fr; gap: 6px; } }
        .gw-q-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: 12.5px; }
        .gw-q-meta strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .gw-check-list { display: flex; flex-direction: column; max-height: 240px; overflow-y: auto; border-top: 1px solid var(--hc-border); }
        .gw-check-row { display: flex; align-items: flex-start; gap: 10px; padding: 9px 4px; border-bottom: 1px solid var(--hc-border); cursor: pointer; }
        .gw-note-box {
          padding: 10px 12px;
          border-radius: 8px;
          font-size: 12.5px;
          line-height: 1.45;
          background: color-mix(in srgb, var(--primary-text-color, #0f172a) 4%, transparent);
          border: 1px solid var(--hc-border);
        }
        .gw-note-warn { background: color-mix(in srgb, #d97706 9%, transparent); border-color: color-mix(in srgb, #d97706 30%, transparent); }
        .gw-form-stack { display: flex; flex-direction: column; gap: 12px; }
        .gw-chip-row { display: flex; flex-wrap: wrap; gap: 7px; }
        .gw-sug-chip {
          border: 1px solid var(--hc-border);
          border-radius: 8px;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          font-size: 12px;
          font-weight: 500;
          padding: 5px 10px;
          cursor: pointer;
        }
        .gw-sug-chip:hover { border-color: var(--hc-accent-border); color: var(--primary-text-color, #0f172a); }
        .gw-panel {
          border: 1px solid var(--hc-border);
          border-radius: 12px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .gw-panel-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
        .gw-ai-btns { display: flex; flex-wrap: wrap; gap: 8px; }
        .gw-paste-center { align-items: center; text-align: center; padding: 28px 18px; }
        .gw-disclosure { display: flex; flex-direction: column; align-items: flex-start; }
        .gw-shortcuts-bar {
          border-top: 1px solid var(--hc-border);
          padding-top: 20px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .gw-foot-link {
          border: 0;
          background: transparent;
          color: var(--primary-text-color, #0f172a);
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          padding: 2px 0;
        }
        .gw-foot-link:hover { color: var(--hc-accent, #0284c7); }
        /* Calm Context Studio & 2D Plattegrond wizard helpers */
        .fp-shell-clean {
          max-width: 1180px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding: 4px 0 18px;
        }
        .fp-wiz-header {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .fp-topbar-clean {
          border-bottom: 1px solid var(--hc-border);
          padding-bottom: 10px;
        }
        .cs-preset-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 820px) { .cs-preset-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 540px) { .cs-preset-grid { grid-template-columns: 1fr; } }
        .cs-preset-card {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          padding: 12px 13px;
          min-height: 56px;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: transparent;
          color: inherit;
          text-align: left;
          cursor: pointer;
          transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .cs-preset-card:hover { border-color: color-mix(in srgb, var(--primary-text-color, #0f172a) 26%, transparent); }
        .cs-preset-card.active {
          border-color: var(--hc-accent, #0284c7);
          background: color-mix(in srgb, var(--hc-accent, #0284c7) 9%, transparent);
        }
        .cs-icon-box {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .cs-icon-box.lg { width: 34px; height: 34px; border-radius: 10px; }
        .cs-preset-copy { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
        .cs-preset-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
        .cs-preset-title { font-size: 13px; font-weight: 600; line-height: 1.3; }
        .cs-preset-desc { font-size: 11.5px; color: var(--secondary-text-color, #64748b); line-height: 1.35; }
        .cs-count { font-size: 11.5px; font-weight: 400; color: var(--secondary-text-color, #64748b); font-variant-numeric: tabular-nums; margin-left: 6px; }
        .cs-source-row {
          width: 100%;
          border: 0;
          border-bottom: 1px solid var(--hc-border);
          background: transparent;
          color: inherit;
          text-align: left;
          font-family: inherit;
        }
        .cs-source-row:hover { background: color-mix(in srgb, var(--primary-text-color, #0f172a) 3%, transparent); }
        .cs-switch-pill {
          position: relative;
          width: 42px;
          height: 24px;
          border-radius: 999px;
          flex-shrink: 0;
          background: color-mix(in srgb, var(--primary-text-color, #0f172a) 22%, transparent);
          transition: background-color 0.18s ease;
        }
        .cs-switch-pill.on { background: var(--hc-accent, #0284c7); }
        .cs-switch-knob {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 18px;
          height: 18px;
          border-radius: 999px;
          background: #fff;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
          transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .cs-switch-pill.on .cs-switch-knob { transform: translateX(18px); }
        .cs-toggles-strip {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px 20px;
          border-top: 1px solid var(--hc-border);
          border-bottom: 1px solid var(--hc-border);
          padding: 10px 0;
        }
        .cs-mini-switch {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: var(--secondary-text-color, #64748b);
          cursor: pointer;
          white-space: nowrap;
        }
        .mg-switch-track.sm { width: 34px; height: 20px; }
        .mg-switch-thumb.sm { width: 14px; height: 14px; }
        .mg-switch-input:checked + .mg-switch-track.sm .mg-switch-thumb.sm { transform: translateX(14px); }
        .cs-item-row {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 6px;
          border: 0;
          border-bottom: 1px solid var(--hc-border);
          background: transparent;
          color: inherit;
          text-align: left;
          cursor: pointer;
          transition: background-color 0.14s ease;
        }
        .cs-item-row:last-child { border-bottom: 0; }
        .cs-item-row:hover { background: color-mix(in srgb, var(--primary-text-color, #0f172a) 3%, transparent); }
        .cs-item-row.selected { background: color-mix(in srgb, var(--hc-accent, #0284c7) 9%, transparent); }
        .cs-row-meta {
          font-size: 11.5px;
          color: var(--secondary-text-color, #64748b);
          white-space: nowrap;
          flex-shrink: 0;
        }
        .hc-stat-strip {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          border-top: 1px solid var(--hc-border);
          border-bottom: 1px solid var(--hc-border);
        }
        .hc-stat-cell {
          padding: 14px 16px;
          border-right: 1px solid var(--hc-border);
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }
        .hc-stat-cell:last-child {
          border-right: 0;
        }
        .hc-stat-num {
          font-size: 22px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          line-height: 1.15;
        }
        .hc-stat-unit {
          font-size: 12px;
          font-weight: 500;
          color: var(--secondary-text-color, #64748b);
        }
        .hc-stat-val {
          font-size: 13.5px;
          font-weight: 600;
          line-height: 1.3;
          margin-top: 3px;
        }
        @media (max-width: 720px) {
          .hc-stat-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .hc-stat-cell:nth-child(2n) {
            border-right: 0;
          }
          .hc-stat-cell:nth-child(-n+2) {
            border-bottom: 1px solid var(--hc-border);
          }
        }
        .hc-flat-step {
          background: transparent !important;
          border: 0 !important;
          padding: 2px 0 6px !important;
        }
        .hc-seg-row {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }
        @media (max-width: 600px) {
          .hc-seg-row {
            grid-template-columns: 1fr;
          }
        }
        .hc-cat-btn {
          text-align: left;
          padding: 10px 13px;
          border-radius: 9px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface);
          color: var(--primary-text-color);
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 2px;
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }
        .hc-cat-btn:hover {
          border-color: var(--hc-border-strong);
        }
        .hc-cat-btn.active {
          border-color: var(--hc-accent-border);
          background: var(--hc-accent-soft);
        }
        .hc-cat-title {
          font-size: 13px;
          font-weight: 600;
        }
        .hc-flat-list {
          max-height: 240px;
          overflow-y: auto;
          border-top: 1px solid var(--hc-border);
          border-bottom: 1px solid var(--hc-border);
        }
        .hc-flat-list-tall {
          max-height: 420px;
        }
        .hc-flat-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 9px 4px;
          border-bottom: 1px solid var(--hc-border);
        }
        .hc-flat-row:last-child {
          border-bottom: 0;
        }
        .hc-row-status {
          font-size: 11px;
          font-weight: 600;
          color: var(--secondary-text-color, #64748b);
          white-space: nowrap;
        }
        .hc-row-status.done {
          color: #10b981;
        }
        .fp-shell {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-height: 0;
          flex: 1;
        }
        .fp-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: nowrap;
          gap: 10px;
          padding: 7px 10px;
          border-radius: 10px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface);
          flex-shrink: 0;
          position: relative;
          z-index: 30;
        }
        .fp-topbar-left,
        .fp-topbar-right {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
        }
        .fp-topbar-left {
          overflow-x: auto;
          scrollbar-width: none;
        }
        .fp-topbar-left::-webkit-scrollbar {
          display: none;
        }
        .fp-topbar-select {
          height: 30px;
          max-width: 195px;
          border-radius: 7px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          font-size: 12.5px;
          font-weight: 600;
          padding: 0 8px;
          flex-shrink: 0;
        }
        .fp-tb-sep {
          width: 1px;
          height: 18px;
          background: var(--hc-border);
          flex-shrink: 0;
        }
        .fp-seg {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          padding: 2px;
          border-radius: 8px;
          background: var(--hc-surface-elevated);
          border: 1px solid var(--hc-border);
          flex-shrink: 0;
        }
        .fp-seg-btn {
          border: 1px solid transparent;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          font-size: 12px;
          font-weight: 500;
          padding: 4px 10px;
          border-radius: 6px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background-color 120ms ease, color 120ms ease;
        }
        .fp-seg-btn:hover {
          color: var(--primary-text-color);
        }
        .fp-seg-btn.active {
          background: var(--hc-surface);
          color: var(--primary-text-color);
          border-color: var(--hc-border-strong);
          font-weight: 600;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
        }
        .fp-tb-btn {
          height: 30px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          font-size: 12px;
          font-weight: 500;
          padding: 0 9px;
          border-radius: 7px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background-color 120ms ease, border-color 120ms ease;
        }
        .fp-tb-btn:hover:not(:disabled) {
          background: var(--hc-surface-hover);
          border-color: var(--hc-border-strong);
        }
        .fp-tb-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .fp-tb-btn.fp-tb-icon {
          width: 30px;
          padding: 0;
        }
        .fp-tb-btn.is-open {
          background: var(--hc-surface);
          border-color: var(--hc-accent-border);
          color: var(--primary-text-color);
        }
        .fp-menu-anchor {
          position: relative;
          flex-shrink: 0;
        }
        .fp-view-popover {
          position: absolute;
          top: calc(100% + 6px);
          right: 0;
          width: 268px;
          max-height: min(76dvh, 520px);
          overflow-y: auto;
          padding: 10px;
          border-radius: 12px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface);
          box-shadow: 0 18px 44px rgba(0, 0, 0, 0.28);
          display: flex;
          flex-direction: column;
          gap: 8px;
          z-index: 90;
        }
        .fp-pop-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .fp-pop-label {
          font-size: 10.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--secondary-text-color, #64748b);
        }
        .fp-pop-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
        }
        .fp-pop-chip {
          padding: 4px 8px;
          border-radius: 6px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
        }
        .fp-pop-chip:hover {
          border-color: var(--hc-border-strong);
        }
        .fp-pop-chip.active {
          background: var(--hc-accent-soft);
          border-color: var(--hc-accent-border);
          color: var(--primary-text-color);
          font-weight: 600;
        }
        .fp-pop-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          border: 0;
          background: transparent;
          color: var(--primary-text-color);
          font-size: 12px;
          font-weight: 500;
          padding: 7px 8px;
          border-radius: 7px;
          cursor: pointer;
          text-align: left;
        }
        .fp-pop-row:hover {
          background: var(--hc-surface-hover);
        }
        .fp-pop-row.active {
          background: var(--hc-accent-soft);
          font-weight: 600;
        }
        .fp-pop-row.danger {
          color: #e11d48;
        }
        .fp-pop-sep {
          height: 1px;
          background: var(--hc-border);
          margin: 2px 0;
        }
        .fp-pop-field {
          display: flex;
          flex-direction: column;
          gap: 3px;
          font-size: 11px;
          color: var(--secondary-text-color, #64748b);
        }
        .fp-pop-field input,
        .fp-pop-select {
          padding: 5px 7px;
          border-radius: 6px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface-elevated);
          color: var(--primary-text-color);
          font-size: 12px;
        }
        .fp-inline-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 9px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface);
          flex-shrink: 0;
        }
        .fp-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 8px;
          padding: 56px 20px;
          border-radius: 12px;
          border: 1px dashed var(--hc-border-strong);
          background: var(--hc-surface);
        }
        .fp-canvas-empty {
          position: absolute;
          inset: 0;
          z-index: 8;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 6px;
          padding: 20px;
          background: color-mix(in srgb, var(--primary-background-color, #0f172a) 68%, transparent);
          backdrop-filter: blur(2px);
        }
        .fp-canvas-col {
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 0;
          gap: 6px;
        }
        .fp-canvas-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-shrink: 0;
        }
        .fp-zoom-inline {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
        }
        .fp-side-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2px;
          padding: 3px;
          border-radius: 8px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-elevated);
          flex-shrink: 0;
        }
        .fp-side-tab {
          border: 1px solid transparent;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          font-size: 12px;
          font-weight: 600;
          padding: 5px 8px;
          border-radius: 6px;
          cursor: pointer;
          white-space: nowrap;
        }
        .fp-side-tab.active {
          background: var(--hc-surface);
          border-color: var(--hc-border-strong);
          color: var(--primary-text-color);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
        }
        .fp-side-scroll {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-height: 0;
          overflow-y: auto;
          flex: 1;
          padding-right: 2px;
        }
        .fp-side-block {
          display: flex;
          flex-direction: column;
          gap: 9px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--hc-border);
        }
        .fp-side-block:last-child {
          border-bottom: 0;
        }
        .fp-collapse-toggle {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          border: 0;
          border-top: 1px solid var(--hc-border);
          background: transparent;
          color: var(--primary-text-color);
          font-size: 12px;
          font-weight: 600;
          padding: 8px 0 2px;
          cursor: pointer;
        }
        .fp-collapse-body {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding-top: 4px;
        }
        .fp-dev-list {
          display: flex;
          flex-direction: column;
          gap: 5px;
          overflow-y: auto;
          min-height: 0;
          flex: 1;
        }
        .fp-link-btn {
          border: 0;
          background: transparent;
          color: var(--secondary-text-color, #64748b);
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          padding: 4px 0;
        }
        .fp-link-btn:hover {
          color: var(--primary-text-color);
          text-decoration: underline;
        }
        .fp-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 300px;
          gap: 12px;
          align-items: stretch;
          min-height: 0;
          flex: 1;
        }
        @media (max-width: 1040px) {
          .fp-layout {
            grid-template-columns: 1fr;
          }
          .fp-sidebar {
            display: none !important;
          }
        }
        @media (max-width: 768px) {
          .fp-desktop-only {
            display: none !important;
          }
          .fp-seg-btn {
            min-height: 36px;
            padding: 5px 11px;
          }
          .fp-tb-btn {
            min-height: 36px;
          }
          .fp-topbar-select {
            height: 36px;
            max-width: 150px;
          }
          .fp-tb-btn.fp-tb-icon {
            width: 36px;
          }
        }
        .fp-scroll-viewport {
          flex: 1;
          min-height: 0;
          overflow: auto;
          display: flex;
          flex-direction: column;
          border-radius: 10px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface);
          padding: 12px;
        }
        .flow.fp-fullscreen .fp-layout {
          display: flex;
          flex-direction: row;
          flex: 1;
          min-height: 0;
          height: calc(100dvh - 48px);
          position: relative;
          gap: 0;
          overflow: hidden;
        }
        .flow.fp-fullscreen .fp-canvas-col {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-width: 0;
          min-height: 0;
          background: color-mix(in srgb, var(--primary-background-color, #eef1f5) 92%, #000000 4%);
        }
        .flow.fp-fullscreen .fp-scroll-viewport {
          flex: 1;
          min-height: 0;
          max-height: none;
          border: 0;
          border-radius: 0;
          background: transparent;
          padding: 20px 24px !important;
          display: flex;
          flex-direction: column;
          overflow: auto;
        }
        .flow.fp-fullscreen .fp-zoom-stage {
          max-width: none;
          min-width: 0;
          margin: auto;
          flex-shrink: 0;
        }
        .flow.fp-fullscreen .fp-sidebar {
          display: none;
        }
        .flow.fp-fullscreen .fp-sidebar.is-open {
          display: flex;
          flex-direction: column;
          width: 292px;
          flex-shrink: 0;
          height: 100%;
          overflow-y: auto;
          padding: 12px;
          border: 0;
          border-left: 1px solid var(--hc-border);
          border-radius: 0;
          background: var(--hc-surface);
          box-shadow: none;
          z-index: 928;
        }
        @media (max-width: 1023px) {
          .flow.fp-fullscreen .fp-fs-left {
            position: fixed;
            top: 48px;
            bottom: 0;
            left: 0;
            box-shadow: 0 18px 46px rgba(0, 0, 0, 0.24);
          }
          .flow.fp-fullscreen .fp-sidebar.is-open {
            position: fixed;
            top: 48px;
            bottom: 0;
            right: 0;
            width: 300px;
            max-width: 90vw;
            box-shadow: 0 18px 46px rgba(0, 0, 0, 0.24);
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
        .fp-front-edge-outer {
          margin-left: 34px;
          margin-bottom: 4px;
          padding: 3px 8px;
          border-radius: 6px;
          border: 1px dashed var(--primary-color, #0284c7);
          background: rgba(3, 169, 244, 0.14);
          color: var(--primary-color, #0284c7);
          font-size: 10px;
          font-weight: 700;
          text-align: center;
          letter-spacing: 0.03em;
        }
        .fp-front-edge-outer-vert {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px 3px;
          border-radius: 6px;
          border: 1px dashed var(--primary-color, #0284c7);
          background: rgba(3, 169, 244, 0.14);
          color: var(--primary-color, #0284c7);
          font-size: 10px;
          font-weight: 700;
          writing-mode: vertical-rl;
          flex-shrink: 0;
        }
        .fp-canvas {
          position: relative;
          width: 100%;
          min-height: 440px;
          border-radius: 10px;
          border: 1px solid var(--hc-border-strong);
          background-color: var(--primary-background-color, #f8fafc);
          background-image:
            linear-gradient(to right, rgba(100, 116, 139, 0.14) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(100, 116, 139, 0.14) 1px, transparent 1px);
          overflow: hidden;
          user-select: none;
          touch-action: none;
        }
        .fp-room {
          position: absolute;
          border: 3px solid #0284c7;
          border-radius: 4px;
          box-sizing: border-box;
          cursor: move;
          z-index: 2;
          padding: 8px;
        }
        .fp-room.locked {
          cursor: pointer;
        }
        .fp-room.selected {
          z-index: 3;
        }
        .fp-room-label {
          font-size: 12px;
          display: inline-flex;
          flex-direction: column;
          gap: 1px;
          pointer-events: none;
          background: color-mix(in srgb, var(--hc-surface) 84%, transparent);
          backdrop-filter: blur(4px);
          padding: 3px 7px;
          border-radius: 5px;
          max-width: calc(100% - 8px);
          width: fit-content;
          position: relative;
          z-index: 5;
        }
        .fp-zone-tag {
          font-size: 10px;
          opacity: 0.82;
          font-variant-numeric: tabular-nums;
        }
        .fp-resize-handle {
          position: absolute;
          width: 11px;
          height: 11px;
          border-radius: 2px;
          border: 1px solid #fff;
          background: var(--primary-color, #0284c7);
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
          z-index: 5;
        }
        .fp-rh-nw { left: -6px; top: -6px; cursor: nwse-resize; }
        .fp-rh-n  { left: 50%; top: -6px; transform: translateX(-50%); cursor: ns-resize; }
        .fp-rh-ne { right: -6px; top: -6px; cursor: nesw-resize; }
        .fp-rh-e  { right: -6px; top: 50%; transform: translateY(-50%); cursor: ew-resize; }
        .fp-rh-se { right: -6px; bottom: -6px; cursor: nwse-resize; }
        .fp-rh-s  { left: 50%; bottom: -6px; transform: translateX(-50%); cursor: ns-resize; }
        .fp-rh-sw { left: -6px; bottom: -6px; cursor: nesw-resize; }
        .fp-rh-w  { left: -6px; top: 50%; transform: translateY(-50%); cursor: ew-resize; }
        .fp-dist-x {
          position: absolute;
          height: 1px;
          background: rgba(244, 63, 94, 0.9);
          transform: translateY(-50%);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .fp-dist-x::before, .fp-dist-x::after {
          content: "";
          position: absolute;
          width: 1px;
          height: 8px;
          background: #f43f5e;
        }
        .fp-dist-x::before { left: 0; }
        .fp-dist-x::after { right: 0; }
        .fp-dist-y {
          position: absolute;
          width: 1px;
          background: rgba(244, 63, 94, 0.9);
          transform: translateX(-50%);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .fp-dist-y::before, .fp-dist-y::after {
          content: "";
          position: absolute;
          height: 1px;
          width: 8px;
          background: #f43f5e;
        }
        .fp-dist-y::before { top: 0; }
        .fp-dist-y::after { bottom: 0; }
        .fp-dist-pill {
          background: #f43f5e;
          color: #fff;
          font-size: 9px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-weight: 600;
          padding: 1px 4px;
          border-radius: 3px;
          white-space: nowrap;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
        }
        .fp-pin-wrap {
          position: absolute;
          transform: translate(-50%, -50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          z-index: 4;
          cursor: grab;
        }
        .fp-pin-wrap:hover, .fp-pin-wrap.selected, .fp-pin-wrap.prompt-selected {
          z-index: 12;
        }
        .fp-pin-wrap.prompt-selected .fp-pin-btn {
          transform: scale(1.12);
          box-shadow: 0 0 0 2px var(--hc-accent), 0 3px 10px rgba(0, 0, 0, 0.35);
        }
        .fp-pin-check {
          position: absolute;
          top: -4px;
          right: -4px;
          width: 14px;
          height: 14px;
          border-radius: 999px;
          background: var(--hc-accent);
          color: var(--hc-on-accent);
          font-size: 9px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .fp-pin-btn {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          border: 2px solid #0284c7;
          background: var(--hc-surface);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
          transition: transform 0.12s ease;
        }
        .fp-pin-wrap:hover .fp-pin-btn {
          transform: scale(1.1);
        }
        .fp-pin-wrap.selected .fp-pin-btn {
          transform: scale(1.14);
          box-shadow: 0 0 0 2px var(--hc-accent), 0 3px 10px rgba(0, 0, 0, 0.35);
        }
        .fp-pin-caption {
          margin-top: 2px;
          padding: 1px 6px;
          border-radius: 5px;
          border: 1px solid var(--hc-border-strong);
          background: var(--hc-surface);
          color: var(--primary-text-color);
          font-size: 10px;
          font-weight: 600;
          max-width: 130px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          pointer-events: none;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
        }
        .fp-pin-tooltip {
          display: none;
          position: absolute;
          bottom: calc(100% + 6px);
          left: 50%;
          transform: translateX(-50%);
          white-space: nowrap;
          padding: 4px 8px;
          border-radius: 6px;
          background: rgba(15, 23, 42, 0.96);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.16);
          font-size: 11px;
          pointer-events: none;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
          z-index: 25;
        }
        .fp-pin-tooltip[data-edge-x="right"] {
          left: auto;
          right: -4px;
          transform: none;
        }
        .fp-pin-tooltip[data-edge-x="left"] {
          left: -4px;
          right: auto;
          transform: none;
        }
        .fp-pin-tooltip[data-edge-y="bottom"] {
          bottom: auto;
          top: calc(100% + 6px);
        }
        .fp-pin-wrap:hover .fp-pin-tooltip,
        .fp-pin-wrap.selected .fp-pin-tooltip {
          display: block;
        }
        .fp-sidebar {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-height: 0;
          border-radius: 10px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface);
          padding: 10px;
          overflow: hidden;
        }
        .fp-palette-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 7px 8px;
          border-radius: 7px;
          border-bottom: 1px solid var(--hc-border);
          background: transparent;
          cursor: grab;
        }
        .fp-palette-item:last-child {
          border-bottom: 0;
        }
        .fp-bg-overlay {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 0;
          user-select: none;
        }
        .fp-vertex-handle {
          position: absolute;
          width: 13px;
          height: 13px;
          border-radius: 999px;
          border: 2px solid var(--hc-accent, #0284c7);
          background: #ffffff;
          transform: translate(-50%, -50%);
          cursor: grab;
          z-index: 14;
          box-shadow: 0 1px 5px rgba(0, 0, 0, 0.35);
          touch-action: none;
        }
        .fp-vertex-handle:hover {
          transform: translate(-50%, -50%) scale(1.22);
        }
        .fp-vertex-handle.is-selected {
          width: 15px;
          height: 15px;
          background: var(--hc-accent, #0284c7);
          border-color: #ffffff;
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--hc-accent, #0284c7) 40%, transparent), 0 1px 6px rgba(0, 0, 0, 0.35);
          transform: translate(-50%, -50%) scale(1.08);
        }
        .fp-preset-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 520px) {
          .fp-preset-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        .fp-preset-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 12px 10px;
          border-radius: 12px;
          border: 1px solid var(--hc-border);
          background: var(--hc-surface-soft);
          color: var(--hc-text);
          cursor: pointer;
          text-align: center;
          transition: border-color 140ms ease, background 140ms ease, transform 120ms ease;
        }
        .fp-preset-card:hover {
          border-color: var(--hc-accent, #0284c7);
          background: color-mix(in srgb, var(--hc-accent, #0284c7) 8%, var(--hc-surface-soft));
        }
        .fp-preset-label {
          font-size: 12px;
          font-weight: 600;
        }
        .fp-preset-desc {
          font-size: 10.5px;
          color: var(--hc-muted);
        }
        .link-quiet {
          background: transparent;
          border: none;
          padding: 0;
          color: var(--hc-muted);
          cursor: pointer;
          font-family: inherit;
        }
        .link-quiet:hover:not(:disabled) {
          color: var(--hc-text);
          text-decoration: underline;
        }
        .link-quiet:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .fp-vertex-mid {
          position: absolute;
          width: 16px;
          height: 16px;
          border-radius: 999px;
          border: 1px solid var(--hc-accent, #0284c7);
          background: color-mix(in srgb, var(--hc-surface) 92%, var(--hc-accent, #0284c7));
          color: var(--hc-accent, #0284c7);
          font-size: 11px;
          font-weight: 700;
          line-height: 1;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          transform: translate(-50%, -50%);
          cursor: pointer;
          z-index: 13;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
        }
        .brand-beta-badge {
          font-size: 11px;
          font-weight: 500;
          color: var(--secondary-text-color, #64748b);
          margin-left: 4px;
          letter-spacing: 0.01em;
          font-variant-numeric: tabular-nums;
        }
        .fp-mobile-sheet {
          display: none;
        }
        @media (max-width: 1040px) {
          .fp-mobile-sheet {
            display: block;
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 60;
            background: color-mix(in srgb, var(--hc-surface) 96%, transparent);
            backdrop-filter: blur(12px);
            border-top: 1px solid var(--hc-border-strong);
            border-radius: 16px 16px 0 0;
            box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.26);
            padding: 8px 14px calc(14px + env(safe-area-inset-bottom, 0px));
          }
          .fp-mobile-sheet-grab {
            width: 38px;
            height: 4px;
            border-radius: 999px;
            background: var(--hc-border-strong);
            margin: 0 auto 8px;
          }
        }
      </style>

      <div class="hc-shell ${this._activeTab === "floorplan" && !this._fpFullscreen ? "is-fp-shell" : ""}">
        <div class="toolbar">
          <div class="toolbar-brand">
            ${this._narrow ? `<ha-menu-button></ha-menu-button>` : ""}
            <div class="brand-lockup">
              <span class="brand-mark">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 9 4.5-9 4.5-9-4.5Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 17.5 9 4.5 9-4.5"/></svg>
              </span>
              <span class="brand-title">HomeContext</span>
              <span class="brand-beta-badge">1.0.0</span>
            </div>
          </div>

          <div class="toolbar-center">
            <div class="nav-tabs" role="tablist">
              <span class="nav-tab-pill" aria-hidden="true"></span>
              <button class="nav-tab ${this._activeTab === "start" ? "active" : ""}" role="tab" aria-selected="${this._activeTab === "start"}" data-nav-tab="start">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
                <span>Start</span>
              </button>
              <button class="nav-tab ${this._activeTab === "studio" ? "active" : ""}" role="tab" aria-selected="${this._activeTab === "studio"}" data-nav-tab="studio">
                ${this._domainIconSvg("automation", 14)}
                <span>Context Studio</span>
              </button>
              <button class="nav-tab ${this._activeTab === "floorplan" ? "active" : ""}" role="tab" aria-selected="${this._activeTab === "floorplan"}" data-nav-tab="floorplan">
                ${this._domainIconSvg("other", 14)}
                <span>2D Plattegrond</span>
              </button>
              <button class="nav-tab ${this._activeTab === "manage" ? "active" : ""}" role="tab" aria-selected="${this._activeTab === "manage"}" data-nav-tab="manage">
                ${this._domainIconSvg("scene", 14)}
                <span>Beheer</span>
              </button>
            </div>
          </div>

          <div class="token-status">
            <span>${this._selectedIds.size} gekozen · ~${tokenEstimate.toLocaleString()} tokens</span>
          </div>
        </div>

        <div class="flow ${this._activeTab === "floorplan" ? "flow-wide" : ""} ${this._activeTab === "floorplan" && this._fpFullscreen ? "fp-fullscreen" : ""}">
          ${
            this._activeTab === "start"
              ? this._renderStartView()
              : this._activeTab === "studio"
                ? this._renderStudioView()
                : this._activeTab === "floorplan"
                  ? this._renderFloorplanView()
                  : this._renderManageView()
          }
        </div>
      </div>
    `;

    this._bindEvents();
    this._syncTabPill();
    this._syncFpFitStage();
  }

  _bindEvents() {
    const menuBtn = this.shadowRoot.querySelector("ha-menu-button");
    if (menuBtn) {
      menuBtn.hass = this._hass;
      menuBtn.narrow = this._narrow;
    }

    this.shadowRoot.querySelectorAll("[data-nav-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextTab = btn.getAttribute("data-nav-tab");
        if (!nextTab || nextTab === this._activeTab) return;
        this._captureTabRect();
        this._runTransition(() => {
          this._activeTab = nextTab;
          this._render();
        });
      });
    });

    if (this._activeTab === "start") {
      const twoRoundGoals = new Set(["scene", "debug", "dashboard", "custom"]);
      const isTwoRoundNow = twoRoundGoals.has(this._gwGoal);
      const maxStep = isTwoRoundNow ? 5 : 4;

      this.shadowRoot.querySelectorAll("[data-start-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._handleStartAction(btn.getAttribute("data-start-action"));
        });
      });
      this.shadowRoot.getElementById("gwJumpContextBtn")?.addEventListener("click", () => {
        this._gwGoal = "descriptions";
        this._gwContextCat = "all_missing";
        this._feedbackOnlyMissing = true;
        this._gwPreparedPrompt = "";
        this._gwDir = "fwd";
        this._runTransition(() => {
          this._gwStep = 2;
          this._render();
        });
      });
      this.shadowRoot.getElementById("gwJumpContextFromWarnBtn")?.addEventListener("click", () => {
        this._gwGoal = "descriptions";
        this._gwContextCat = "all_missing";
        this._feedbackOnlyMissing = true;
        this._gwPreparedPrompt = "";
        this._gwDir = "fwd";
        this._runTransition(() => {
          this._gwStep = 2;
          this._render();
        });
      });
      this.shadowRoot.querySelectorAll("[data-gw-goal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const g = btn.getAttribute("data-gw-goal");
          if (!g) return;
          this._gwGoal = g;
          this._gwPreparedPrompt = "";
          this._gwCopyStatus = null;
          this._gwPasteText = "";
          this._gwPasteError = "";
          this._gwSelectionError = "";
          this._gwVerifiedMsg = "";
          const presetMap = { scene: "scene_builder", debug: "debug_issue", dashboard: "dashboard_card_edit", custom: "none" };
          if (presetMap[g]) this._selectedPreset = presetMap[g];
          this._render();
        });
      });
      this.shadowRoot.querySelectorAll("[data-gw-step]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = Number(btn.getAttribute("data-gw-step"));
          if (!(next >= 1 && next <= maxStep) || next === this._gwStep) return;
          this._gwDir = next > this._gwStep ? "fwd" : "back";
          if (isTwoRoundNow && next === 4 && !this._gwDetailWish.trim() && this._gwWish.trim()) {
            this._gwDetailWish = this._gwWish.trim();
          }
          this._runTransition(() => {
            this._gwStep = next;
            this._render();
          });
        });
      });
      this.shadowRoot.querySelectorAll("[data-gw-next]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = Number(btn.getAttribute("data-gw-next"));
          this._gwDir = "fwd";
          this._runTransition(() => {
            this._gwStep = next;
            this._render();
          });
        });
      });
      this.shadowRoot.querySelectorAll("[data-gw-ctxcat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._gwContextCat = btn.getAttribute("data-gw-ctxcat") || "all_missing";
          this._gwPreparedPrompt = "";
          this._render();
        });
      });
      this.shadowRoot.getElementById("gwOnlyMissing")?.addEventListener("change", (e) => {
        this._feedbackOnlyMissing = e.target.checked;
        this._gwPreparedPrompt = "";
        this._render();
      });
      this.shadowRoot.getElementById("gwToggleQBtn")?.addEventListener("click", () => {
        this._gwShowQuestionnaire = !this._gwShowQuestionnaire;
        this._render();
      });
      this.shadowRoot.querySelectorAll("[data-gw-note-area]").forEach((inp) => {
        inp.addEventListener("input", (e) => {
          const id = inp.getAttribute("data-gw-note-area");
          this._gwUserNotes[id] = { ...(this._gwUserNotes[id] || {}), area: e.target.value };
          this._gwPreparedPrompt = "";
        });
      });
      this.shadowRoot.querySelectorAll("[data-gw-note-role]").forEach((inp) => {
        inp.addEventListener("input", (e) => {
          const id = inp.getAttribute("data-gw-note-role");
          this._gwUserNotes[id] = { ...(this._gwUserNotes[id] || {}), role: e.target.value };
          this._gwPreparedPrompt = "";
        });
      });
      this.shadowRoot.getElementById("gwFloorSelect")?.addEventListener("change", (e) => {
        this._activeFloorId = e.target.value;
        this._gwPreparedPrompt = "";
        this._render();
      });
      this.shadowRoot.querySelectorAll("[data-gw-sug]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const s = btn.getAttribute("data-gw-sug") || "";
          this._gwWish = this._gwWish.trim() ? `${this._gwWish.trim()}. ${s}` : s;
          this._gwPreparedPrompt = "";
          this._render();
        });
      });
      this.shadowRoot.getElementById("gwWishInput")?.addEventListener("input", (e) => {
        this._gwWish = e.target.value;
        this._gwPreparedPrompt = "";
      });
      this.shadowRoot.getElementById("gwUseStudioBtn")?.addEventListener("click", () => {
        const known = new Set(this._getGwCatalogItems().map((i) => i.id));
        this._gwSelectionSnapshot = [...this._gwConfirmedIds];
        this._gwConfirmedIds = [...this._selectedIds].filter((id) => known.has(id));
        this._gwAiSummary = "Je huidige selectie uit Context Studio is overgenomen.";
        this._gwAiMissing = [];
        this._gwAiUnknown = [];
        if (!this._gwDetailWish.trim() && this._gwWish.trim()) this._gwDetailWish = this._gwWish.trim();
        this._gwDir = "fwd";
        this._runTransition(() => {
          this._gwStep = 4;
          this._render();
        });
      });
      this.shadowRoot.getElementById("gwToStep3Btn")?.addEventListener("click", async () => {
        await this._prepareGuidedPrompt();
        this._gwDir = "fwd";
        this._runTransition(() => {
          this._gwStep = 3;
          this._render();
        });
      });
      this.shadowRoot.getElementById("gwTogglePromptBtn")?.addEventListener("click", () => {
        this._gwShowPrompt = !this._gwShowPrompt;
        this._render();
      });
      this.shadowRoot.querySelectorAll("[data-gw-launch]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const target = btn.getAttribute("data-gw-launch");
          const mode = btn.getAttribute("data-gw-mode") || "round1";
          if (this._gwCopying) return;
          let prompt = "";
          let nextStep = 4;
          if (mode === "round2") {
            prompt = this._buildGwRound2Prompt();
            nextStep = 5;
          } else {
            if (!this._gwPreparedPrompt) await this._prepareGuidedPrompt();
            prompt = this._gwPreparedPrompt;
            nextStep = 4;
          }
          if (!prompt) return;
          this._gwCopying = true;
          this._gwCopyStatus = null;
          this._gwPasteError = "";
          this._gwSelectionError = "";
          this._gwVerifiedMsg = "";
          this._render();

          const ok = await this._copyTextGuaranteed(prompt);
          this._gwCopying = false;
          if (!ok) {
            this._gwShowPrompt = true;
            this._gwCopyStatus = {
              ok: false,
              message: "Automatisch kopiëren lukte niet. Open hieronder de prompt en kopieer handmatig.",
            };
            this._render();
            return;
          }

          const urls = {
            gemini: { label: "Gemini", url: "https://gemini.google.com/app" },
            chatgpt: { label: "ChatGPT", url: "https://chatgpt.com/" },
            claude: { label: "Claude", url: "https://claude.ai/new" },
          };
          if (target !== "copy" && urls[target]) {
            this._openExternalAiUrl(urls[target].url);
            this._gwCopyStatus = {
              ok: true,
              message: `Volledig gekopieerd — ${urls[target].label} geopend in een nieuw tabblad.`,
              targetLabel: urls[target].label,
              targetUrl: urls[target].url,
            };
          } else {
            this._gwCopyStatus = { ok: true, message: "Volledige prompt gekopieerd naar je klembord." };
          }
          if (isTwoRoundNow && nextStep === 4 && !this._gwDetailWish.trim() && this._gwWish.trim()) {
            this._gwDetailWish = this._gwWish.trim();
          }
          this._gwDir = "fwd";
          this._runTransition(() => {
            this._gwStep = nextStep;
            this._render();
          });
        });
      });

      const applySel = (raw) => {
        this._gwSelectionError = "";
        const parsed = this._parseGwSmartSelection(raw);
        if (!parsed.ok) {
          this._gwSelectionError = parsed.error || "Kon selectie-JSON niet lezen.";
          this._render();
          return;
        }
        this._gwSelectionSnapshot = [...this._gwConfirmedIds];
        this._gwConfirmedIds = parsed.selectedIds;
        this._selectedIds = new Set(parsed.selectedIds);
        this._gwAiSummary = parsed.summary;
        this._gwAiMissing = parsed.missingContext;
        this._gwAiUnknown = parsed.unknownIds;
        if (!this._gwDetailWish.trim() && this._gwWish.trim()) this._gwDetailWish = this._gwWish.trim();
        this._gwVerifiedMsg = `AI heeft ${parsed.selectedIds.length} onderdeel(en) aangevinkt. Pas gerust aan voor ronde 2.`;
        this._render();
      };

      this.shadowRoot.getElementById("gwPasteSelBtn")?.addEventListener("click", async () => {
        this._gwSelectionError = "";
        this._gwVerifiedMsg = "";
        const res = await this._readClipboardSafe();
        if (!res.ok) {
          this._gwSelectionError = res.error;
          this._gwShowSelectionManual = true;
          this._render();
          return;
        }
        this._gwSelectionPasteText = res.text;
        applySel(res.text);
      });
      this.shadowRoot.getElementById("gwToggleSelManualBtn")?.addEventListener("click", () => {
        this._gwShowSelectionManual = !this._gwShowSelectionManual;
        this._render();
      });
      this.shadowRoot.getElementById("gwSelManualArea")?.addEventListener("input", (e) => {
        this._gwSelectionPasteText = e.target.value;
      });
      this.shadowRoot.getElementById("gwApplySelManualBtn")?.addEventListener("click", () => {
        applySel(this._gwSelectionPasteText);
      });
      this.shadowRoot.getElementById("gwRestoreSelBtn")?.addEventListener("click", () => {
        if (!this._gwSelectionSnapshot) return;
        this._gwConfirmedIds = this._gwSelectionSnapshot;
        this._selectedIds = new Set(this._gwConfirmedIds);
        this._gwSelectionSnapshot = null;
        this._gwVerifiedMsg = "Vorige selectie is hersteld.";
        this._render();
      });
      this.shadowRoot.getElementById("gwClearSelBtn")?.addEventListener("click", () => {
        this._gwSelectionSnapshot = [...this._gwConfirmedIds];
        this._gwConfirmedIds = [];
        this._selectedIds = new Set();
        this._render();
      });
      this.shadowRoot.querySelectorAll("[data-gw-toggle-id]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const id = cb.getAttribute("data-gw-toggle-id");
          this._gwSelectionSnapshot = [...this._gwConfirmedIds];
          this._gwConfirmedIds = this._gwConfirmedIds.filter((x) => x !== id);
          this._selectedIds = new Set(this._gwConfirmedIds);
          this._render();
        });
      });
      this.shadowRoot.querySelectorAll("[data-gw-add-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-gw-add-id");
          if (!id || this._gwConfirmedIds.includes(id)) return;
          this._gwSelectionSnapshot = [...this._gwConfirmedIds];
          this._gwConfirmedIds = [...this._gwConfirmedIds, id];
          this._selectedIds = new Set(this._gwConfirmedIds);
          this._render();
        });
      });
      this.shadowRoot.getElementById("gwExtraSearchInput")?.addEventListener("input", (e) => {
        this._gwExtraSearch = e.target.value;
        this._render();
      });
      this.shadowRoot.getElementById("gwDetailWishInput")?.addEventListener("input", (e) => {
        this._gwDetailWish = e.target.value;
      });

      this.shadowRoot.getElementById("gwPasteBtn")?.addEventListener("click", async () => {
        this._gwPasteError = "";
        this._gwVerifiedMsg = "";
        const res = await this._readClipboardSafe();
        if (!res.ok) {
          this._gwPasteError = res.error;
          this._gwShowManual = true;
          this._render();
          return;
        }
        this._gwPasteText = res.text;
        this._render();
      });
      this.shadowRoot.getElementById("gwToggleManualBtn")?.addEventListener("click", () => {
        this._gwShowManual = !this._gwShowManual;
        this._render();
      });
      this.shadowRoot.getElementById("gwManualPasteArea")?.addEventListener("input", (e) => {
        this._gwPasteText = e.target.value;
        this._gwVerifiedMsg = "";
      });
      this.shadowRoot.getElementById("gwManualPasteArea")?.addEventListener("change", () => {
        this._render();
      });
      this.shadowRoot.getElementById("gwVerifyApplyBtn")?.addEventListener("click", async () => {
        this._gwPasteError = "";
        if (this._gwGoal === "descriptions") {
          const ext = this._extractCodeBlock(this._gwPasteText);
          try {
            const parsed = JSON.parse(ext.content);
            const entries = {};
            for (const [k, v] of Object.entries(parsed || {})) {
              if (typeof v === "string" && v.trim()) entries[k.trim()] = v.trim();
            }
            if (Object.keys(entries).length === 0) throw new Error("empty");
            this._gwDescSnapshot = { ...this._descriptions };
            await this._hass.callWS({
              type: "homecontext/save_descriptions",
              descriptions: entries,
              merge: true,
            });
            this._descriptions = { ...this._descriptions, ...entries };
            this._gwVerifiedMsg = `Toegepast en geverifieerd: ${Object.keys(entries).length} beschrijving(en) opgeslagen in je huiscontext.`;
            this._rebuildOutput();
          } catch {
            this._gwPasteError = "Kon de beschrijvingen niet toepassen. Controleer het JSON-blok.";
          }
          this._render();
          return;
        }
        if (this._gwGoal === "floorplan") {
          const floor =
            this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0];
          if (!floor) return;
          const res = this._parseFloorplanLayoutJson(this._gwPasteText, floor);
          if (!res.ok) {
            this._gwPasteError = res.error || "Ongeldige plattegrond-JSON.";
            this._render();
            return;
          }
          this._gwFloorSnapshot = JSON.parse(JSON.stringify(this._floorplans));
          floor.width_m = res.floorWidthM;
          floor.depth_m = res.floorDepthM;
          if (res.frontEdge) floor.front_edge = res.frontEdge;
          floor.rooms = res.rooms;
          if (res.openings.length > 0) floor.openings = res.openings;
          if (res.hasDevicesField) floor.devices = res.devices;
          if (res.hasFurnitureField) floor.furniture = res.furniture;
          this._markFpDirty();
          await this._saveFloorplans({ silent: true });
          this._gwVerifiedMsg = `Toegepast en geverifieerd: ${floor.rooms.length} kamers op ${floor.name}.`;
          this._render();
          return;
        }
        this._gwVerifiedMsg = "Codeblok gecontroleerd en klaar om in Home Assistant te plakken.";
        this._render();
      });
      this.shadowRoot.getElementById("gwRestoreBtn")?.addEventListener("click", async () => {
        if (this._gwGoal === "descriptions" && this._gwDescSnapshot) {
          await this._hass.callWS({
            type: "homecontext/save_descriptions",
            descriptions: this._gwDescSnapshot,
            merge: false,
          });
          this._descriptions = { ...this._gwDescSnapshot };
          this._gwDescSnapshot = null;
          this._gwVerifiedMsg = "Vorige huiscontext is hersteld.";
          this._rebuildOutput();
          this._render();
        } else if (this._gwGoal === "floorplan" && this._gwFloorSnapshot) {
          this._floorplans = this._gwFloorSnapshot;
          this._gwFloorSnapshot = null;
          await this._saveFloorplans({ silent: true });
          this._gwVerifiedMsg = "Vorige plattegrond is hersteld.";
          this._render();
        }
      });
      this.shadowRoot.getElementById("gwCopyCodeBtn")?.addEventListener("click", async () => {
        const ext = this._extractCodeBlock(this._gwPasteText);
        if (await this._copyTextGuaranteed(ext.content)) {
          this._gwCodeCopied = true;
          this._render();
          setTimeout(() => {
            this._gwCodeCopied = false;
            this._render();
          }, 1800);
        }
      });
      this.shadowRoot.getElementById("gwResetBtn")?.addEventListener("click", () => {
        this._gwPasteText = "";
        this._gwPasteError = "";
        this._gwSelectionError = "";
        this._gwVerifiedMsg = "";
        this._gwCopyStatus = null;
        this._gwWish = "";
        this._gwDetailWish = "";
        this._gwPreparedPrompt = "";
        this._gwAiSummary = "";
        this._gwAiMissing = [];
        this._gwAiUnknown = [];
        this._gwDir = "back";
        this._runTransition(() => {
          this._gwStep = 1;
          this._render();
        });
      });
    } else if (this._activeTab === "studio") {
      this.shadowRoot.querySelectorAll("[data-preset]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const pid = btn.getAttribute("data-preset");
          const preset = PROMPT_PRESETS.find((p) => p.id === pid);
          if (preset) {
            this._selectedPreset = preset.id;
            preset.sources.forEach((s) => this._activeSources.add(s));
            if (preset.id === "dashboard_card_edit") {
              const opts = this._getDashboardViewOptions();
              const activeKey = this._taskTemplate.dashboardViewKey || opts[0]?.key || "";
              if (activeKey) {
                this._taskTemplate.dashboardViewKey = activeKey;
                this._selectedIds.add(activeKey);
                await this._fetchYamlForMeta(activeKey, this._buildItemMetaFromKey(activeKey));
              }
              this._customQuestion = this._buildTemplateQuestion(preset.id);
            } else if (preset.id === "debug_issue") {
              await Promise.all(
                Array.from(this._selectedIds)
                  .filter((k) => k.startsWith("automation."))
                  .map((k) => this._fetchTraceForEntity(k))
              );
              this._customQuestion = this._buildTemplateQuestion(preset.id);
            } else if (preset.id === "scene_builder") {
              this._customQuestion = this._buildTemplateQuestion(preset.id);
            } else {
              this._customQuestion = preset.prompt;
            }
            this._outputDirty = false;
            this._rebuildOutput();
            this._render();
          }
        });
      });

      this.shadowRoot.getElementById("tplSceneName")?.addEventListener("input", (e) => {
        this._taskTemplate.sceneName = e.target.value;
        this._customQuestion = this._buildTemplateQuestion("scene_builder");
        this._outputDirty = false;
        this._rebuildOutput();
        const qEl = this.shadowRoot.getElementById("questionInput");
        if (qEl) qEl.value = this._customQuestion;
        const outEl = this.shadowRoot.getElementById("outputArea");
        if (outEl) outEl.value = this._outputText;
      });
      this.shadowRoot.getElementById("tplSceneExtra")?.addEventListener("input", (e) => {
        this._taskTemplate.sceneExtra = e.target.value;
        this._customQuestion = this._buildTemplateQuestion("scene_builder");
        this._outputDirty = false;
        this._rebuildOutput();
        const qEl = this.shadowRoot.getElementById("questionInput");
        if (qEl) qEl.value = this._customQuestion;
        const outEl = this.shadowRoot.getElementById("outputArea");
        if (outEl) outEl.value = this._outputText;
      });
      this.shadowRoot.querySelectorAll("[data-scene-mood]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._taskTemplate.sceneMood = btn.getAttribute("data-scene-mood") || "warm";
          this._customQuestion = this._buildTemplateQuestion("scene_builder");
          this._outputDirty = false;
          this._rebuildOutput();
          this._render();
        });
      });
      this.shadowRoot.getElementById("tplDebugProblem")?.addEventListener("input", (e) => {
        this._taskTemplate.debugProblem = e.target.value;
        this._customQuestion = this._buildTemplateQuestion("debug_issue");
        this._outputDirty = false;
        this._rebuildOutput();
        const qEl = this.shadowRoot.getElementById("questionInput");
        if (qEl) qEl.value = this._customQuestion;
        const outEl = this.shadowRoot.getElementById("outputArea");
        if (outEl) outEl.value = this._outputText;
      });
      this.shadowRoot.getElementById("tplIncludeTrace")?.addEventListener("change", async (e) => {
        this._taskTemplate.includeTrace = e.target.checked;
        if (e.target.checked) {
          await Promise.all(
            Array.from(this._selectedIds)
              .filter((k) => k.startsWith("automation."))
              .map((k) => this._fetchTraceForEntity(k))
          );
        }
        this._customQuestion = this._buildTemplateQuestion("debug_issue");
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("tplDashView")?.addEventListener("change", async (e) => {
        const key = e.target.value;
        this._taskTemplate.dashboardViewKey = key;
        this._taskTemplate.dashboardSectionId = "all";
        if (key) {
          this._selectedIds.add(key);
          await this._fetchYamlForMeta(key, this._buildItemMetaFromKey(key));
        }
        this._customQuestion = this._buildTemplateQuestion("dashboard_card_edit");
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("tplDashSection")?.addEventListener("change", (e) => {
        this._taskTemplate.dashboardSectionId = e.target.value;
        this._customQuestion = this._buildTemplateQuestion("dashboard_card_edit");
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("tplDashChange")?.addEventListener("input", (e) => {
        this._taskTemplate.dashboardChange = e.target.value;
        this._customQuestion = this._buildTemplateQuestion("dashboard_card_edit");
        this._outputDirty = false;
        this._rebuildOutput();
        const qEl = this.shadowRoot.getElementById("questionInput");
        if (qEl) qEl.value = this._customQuestion;
        const outEl = this.shadowRoot.getElementById("outputArea");
        if (outEl) outEl.value = this._outputText;
      });
      this.shadowRoot.querySelectorAll("[data-wizard-step]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextStep = Number(btn.getAttribute("data-wizard-step"));
          if (nextStep >= 1 && nextStep <= 4 && nextStep !== this._wizardStep) {
            this._wizardDir = nextStep > (this._wizardStep || 1) ? "fwd" : "back";
            this._runTransition(() => {
              this._wizardStep = nextStep;
              this._render();
            });
          }
        });
      });
      this.shadowRoot.getElementById("toggleRelatedBtn")?.addEventListener("click", () => {
        this._relatedOpen = !this._relatedOpen;
        const acc = this.shadowRoot.getElementById("relatedAccordion");
        const btn = this.shadowRoot.getElementById("toggleRelatedBtn");
        const txt = this.shadowRoot.getElementById("relatedToggleText");
        if (acc && btn && txt) {
          acc.setAttribute("data-open", this._relatedOpen ? "true" : "false");
          btn.setAttribute("aria-expanded", this._relatedOpen ? "true" : "false");
          txt.innerHTML = `<span class="mobile-hide">— ${this._relatedOpen ? "Verberg" : "Bekijk suggesties"}</span> ${this._relatedOpen ? "▲" : "▼"}`;
        } else {
          this._render();
        }
      });
      this.shadowRoot.getElementById("dockClearBtn")?.addEventListener("click", () =>
        this._clearSelection()
      );
      this.shadowRoot.getElementById("dockCopyBtn")?.addEventListener("click", () =>
        this._copyText(this._outputText, "_copied")
      );
      this.shadowRoot.getElementById("dockPromptBtn")?.addEventListener("click", () => {
        this._runTransition(() => {
          this._wizardStep = 4;
          this._render();
        });
      });
      this.shadowRoot.querySelectorAll("[data-remove-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-remove-key");
          if (k) {
            this._selectedIds.delete(k);
            this._outputDirty = false;
            this._rebuildOutput();
            this._render();
          }
        });
      });
      this.shadowRoot.getElementById("addAllRelatedBtn")?.addEventListener("click", () => {
        this._addRelatedKeys(this._findRelatedItems());
      });
      this.shadowRoot.querySelectorAll(".add-related-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.getAttribute("data-rel-key");
          const source = btn.getAttribute("data-rel-src") || "entities";
          this._addRelatedKeys([{ key, source }]);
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

      this.shadowRoot.getElementById("showEntityIdsToggle")?.addEventListener("change", (e) => {
        this._showEntityIds = e.target.checked;
        this._render();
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
      const goManageStep = (next) => {
        const clamped = Math.max(1, Math.min(4, Number(next) || 1));
        if (clamped === this._manageStep) return;
        this._manageDir = clamped > (this._manageStep || 1) ? "fwd" : "back";
        this._runTransition(() => {
          this._manageStep = clamped;
          this._render();
        });
      };

      this.shadowRoot.querySelectorAll("[data-manage-step]").forEach((btn) => {
        btn.addEventListener("click", () => {
          goManageStep(btn.getAttribute("data-manage-step"));
        });
      });

      this.shadowRoot.getElementById("dismissStatusBtn")?.addEventListener("click", () => {
        this._statusMessage = "";
        this._render();
      });

      this.shadowRoot.querySelectorAll("[data-fb-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._feedbackCategory = btn.getAttribute("data-fb-cat");
          this._feedbackBatchIndex = 0;
          this._feedbackExportPrompt = "";
          this._feedbackParseResult = null;
          this._render();
        });
      });

      this.shadowRoot.getElementById("fbOnlyMissing")?.addEventListener("change", (e) => {
        this._feedbackOnlyMissing = e.target.checked;
        this._render();
      });

      this.shadowRoot.getElementById("mgNextGenerateBtn")?.addEventListener("click", () => {
        const catDom =
          this._feedbackCategory === "automations"
            ? "automation"
            : this._feedbackCategory === "scripts"
              ? "script"
              : "scene";
        const all = this._entities.filter((e) => e.domain === catDom);
        const filtered = this._feedbackOnlyMissing
          ? all.filter((e) => !this._descriptions[e.entity_id])
          : all;
        if (filtered.length === 0) {
          goManageStep(2);
        } else {
          this._generateBatchExportPrompt();
        }
      });

      this.shadowRoot.getElementById("generateBatchBtn")?.addEventListener("click", () =>
        this._generateBatchExportPrompt()
      );
      this.shadowRoot.getElementById("generateBatchEmptyBtn")?.addEventListener("click", () =>
        this._generateBatchExportPrompt()
      );
      this.shadowRoot.getElementById("feedbackPromptArea")?.addEventListener("focus", (e) => {
        e.target.select();
      });
      this.shadowRoot.getElementById("copyFeedbackPromptBtn")?.addEventListener("click", () =>
        this._copyText(this._feedbackExportPrompt, "_feedbackExportCopied")
      );
      this.shadowRoot.querySelectorAll("[data-fb-launch]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const t = btn.getAttribute("data-fb-launch");
          const ok = await this._copyTextGuaranteed(this._feedbackExportPrompt);
          if (!ok) return;
          this._feedbackExportCopied = true;
          const map = {
            gemini: "https://gemini.google.com/app",
            chatgpt: "https://chatgpt.com/",
            claude: "https://claude.ai/new",
          };
          if (map[t]) this._openExternalAiUrl(map[t]);
          this._render();
          setTimeout(() => {
            this._feedbackExportCopied = false;
            this._render();
          }, 1800);
        });
      });
      this.shadowRoot.getElementById("pasteFeedbackClipboardBtn")?.addEventListener("click", async () => {
        const res = await this._readClipboardSafe();
        if (res.ok) {
          this._feedbackJsonInput = res.text;
          this._feedbackParseResult = null;
          this._render();
        } else {
          this._feedbackParseResult = { ok: false, error: res.error, entries: {}, unknownIds: [] };
          this._render();
        }
      });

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

      this.shadowRoot.getElementById("savedDescSearchInput")?.addEventListener("input", (e) => {
        this._savedDescSearch = e.target.value;
        this._render();
        const el = this.shadowRoot.getElementById("savedDescSearchInput");
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      });

      this.shadowRoot.querySelectorAll(".edit-desc-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          this._editingDescriptionId = id;
          this._editingDescriptionText = this._descriptions[id] || "";
          this._render();
        });
      });

      this.shadowRoot.getElementById("cancelEditDescBtn")?.addEventListener("click", () => {
        this._editingDescriptionId = null;
        this._editingDescriptionText = "";
        this._render();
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

  _exitFpFullscreen() {
    this._fpFsDrawerOpen = false;
    this._fpFsLeftOpen = false;
    this._fpFullscreen = false;
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        const p = document.exitFullscreen();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    } catch {
      // Ignore sandboxed fullscreen restrictions
    }
    this._render();
    requestAnimationFrame(() => this._syncFpFitStage());
  }

  _bindFloorplanEvents() {
    this.shadowRoot.getElementById("dismissFpStatusBtn")?.addEventListener("click", () => {
      this._statusMessage = "";
      this._render();
    });

    this.shadowRoot.getElementById("toggleFpFullscreenBtn")?.addEventListener("click", () => {
      const isDesktop = typeof window !== "undefined" ? window.innerWidth >= 1024 : true;
      this._fpFsLeftOpen = isDesktop;
      this._fpFsDrawerOpen = isDesktop;
      this._fpFullscreen = true;
      this._render();
      requestAnimationFrame(() => this._syncFpFitStage());
    });

    this.shadowRoot.getElementById("fpFsCloseBtn")?.addEventListener("click", () => {
      this._exitFpFullscreen();
    });

    this.shadowRoot.getElementById("fpFsLeftBtn")?.addEventListener("click", () => {
      this._fpFsLeftOpen = !this._fpFsLeftOpen;
      this._render();
      requestAnimationFrame(() => this._syncFpFitStage());
    });

    this.shadowRoot.querySelectorAll("[data-fp-fs-left-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpFsLeftTab = btn.getAttribute("data-fp-fs-left-tab") || "structure";
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll("[data-fp-fs-select-room]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._selectedRoomId = btn.getAttribute("data-fp-fs-select-room") || null;
        this._selectedDeviceId = null;
        this._fpSidebarTab = "inspect";
        if (typeof window !== "undefined" && window.innerWidth >= 1024) {
          this._fpFsDrawerOpen = true;
        }
        this._render();
      });
    });

    this.shadowRoot.getElementById("fpFsAddRoomBtn")?.addEventListener("click", () => {
      this._fpRoomPresetModalOpen = true;
      this._render();
    });

    this.shadowRoot.querySelectorAll("[data-fp-fs-opening]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpPanMode = false;
        this._fpOpeningKind = btn.getAttribute("data-fp-fs-opening") || "door";
        this._editorMode = "openings";
        this._render();
      });
    });

    this.shadowRoot.getElementById("fpFsAddFloorBtn")?.addEventListener("click", () => {
      this._fpAddFloorOpen = !this._fpAddFloorOpen;
      this._render();
    });

    this.shadowRoot.getElementById("fpFsFloorSelect")?.addEventListener("change", (e) => {
      this._activeFloorId = e.target.value;
      const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
      this._selectedRoomId = floor?.rooms?.[0]?.id || null;
      this._selectedDeviceId = null;
      this._armedEntityId = null;
      this._render();
      requestAnimationFrame(() => this._syncFpFitStage());
    });

    this.shadowRoot.querySelectorAll("[data-fs-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpPanMode = false;
        this._editorMode = btn.getAttribute("data-fs-mode") || "rooms";
        this._render();
      });
    });

    this.shadowRoot.getElementById("fpFsPanBtn")?.addEventListener("click", () => {
      this._fpPanMode = !this._fpPanMode;
      this._render();
    });

    this.shadowRoot.getElementById("fpFsUndoBtn")?.addEventListener("click", () => this._undoFp());
    this.shadowRoot.getElementById("fpFsRedoBtn")?.addEventListener("click", () => this._redoFp());
    this.shadowRoot.getElementById("fpFsPromptBtn")?.addEventListener("click", async () => {
      const fl = this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0] || null;
      if (!fl) return;
      const prompt = this._buildFloorplanLayoutPrompt(this._fpAiDescription, fl);
      try {
        if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
        await navigator.clipboard.writeText(prompt);
        this._fpQuickPromptCopied = true;
        this._render();
        window.setTimeout(() => {
          this._fpQuickPromptCopied = false;
          const b = this.shadowRoot?.getElementById("fpFsPromptBtn");
          if (b) {
            b.classList.remove("soft-active");
            b.textContent = "Prompt";
          }
        }, 2000);
      } catch {
        this._fpShowPromptPreview = true;
        this._fpAiApplyMode = (fl.rooms || []).length > 0 ? "replace" : "append";
        this._fpAiModalOpen = true;
        this._render();
      }
    });
    this.shadowRoot.getElementById("fpFsAiBtn")?.addEventListener("click", () => {
      const fl = this._floorplans.find((f) => f.id === this._activeFloorId) || this._floorplans[0] || null;
      this._fpAiCopied = false;
      this._fpShowPromptPreview = false;
      this._fpAiApplyMode = (fl?.rooms || []).length > 0 ? "replace" : "append";
      this._fpAiModalOpen = true;
      this._render();
    });

    this.shadowRoot.getElementById("fpFsDrawerBtn")?.addEventListener("click", () => {
      this._fpFsDrawerOpen = !this._fpFsDrawerOpen;
      this._render();
      requestAnimationFrame(() => this._syncFpFitStage());
    });

    this.shadowRoot.getElementById("fpFsDrawerCloseBtn")?.addEventListener("click", () => {
      this._fpFsDrawerOpen = false;
      this._render();
      requestAnimationFrame(() => this._syncFpFitStage());
    });

    this.shadowRoot.getElementById("fpFsZoomOutBtn")?.addEventListener("click", () => {
      this._fpZoomPct = Math.max(50, this._fpZoomPct - 25);
      this._render();
    });

    this.shadowRoot.getElementById("fpFsZoomInBtn")?.addEventListener("click", () => {
      this._fpZoomPct = Math.min(300, this._fpZoomPct + 25);
      this._render();
    });

    this.shadowRoot.querySelectorAll("[data-fp-fs-zoom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.getAttribute("data-fp-fs-zoom")) || 100;
        this._fpZoomPct = pct;
        this._render();
        requestAnimationFrame(() => this._syncFpFitStage());
      });
    });

    this.shadowRoot.getElementById("fpFsFitBtn")?.addEventListener("click", () => {
      this._fpZoomPct = 100;
      this._render();
      requestAnimationFrame(() => {
        this._syncFpFitStage();
        const vp = this.shadowRoot?.querySelector(".fp-scroll-viewport");
        if (vp) vp.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      });
    });

    this.shadowRoot.getElementById("fpFsAmbientChk")?.addEventListener("change", (e) => {
      this._fpAmbientLighting = Boolean(e.target.checked);
      this._render();
    });

    this.shadowRoot.getElementById("fpFsFurnLayerChk")?.addEventListener("change", (e) => {
      this._fpShowFurnitureLayer = Boolean(e.target.checked);
      this._render();
    });

    this.shadowRoot.getElementById("fpFsSnapChk")?.addEventListener("change", (e) => {
      const fl = this._floorplans.find((f) => f.id === this._activeFloorId);
      if (!fl) return;
      fl.snap_enabled = Boolean(e.target.checked);
      this._markFpDirty();
      this._render();
    });

    this.shadowRoot.getElementById("fpFsOverlayBtn")?.addEventListener("click", () => {
      this._fpShowFurniturePanel = false;
      this._fpShowOverlayPanel = !this._fpShowOverlayPanel;
      this._render();
    });

    this.shadowRoot.getElementById("fpFsBrowserBtn")?.addEventListener("click", () => {
      try {
        if (!document.fullscreenElement && typeof document.documentElement.requestFullscreen === "function") {
          const p = document.documentElement.requestFullscreen();
          if (p && typeof p.then === "function") p.then(() => this._render()).catch(() => {});
        } else if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
          const p = document.exitFullscreen();
          if (p && typeof p.then === "function") p.then(() => this._render()).catch(() => {});
        }
      } catch {
        // Ignore sandboxed fullscreen restrictions
      }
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
        this._selectedDeviceId = null;
        this._armedEntityId = null;
        this._render();
      });
    });

    this.shadowRoot.getElementById("fpFloorSelect")?.addEventListener("change", (e) => {
      this._activeFloorId = e.target.value;
      const floor = this._floorplans.find((f) => f.id === this._activeFloorId);
      this._selectedRoomId = floor?.rooms?.[0]?.id || null;
      this._selectedDeviceId = null;
      this._armedEntityId = null;
      this._fpViewMenuOpen = false;
      this._render();
    });

    this.shadowRoot.getElementById("fpAddFloorToggleBtn")?.addEventListener("click", () => {
      this._fpViewMenuOpen = false;
      this._fpAddFloorOpen = !this._fpAddFloorOpen;
      this._render();
      if (this._fpAddFloorOpen) {
        this.shadowRoot.getElementById("newFloorNameInput")?.focus();
      }
    });

    this.shadowRoot.getElementById("fpAddFloorCancelBtn")?.addEventListener("click", () => {
      this._fpAddFloorOpen = false;
      this._render();
    });

    this.shadowRoot.getElementById("fpViewMenuBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this._fpAddFloorOpen = false;
      this._fpViewMenuOpen = !this._fpViewMenuOpen;
      this._render();
    });

    this.shadowRoot.querySelectorAll("[data-fp-side-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpSidebarTab = btn.getAttribute("data-fp-side-tab") === "devices" ? "devices" : "inspect";
        this._render();
      });
    });

    this.shadowRoot.getElementById("fpRoomMoreToggle")?.addEventListener("click", () => {
      this._fpRoomMoreOpen = !this._fpRoomMoreOpen;
      this._render();
    });

    this.shadowRoot.getElementById("fpShowAllDomainsBtn")?.addEventListener("click", () => {
      this._fpShowAllDomains = !this._fpShowAllDomains;
      this._render();
    });

    this.shadowRoot.getElementById("fpEmptyFloorInput")?.addEventListener("input", (e) => {
      this._newFloorName = e.target.value;
    });
    this.shadowRoot.getElementById("fpEmptyCreateFloorBtn")?.addEventListener("click", () => {
      this._addFloor(this._newFloorName || "Begane grond");
    });

    this.shadowRoot.getElementById("fpEmptyDrawBtn")?.addEventListener("click", () => {
      this._editorMode = "draw";
      this._render();
    });
    this.shadowRoot.getElementById("fpEmptyAiBtn")?.addEventListener("click", () => {
      this._fpAiCopied = false;
      this._fpAiModalOpen = true;
      this._render();
    });

    this.shadowRoot.getElementById("newFloorNameInput")?.addEventListener("input", (e) => {
      this._newFloorName = e.target.value;
    });

    this.shadowRoot.getElementById("addFloorBtn")?.addEventListener("click", () => {
      this._addFloor(this._newFloorName);
      this._fpAddFloorOpen = false;
    });

    const activeFloor = this._floorplans.find((f) => f.id === this._activeFloorId);
    if (!activeFloor) return;
    const dims = this._getFloorDims(activeFloor);

    this.shadowRoot.querySelectorAll("[data-fp-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextStep = Number(btn.getAttribute("data-fp-step"));
        if (!(nextStep >= 1 && nextStep <= 4)) return;
        this._runTransition(() => {
          this._fpPanMode = false;
          this._fpViewMenuOpen = false;
          if (nextStep === 1) {
            this._editorMode = "rooms";
          } else if (nextStep === 2) {
            this._editorMode = "openings";
          } else if (nextStep === 3) {
            this._editorMode = "devices";
          } else {
            this._editorMode = "select";
          }
          this._render();
        });
      });
    });

    this.shadowRoot.getElementById("fpFooterToStudioBtn")?.addEventListener("click", () => {
      this._activeSources.add("entities");
      this._outputDirty = false;
      this._rebuildOutput();
      this._runTransition(() => {
        this._activeTab = "studio";
        this._wizardStep = 3;
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll("[data-editor-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpPanMode = false;
        this._editorMode = btn.getAttribute("data-editor-mode") || "rooms";
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll("[data-opening-kind]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpOpeningKind = btn.getAttribute("data-opening-kind") === "window" ? "window" : "door";
        this._render();
      });
    });

    this.shadowRoot.getElementById("fpUndoBtn")?.addEventListener("click", () => {
      this._undoFp();
    });
    this.shadowRoot.getElementById("fpRedoBtn")?.addEventListener("click", () => {
      this._redoFp();
    });

    this.shadowRoot.querySelectorAll("[data-fp-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpDomainFilter = btn.getAttribute("data-fp-filter") || "all";
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll("[data-fp-label]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._fpLabelMode = btn.getAttribute("data-fp-label") || "pins";
        this._render();
      });
    });

    this.shadowRoot.getElementById("fpPanModeBtn")?.addEventListener("click", () => {
      this._fpPanMode = !this._fpPanMode;
      this._render();
    });
    this.shadowRoot.getElementById("fpOverlayToggleBtn")?.addEventListener("click", () => {
      this._fpShowOverlayPanel = !this._fpShowOverlayPanel;
      this._render();
    });
    this.shadowRoot.getElementById("fpAmbientToggleBtn")?.addEventListener("click", () => {
      this._fpAmbientLighting = !this._fpAmbientLighting;
      this._render();
    });
    this.shadowRoot.getElementById("fpFurnitureToggleBtn")?.addEventListener("click", () => {
      this._fpShowFurniturePanel = !this._fpShowFurniturePanel;
      this._render();
    });
    this.shadowRoot.getElementById("fpFurnLayerToggleBtn")?.addEventListener("click", () => {
      this._fpShowFurnitureLayer = !this._fpShowFurnitureLayer;
      this._render();
    });
    this.shadowRoot.querySelectorAll("[data-add-furn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-add-furn");
        const preset = this._getFurniturePresets().find((p) => p.kind === kind);
        if (!preset) return;
        this._pushFpHistory();
        const targetRoom =
          (activeFloor.rooms || []).find((r) => r.id === this._selectedRoomId) ||
          (activeFloor.rooms || [])[0] ||
          null;
        const cx = targetRoom ? targetRoom.x + targetRoom.width / 2 : 50;
        const cy = targetRoom ? targetRoom.y + targetRoom.height / 2 : 50;
        const item = {
          id: `furn_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          kind: preset.kind,
          x: this._clampCoord(cx - preset.defaultW / 2, 0, Math.max(0, 100 - preset.defaultW)),
          y: this._clampCoord(cy - preset.defaultH / 2, 0, Math.max(0, 100 - preset.defaultH)),
          width: preset.defaultW,
          height: preset.defaultH,
          rotation: 0,
          room_id: targetRoom ? targetRoom.id : null,
        };
        activeFloor.furniture = [...(activeFloor.furniture || []), item];
        this._fpShowFurnitureLayer = true;
        this._fpSelectedFurnitureId = item.id;
        this._selectedDeviceId = null;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
    });
    const selFurnItem = (activeFloor.furniture || []).find((f) => f.id === this._fpSelectedFurnitureId);
    if (selFurnItem) {
      this.shadowRoot.getElementById("fpFurnLabelInput")?.addEventListener("change", (e) => {
        selFurnItem.label = String(e.target.value || "").trim().slice(0, 40) || undefined;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("fpFurnRotateBtn")?.addEventListener("click", () => {
        this._pushFpHistory();
        const prevW = selFurnItem.width;
        selFurnItem.width = selFurnItem.height;
        selFurnItem.height = prevW;
        selFurnItem.rotation = ((selFurnItem.rotation || 0) + 90) % 360;
        selFurnItem.x = this._clampCoord(selFurnItem.x, 0, Math.max(0, 100 - selFurnItem.width));
        selFurnItem.y = this._clampCoord(selFurnItem.y, 0, Math.max(0, 100 - selFurnItem.height));
        this._markFpDirty();
        this._render();
      });
      this.shadowRoot.getElementById("fpFurnShrinkBtn")?.addEventListener("click", () => {
        selFurnItem.width = this._clampCoord(selFurnItem.width - 2, 2, 80);
        selFurnItem.height = this._clampCoord(selFurnItem.height - 2, 2, 80);
        this._markFpDirty();
        this._render();
      });
      this.shadowRoot.getElementById("fpFurnGrowBtn")?.addEventListener("click", () => {
        selFurnItem.width = this._clampCoord(selFurnItem.width + 2, 2, 80);
        selFurnItem.height = this._clampCoord(selFurnItem.height + 2, 2, 80);
        selFurnItem.x = this._clampCoord(selFurnItem.x, 0, Math.max(0, 100 - selFurnItem.width));
        selFurnItem.y = this._clampCoord(selFurnItem.y, 0, Math.max(0, 100 - selFurnItem.height));
        this._markFpDirty();
        this._render();
      });
      this.shadowRoot.getElementById("fpFurnDeleteBtn")?.addEventListener("click", () => {
        this._pushFpHistory();
        activeFloor.furniture = (activeFloor.furniture || []).filter((f) => f.id !== selFurnItem.id);
        this._fpSelectedFurnitureId = null;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
    }
    this.shadowRoot.querySelectorAll("[data-floor-tex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rm = (activeFloor.rooms || []).find((r) => r.id === this._selectedRoomId);
        if (!rm) return;
        this._pushFpHistory();
        const tex = btn.getAttribute("data-floor-tex");
        if (!tex || tex === "none") delete rm.floor_texture;
        else rm.floor_texture = tex;
        this._markFpDirty();
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll(".fp-furn-item").forEach((furnEl) => {
      furnEl.addEventListener("pointerdown", (e) => {
        if (this._fpPanMode || this._editorMode === "locked" || this._editorMode === "select" || this._editorMode === "draw" || this._editorMode === "openings") return;
        e.stopPropagation();
        const fid = furnEl.getAttribute("data-furn-id");
        const item = (activeFloor.furniture || []).find((f) => f.id === fid);
        const cv = this.shadowRoot.getElementById("floorplanCanvas");
        if (!item || !cv) return;
        this._fpSelectedFurnitureId = fid;
        this._selectedDeviceId = null;
        const rect = cv.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const initX = item.x;
        const initY = item.y;
        const beforeSnap = this._cloneFloorplans();
        let moved = false;
        this._isFpDragging = true;
        const onMove = (ev) => {
          const dxPct = ((ev.clientX - startX) / rect.width) * 100;
          const dyPct = ((ev.clientY - startY) / rect.height) * 100;
          if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 2) moved = true;
          item.x = this._clampCoord(initX + dxPct, 0, Math.max(0, 100 - item.width));
          item.y = this._clampCoord(initY + dyPct, 0, Math.max(0, 100 - item.height));
          furnEl.style.left = `${item.x}%`;
          furnEl.style.top = `${item.y}%`;
          this._fpRevision += 1;
          this._floorplansDirty = true;
          this._fpSaveState = "dirty";
        };
        const onUp = () => {
          this._isFpDragging = false;
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (moved) {
            this._pushFpHistory(beforeSnap);
            const rm = this._findRoomAtPoint(activeFloor.rooms || [], item.x + item.width / 2, item.y + item.height / 2);
            item.room_id = rm ? rm.id : null;
            this._markFpDirty(900);
            this._outputDirty = false;
            this._rebuildOutput();
          }
          this._render();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    });
    this.shadowRoot.getElementById("fpOverlayUploadBtn")?.addEventListener("click", () => {
      this.shadowRoot.getElementById("fpOverlayFileInput")?.click();
    });
    this.shadowRoot.getElementById("fpOverlayFileInput")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await this._compressOverlayFile(file);
        activeFloor.bg_image = dataUrl;
        if (typeof activeFloor.bg_opacity !== "number") activeFloor.bg_opacity = 35;
        if (!activeFloor.bg_fit) activeFloor.bg_fit = "contain";
        this._markFpDirty();
        this._render();
      } catch (_err) {
        this._statusMessage = "Kon overtrekfoto niet verwerken.";
        this._render();
      }
    });
    this.shadowRoot.getElementById("fpOverlayUrlInput")?.addEventListener("change", (e) => {
      const val = String(e.target.value || "").trim();
      if (!val || /^https?:\/\/|^\/|^data:image\//i.test(val)) {
        activeFloor.bg_image = val || undefined;
        if (typeof activeFloor.bg_opacity !== "number") activeFloor.bg_opacity = 35;
        this._markFpDirty();
        this._render();
      }
    });
    this.shadowRoot.getElementById("fpOverlayOpacity")?.addEventListener("input", (e) => {
      const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      activeFloor.bg_opacity = val;
      this._markFpDirty(1200);
      const img = this.shadowRoot.querySelector(".fp-bg-overlay");
      if (img) img.style.opacity = String(val / 100);
      const lbl = e.target.previousElementSibling;
      if (lbl) lbl.textContent = `${val}%`;
    });
    this.shadowRoot.querySelectorAll("[data-bg-fit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFloor.bg_fit = btn.getAttribute("data-bg-fit") === "cover" ? "cover" : "contain";
        this._markFpDirty();
        this._render();
      });
    });
    this.shadowRoot.getElementById("fpOverlayClearBtn")?.addEventListener("click", () => {
      delete activeFloor.bg_image;
      this._markFpDirty();
      this._render();
    });

    this.shadowRoot.getElementById("fpZoomOutBtn")?.addEventListener("click", () => {
      this._fpZoomPct = Math.max(50, this._fpZoomPct - 25);
      this._render();
    });
    this.shadowRoot.getElementById("fpZoomResetBtn")?.addEventListener("click", () => {
      this._fpZoomPct = 100;
      this._render();
      const vp = this.shadowRoot?.querySelector(".fp-scroll-viewport");
      if (vp) vp.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    });
    this.shadowRoot.getElementById("fpZoomInBtn")?.addEventListener("click", () => {
      this._fpZoomPct = Math.min(300, this._fpZoomPct + 25);
      this._render();
    });

    const viewport = this.shadowRoot.querySelector(".fp-scroll-viewport");
    if (viewport) {
      viewport.addEventListener(
        "wheel",
        (e) => {
          if (!e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
          const delta = e.deltaY < 0 ? 15 : -15;
          const nextZoom = Math.max(50, Math.min(300, this._fpZoomPct + delta));
          if (nextZoom !== this._fpZoomPct) {
            this._fpZoomPct = nextZoom;
            this._render();
          }
        },
        { passive: false }
      );
      let pinchStartDist = 0;
      let pinchStartZoom = this._fpZoomPct;
      viewport.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchStartDist = Math.hypot(dx, dy);
            pinchStartZoom = this._fpZoomPct;
          }
        },
        { passive: true }
      );
      viewport.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches.length === 2 && pinchStartDist > 10) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            const ratio = dist / pinchStartDist;
            const nextZoom = Math.max(50, Math.min(300, Math.round(pinchStartZoom * ratio)));
            if (Math.abs(nextZoom - this._fpZoomPct) >= 3) {
              this._fpZoomPct = nextZoom;
              const stage = viewport.querySelector(".fp-zoom-stage");
              if (stage && this._fpFitStagePx > 0) {
                stage.style.width = `${Math.round((this._fpFitStagePx * nextZoom) / 100)}px`;
              } else if (stage) {
                stage.style.width = `${nextZoom}%`;
              }
              const resetBtn = this.shadowRoot.getElementById("fpZoomResetBtn");
              if (resetBtn) resetBtn.textContent = `${nextZoom}%`;
              const fsZoomVal = this.shadowRoot.querySelector(".fp-fs-zoom-val");
              if (fsZoomVal) fsZoomVal.textContent = `${nextZoom}%`;
            }
          }
        },
        { passive: false }
      );
      viewport.addEventListener("touchend", () => {
        if (pinchStartDist > 0) {
          pinchStartDist = 0;
        }
      });
      viewport.addEventListener("pointerdown", (e) => {
        if (!this._fpPanMode && e.button !== 1) return;
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        const startSL = viewport.scrollLeft;
        const startST = viewport.scrollTop;
        viewport.style.cursor = "grabbing";
        const onMove = (ev) => {
          viewport.scrollLeft = startSL - (ev.clientX - startX);
          viewport.scrollTop = startST - (ev.clientY - startY);
        };
        const onUp = () => {
          viewport.style.cursor = "";
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    }

    this.shadowRoot.querySelectorAll("[data-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFloor.unit = btn.getAttribute("data-unit") === "cm" ? "cm" : "m";
        this._markFpDirty();
        this._render();
      });
    });

    this.shadowRoot.getElementById("floorWidthInput")?.addEventListener("change", (e) => {
      const raw = Number(e.target.value);
      activeFloor.width_m = this._clampFloorDim(dims.unit === "cm" ? raw / 100 : raw);
      this._markFpDirty();
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("floorDepthInput")?.addEventListener("change", (e) => {
      const raw = Number(e.target.value);
      activeFloor.depth_m = this._clampFloorDim(dims.unit === "cm" ? raw / 100 : raw);
      this._markFpDirty();
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("toggleSnapBtn")?.addEventListener("click", () => {
      activeFloor.snap_enabled = activeFloor.snap_enabled === false;
      this._markFpDirty();
      this._render();
    });

    this.shadowRoot.getElementById("snapStepSelect")?.addEventListener("change", (e) => {
      activeFloor.snap_step_cm = Number(e.target.value) || 25;
      this._markFpDirty();
      this._render();
    });

    this.shadowRoot.getElementById("toggleAllLockBtn")?.addEventListener("click", () => {
      const allLocked = (activeFloor.rooms || []).every((r) => Boolean(r.locked));
      activeFloor.rooms.forEach((r) => {
        r.locked = !allLocked;
      });
      this._markFpDirty();
      this._render();
    });

    this.shadowRoot.getElementById("frontEdgeSelect")?.addEventListener("change", (e) => {
      activeFloor.front_edge = e.target.value;
      this._markFpDirty();
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("addRoomBtn")?.addEventListener("click", () => {
      this._fpRoomPresetModalOpen = true;
      this._render();
    });

    if (this._fpRoomPresetModalOpen) {
      this.shadowRoot.getElementById("fpPresetBackdrop")?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) {
          this._fpRoomPresetModalOpen = false;
          this._render();
        }
      });
      this.shadowRoot.getElementById("fpPresetCloseBtn")?.addEventListener("click", () => {
        this._fpRoomPresetModalOpen = false;
        this._render();
      });
      this.shadowRoot.querySelectorAll("[data-room-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const preset = btn.getAttribute("data-room-preset") || "rect";
          this._pushFpHistory();
          this._addRoomToActiveFloor(preset);
        });
      });
      this.shadowRoot.getElementById("fpPresetDrawBtn")?.addEventListener("click", () => {
        this._fpRoomPresetModalOpen = false;
        this._editorMode = "draw";
        this._render();
      });
      this.shadowRoot.getElementById("fpPresetAiBtn")?.addEventListener("click", () => {
        this._fpRoomPresetModalOpen = false;
        this._fpAiCopied = false;
        this._fpAiModalOpen = true;
        this._render();
      });
    }

    this.shadowRoot.getElementById("fpQuickExportPromptBtn")?.addEventListener("click", async () => {
      const prompt = this._buildFloorplanLayoutPrompt(this._fpAiDescription, activeFloor);
      try {
        if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
        await navigator.clipboard.writeText(prompt);
        this._fpQuickPromptCopied = true;
        const btn = this.shadowRoot.getElementById("fpQuickExportPromptBtn");
        if (btn) {
          btn.classList.add("active");
          btn.textContent = "Gekopieerd";
        }
        window.setTimeout(() => {
          this._fpQuickPromptCopied = false;
          const b = this.shadowRoot?.getElementById("fpQuickExportPromptBtn");
          if (b) {
            b.classList.remove("active");
            b.textContent = "Prompt";
          }
        }, 2000);
      } catch {
        this._fpShowPromptPreview = true;
        this._fpAiApplyMode = (activeFloor.rooms || []).length > 0 ? "replace" : "append";
        this._fpAiModalOpen = true;
        this._render();
      }
    });

    this.shadowRoot.getElementById("fpAiLayoutBtn")?.addEventListener("click", () => {
      this._fpAiCopied = false;
      this._fpShowPromptPreview = false;
      this._fpAiApplyMode = (activeFloor.rooms || []).length > 0 ? "replace" : "append";
      this._fpAiModalOpen = true;
      this._render();
    });

    if (this._fpAiModalOpen) {
      this.shadowRoot.getElementById("fpAiBackdrop")?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) {
          this._fpAiModalOpen = false;
          this._render();
        }
      });
      this.shadowRoot.getElementById("fpAiCloseBtn")?.addEventListener("click", () => {
        this._fpAiModalOpen = false;
        this._render();
      });
      this.shadowRoot.getElementById("fpAiCancelBtn")?.addEventListener("click", () => {
        this._fpAiModalOpen = false;
        this._render();
      });
      this.shadowRoot.getElementById("fpAiTogglePromptBtn")?.addEventListener("click", () => {
        this._fpShowPromptPreview = !this._fpShowPromptPreview;
        this._render();
      });
      this.shadowRoot.getElementById("fpAiFullPromptText")?.addEventListener("focus", (e) => {
        e.target.select();
      });
      this.shadowRoot.getElementById("fpAiExampleBtn")?.addEventListener("click", () => {
        this._fpAiDescription = `Verdieping ${dims.width_m}×${dims.depth_m}m. Links een grote woonkamer (${Math.max(4, Math.round(dims.width_m * 0.58))}×${dims.depth_m}m) met houten vloer, rechtsachter een keuken (${Math.max(3, Math.round(dims.width_m * 0.42))}×${Math.max(3, Math.round(dims.depth_m * 0.55))}m) met tegels en rechtsvoor de hal.`;
        const descEl = this.shadowRoot.getElementById("fpAiDescInput");
        if (descEl) descEl.value = this._fpAiDescription;
      });
      this.shadowRoot.getElementById("fpAiDescInput")?.addEventListener("input", (e) => {
        this._fpAiDescription = e.target.value;
        if (this._fpShowPromptPreview) {
          const previewEl = this.shadowRoot.getElementById("fpAiFullPromptText");
          if (previewEl) {
            previewEl.value = this._buildFloorplanLayoutPrompt(this._fpAiDescription, activeFloor);
          }
        }
      });
      this.shadowRoot.getElementById("fpAiCopyPromptBtn")?.addEventListener("click", async () => {
        const prompt = this._buildFloorplanLayoutPrompt(this._fpAiDescription, activeFloor);
        try {
          if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
          await navigator.clipboard.writeText(prompt);
          this._fpAiCopied = true;
          const btn = this.shadowRoot.getElementById("fpAiCopyPromptBtn");
          if (btn) {
            btn.classList.add("btn-copied");
            btn.textContent = "Prompt gekopieerd!";
          }
          window.setTimeout(() => {
            this._fpAiCopied = false;
            const b = this.shadowRoot?.getElementById("fpAiCopyPromptBtn");
            if (b) {
              b.classList.remove("btn-copied");
              b.textContent = "Kopieer volledige prompt";
            }
          }, 2200);
        } catch {
          this._fpShowPromptPreview = true;
          this._render();
        }
      });
      this.shadowRoot.getElementById("fpAiJsonInput")?.addEventListener("input", (e) => {
        this._fpAiJsonInput = e.target.value;
        const parsed = this._fpAiJsonInput.trim()
          ? this._parseFloorplanLayoutJson(this._fpAiJsonInput, activeFloor)
          : null;
        const slot = this.shadowRoot.getElementById("fpAiPreviewSlot");
        if (slot) slot.innerHTML = this._renderAiPreviewHtml(parsed);
        const applyBtn = this.shadowRoot.getElementById("fpAiApplyBtn");
        if (applyBtn) applyBtn.disabled = !parsed?.ok;
      });
      this.shadowRoot.querySelectorAll("[data-ai-apply-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._fpAiApplyMode = btn.getAttribute("data-ai-apply-mode") === "replace" ? "replace" : "append";
          this.shadowRoot.querySelectorAll("[data-ai-apply-mode]").forEach((b) => {
            b.classList.toggle("active", b === btn);
          });
          const applyBtn = this.shadowRoot.getElementById("fpAiApplyBtn");
          if (applyBtn) {
            const hasRooms = (activeFloor.rooms || []).length > 0;
            applyBtn.textContent =
              hasRooms && this._fpAiApplyMode === "replace" ? "Importeer aanpassingen" : "Maak kamers";
          }
        });
      });
      this.shadowRoot.getElementById("fpAiApplyBtn")?.addEventListener("click", () => {
        this._applyAiFloorplanLayout();
      });
    }

    this.shadowRoot.getElementById("deleteFloorBtn")?.addEventListener("click", () => {
      this._floorplans = this._floorplans.filter((f) => f.id !== activeFloor.id);
      this._activeFloorId = this._floorplans[0]?.id || null;
      this._selectedRoomId = this._floorplans[0]?.rooms?.[0]?.id || null;
      this._selectedDeviceId = null;
      this._markFpDirty();
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("cancelArmedBtn")?.addEventListener("click", () => {
      this._armedEntityId = null;
      this._render();
    });

    this.shadowRoot.getElementById("clearFloorSelBtn")?.addEventListener("click", () => {
      for (const dev of activeFloor.devices || []) {
        this._selectedIds.delete(dev.entity_id);
      }
      this._outputDirty = false;
      this._rebuildOutput();
      this._render();
    });

    this.shadowRoot.getElementById("sendFloorSelBtn")?.addEventListener("click", () => {
      this._captureTabRect();
      this._runTransition(() => {
        this._activeSources.add("entities");
        this._activeTab = "studio";
        this._wizardStep = 3;
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
    });

    const canvas = this.shadowRoot.getElementById("floorplanCanvas");
    const guidesLayer = this.shadowRoot.getElementById("fpGuidesLayer");
    const selectBoxEl = this.shadowRoot.getElementById("fpSelectBox");
    if (canvas) {
      if (canvas.clientWidth > 120) {
        this._fpCanvasPx = {
          w: Math.round(canvas.clientWidth / (this._fpZoomPct / 100)),
          h: Math.round(canvas.clientHeight / (this._fpZoomPct / 100)),
        };
      }
      canvas.addEventListener("dragover", (e) => {
        e.preventDefault();
      });
      canvas.addEventListener("drop", (e) => {
        e.preventDefault();
        if (this._editorMode === "locked" || this._editorMode === "select") return;
        const entityId = e.dataTransfer?.getData("text/plain");
        if (!entityId) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        this._selectedDeviceId = entityId;
        this._placeDeviceOnActiveFloor(entityId, x, y);
      });
      canvas.addEventListener("pointerdown", (e) => {
        if (this._fpPanMode || this._armedEntityId) return;
        if (this._editorMode === "draw") {
          const rect = canvas.getBoundingClientRect();
          const drawEl = this.shadowRoot.getElementById("fpDrawBox");
          const startX = this._clampCoord(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
          const startY = this._clampCoord(((e.clientY - rect.top) / rect.height) * 100, 0, 100);
          let latest = { x: startX, y: startY, width: 0, height: 0 };
          const onMove = (ev) => {
            const curX = this._clampCoord(((ev.clientX - rect.left) / rect.width) * 100, 0, 100);
            const curY = this._clampCoord(((ev.clientY - rect.top) / rect.height) * 100, 0, 100);
            const rawX = Math.min(startX, curX);
            const rawY = Math.min(startY, curY);
            const rawW = Math.abs(curX - startX);
            const rawH = Math.abs(curY - startY);
            const snapped = this._snapRoomBounds(
              { x: rawX, y: rawY, width: Math.max(2, rawW), height: Math.max(2, rawH) },
              activeFloor.rooms || [],
              dims,
              "move"
            );
            latest = {
              x: snapped.bounds.x,
              y: snapped.bounds.y,
              width: rawW >= 4 ? Math.max(6, snapped.bounds.width) : rawW,
              height: rawH >= 4 ? Math.max(6, snapped.bounds.height) : rawH,
            };
            if (drawEl) {
              drawEl.style.display = "flex";
              drawEl.style.left = `${latest.x}%`;
              drawEl.style.top = `${latest.y}%`;
              drawEl.style.width = `${latest.width}%`;
              drawEl.style.height = `${latest.height}%`;
              drawEl.innerHTML = `<span class="fp-dist-pill" style="background:var(--hc-accent);">${this._escapeHtml(this._formatPhysSpan(latest.width, dims.width_m, dims.unit))} × ${this._escapeHtml(this._formatPhysSpan(latest.height, dims.depth_m, dims.unit))}</span>`;
            }
            if (guidesLayer && rawW >= 4 && rawH >= 4) {
              guidesLayer.innerHTML = this._renderGuidesHtml(
                snapped.guides,
                this._computeRoomDistanceGuides(latest, activeFloor.rooms || [], dims)
              );
            }
          };
          const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            if (drawEl) drawEl.style.display = "none";
            if (guidesLayer) guidesLayer.innerHTML = "";
            if (latest.width >= 6 && latest.height >= 6) {
              this._pushFpHistory();
              const idx = (activeFloor.rooms || []).length;
              const area = this._areas[idx % Math.max(1, this._areas.length)] || null;
              const roomId = `room_${Date.now()}`;
              activeFloor.rooms = [
                ...(activeFloor.rooms || []),
                {
                  id: roomId,
                  area_id: area ? area.id : null,
                  area_name: area ? area.name : `Kamer ${idx + 1}`,
                  zone_name: "",
                  x: this._clampCoord(latest.x, 0, 94),
                  y: this._clampCoord(latest.y, 0, 94),
                  width: this._clampCoord(latest.width, 6, 100 - latest.x),
                  height: this._clampCoord(latest.height, 6, 100 - latest.y),
                  color: ["#0284c7", "#0d9488", "#6366f1", "#d97706", "#db2777"][idx % 5],
                  locked: false,
                },
              ];
              this._selectedRoomId = roomId;
              this._selectedDeviceId = null;
              this._editorMode = "rooms";
              this._markFpDirty();
              this._render();
            }
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          return;
        }
        if (this._editorMode !== "select") return;
        const rect = canvas.getBoundingClientRect();
        const startX = this._clampCoord(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
        const startY = this._clampCoord(((e.clientY - rect.top) / rect.height) * 100, 0, 100);
        let curX = startX;
        let curY = startY;
        const onMove = (ev) => {
          curX = this._clampCoord(((ev.clientX - rect.left) / rect.width) * 100, 0, 100);
          curY = this._clampCoord(((ev.clientY - rect.top) / rect.height) * 100, 0, 100);
          if (selectBoxEl) {
            selectBoxEl.style.display = "block";
            selectBoxEl.style.left = `${Math.min(startX, curX)}%`;
            selectBoxEl.style.top = `${Math.min(startY, curY)}%`;
            selectBoxEl.style.width = `${Math.abs(curX - startX)}%`;
            selectBoxEl.style.height = `${Math.abs(curY - startY)}%`;
          }
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (selectBoxEl) selectBoxEl.style.display = "none";
          const minX = Math.min(startX, curX);
          const maxX = Math.max(startX, curX);
          const minY = Math.min(startY, curY);
          const maxY = Math.max(startY, curY);
          if (maxX - minX >= 2 && maxY - minY >= 2) {
            for (const dev of activeFloor.devices || []) {
              const ent = this._entities.find((item) => item.entity_id === dev.entity_id);
              const vis = this._getDeviceDomainVisual(dev.entity_id, ent?.domain);
              if (this._fpDomainFilter !== "all" && vis.category !== this._fpDomainFilter) continue;
              if (dev.x >= minX && dev.x <= maxX && dev.y >= minY && dev.y <= maxY) {
                this._selectedIds.add(dev.entity_id);
              }
            }
            this._outputDirty = false;
            this._rebuildOutput();
            this._render();
          }
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
      canvas.addEventListener("click", (e) => {
        if (this._fpPanMode || this._editorMode === "select" || this._editorMode === "draw") return;
        if (this._editorMode === "openings") {
          const hitGroup = e.target?.closest?.("[data-opening-id]");
          if (hitGroup) {
            const oid = hitGroup.getAttribute("data-opening-id");
            this._pushFpHistory();
            activeFloor.openings = (activeFloor.openings || []).filter((o) => o.id !== oid);
            this._markFpDirty();
            this._outputDirty = false;
            this._rebuildOutput();
            this._render();
            return;
          }
          const rect = canvas.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          const snapped = this._snapOpeningToNearestWall(
            x,
            y,
            activeFloor.rooms || [],
            this._fpOpeningKind === "window" ? 16 : 9
          );
          this._pushFpHistory();
          activeFloor.openings = [
            ...(activeFloor.openings || []),
            {
              id: `open_${Date.now()}`,
              kind: this._fpOpeningKind,
              orientation: snapped.orientation,
              x: snapped.x,
              y: snapped.y,
              width: snapped.width,
              room_id: snapped.room_id,
            },
          ];
          this._markFpDirty();
          this._outputDirty = false;
          this._rebuildOutput();
          this._render();
          return;
        }
        if (!this._armedEntityId) {
          if (this._selectedDeviceId) {
            this._selectedDeviceId = null;
            this._render();
          }
          return;
        }
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        this._selectedDeviceId = this._armedEntityId;
        this._placeDeviceOnActiveFloor(this._armedEntityId, x, y);
      });
    }

    const bindRoomInteraction = (el) => {
      el.addEventListener("pointerdown", (e) => {
        if (this._fpPanMode || this._armedEntityId || this._editorMode === "openings" || this._editorMode === "draw") return;
        const roomId = el.getAttribute("data-room-id") || el.getAttribute("data-resize-room");
        const resizeDir = e.target?.getAttribute?.("data-resize-dir") || null;
        if (!roomId) return;
        this._selectedRoomId = roomId;
        this._selectedDeviceId = null;
        this._fpSidebarTab = "inspect";
        this._fpMobileSheetOpen = true;
        const room = activeFloor.rooms.find((r) => r.id === roomId);
        if (!room || !canvas) return;
        e.stopPropagation();

        if (this._editorMode === "select") {
          const inside = (activeFloor.devices || []).filter((dev) => {
            const ent = this._entities.find((item) => item.entity_id === dev.entity_id);
            const vis = this._getDeviceDomainVisual(dev.entity_id, ent?.domain);
            if (this._fpDomainFilter !== "all" && vis.category !== this._fpDomainFilter) return false;
            if (dev.room_id === room.id) return true;
            if (Array.isArray(room.points) && room.points.length >= 3) {
              return this._isPointInPoly(dev.x, dev.y, room.points);
            }
            return dev.x >= room.x && dev.x <= room.x + room.width && dev.y >= room.y && dev.y <= room.y + room.height;
          });
          if (inside.length > 0) {
            const allSel = inside.every((d) => this._selectedIds.has(d.entity_id));
            inside.forEach((d) => {
              if (allSel) this._selectedIds.delete(d.entity_id);
              else this._selectedIds.add(d.entity_id);
            });
            this._outputDirty = false;
            this._rebuildOutput();
          }
          this._render();
          return;
        }

        if (this._editorMode !== "rooms" || room.locked) {
          this._render();
          return;
        }

        const rect = canvas.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const init = { x: room.x, y: room.y, width: room.width, height: room.height };
        const initPoints = Array.isArray(room.points) && room.points.length >= 3
          ? room.points.map((p) => ({ x: p.x, y: p.y }))
          : null;
        const polyEl = this.shadowRoot.querySelector(`polygon[data-room-id="${room.id}"]`);
        const boxEl = this.shadowRoot.querySelector(`[data-room-box="${room.id}"]`) || el;
        const otherRooms = activeFloor.rooms.filter((r) => r.id !== room.id);
        const beforeSnap = this._cloneFloorplans();
        let moved = false;
        this._isFpDragging = true;

        const onMove = (ev) => {
          const dxPct = ((ev.clientX - startX) / rect.width) * 100;
          const dyPct = ((ev.clientY - startY) / rect.height) * 100;
          if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 2) {
            moved = true;
          }
          const snapped = resizeDir
            ? this._snapRoomResizeEdge(init, resizeDir, dxPct, dyPct, otherRooms, dims)
            : this._snapRoomBounds(
                {
                  x: this._clampCoord(init.x + dxPct, 0, 100 - init.width),
                  y: this._clampCoord(init.y + dyPct, 0, 100 - init.height),
                  width: init.width,
                  height: init.height,
                },
                otherRooms,
                dims,
                "move"
              );
          room.x = snapped.bounds.x;
          room.y = snapped.bounds.y;
          room.width = snapped.bounds.width;
          room.height = snapped.bounds.height;
          if (initPoints) {
            room.points = this._transformRoomPoints(initPoints, init, snapped.bounds);
            if (polyEl && room.points) {
              polyEl.setAttribute("points", room.points.map((p) => `${p.x},${p.y}`).join(" "));
            }
          }
          if (boxEl && boxEl.style) {
            boxEl.style.left = `${room.x}%`;
            boxEl.style.top = `${room.y}%`;
            boxEl.style.width = `${room.width}%`;
            boxEl.style.height = `${room.height}%`;
          }
          if (guidesLayer) {
            guidesLayer.innerHTML = this._renderGuidesHtml(
              snapped.guides,
              this._computeRoomDistanceGuides(room, otherRooms, dims)
            );
          }
          this._fpRevision += 1;
          this._floorplansDirty = true;
          this._fpSaveState = "dirty";
        };

        const onUp = () => {
          this._isFpDragging = false;
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (moved) {
            this._pushFpHistory(beforeSnap);
            this._markFpDirty(900);
          }
          this._render();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    };

    this.shadowRoot.querySelectorAll(".fp-room, .fp-room-poly-shape, .fp-resize-handle").forEach(bindRoomInteraction);

    this.shadowRoot.querySelectorAll(".fp-vertex-handle").forEach((dot) => {
      dot.addEventListener("pointerdown", (e) => {
        if (this._fpPanMode) return;
        e.stopPropagation();
        const roomId = dot.getAttribute("data-vertex-room");
        const idx = Number(dot.getAttribute("data-vertex-idx"));
        this._fpSelectedVertexIdx = idx;
        const room = activeFloor.rooms.find((r) => r.id === roomId);
        if (!room || room.locked || !canvas) return;
        const pts = this._getRoomPolyPoints(room);
        if (idx < 0 || idx >= pts.length) return;
        const rect = canvas.getBoundingClientRect();
        const targetsX = [0, 100];
        const targetsY = [0, 100];
        for (const r of activeFloor.rooms) {
          if (r.id === room.id) continue;
          targetsX.push(r.x, this._roundTwo(r.x + r.width));
          targetsY.push(r.y, this._roundTwo(r.y + r.height));
        }
        pts.forEach((p, i) => {
          if (i !== idx) {
            targetsX.push(p.x);
            targetsY.push(p.y);
          }
        });
        const beforeSnap = this._cloneFloorplans();
        const polyEl = this.shadowRoot.querySelector(`polygon[data-room-id="${room.id}"]`);
        let moved = false;
        this._isFpDragging = true;
        const onMove = (ev) => {
          moved = true;
          const rawX = ((ev.clientX - rect.left) / rect.width) * 100;
          const rawY = ((ev.clientY - rect.top) / rect.height) * 100;
          const snapped = this._snapVertex(rawX, rawY, targetsX, targetsY, dims);
          pts[idx] = snapped.point;
          room.points = pts.map((p) => ({ x: p.x, y: p.y }));
          const bb = this._bboxFromPoints(room.points);
          room.x = bb.x;
          room.y = bb.y;
          room.width = bb.width;
          room.height = bb.height;
          dot.style.left = `${snapped.point.x}%`;
          dot.style.top = `${snapped.point.y}%`;
          if (polyEl) {
            polyEl.setAttribute("points", room.points.map((p) => `${p.x},${p.y}`).join(" "));
          }
          if (guidesLayer) {
            guidesLayer.innerHTML = this._renderGuidesHtml(snapped.guides, []);
          }
          this._fpRevision += 1;
          this._floorplansDirty = true;
          this._fpSaveState = "dirty";
        };
        const onUp = () => {
          this._isFpDragging = false;
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (moved) {
            this._pushFpHistory(beforeSnap);
            this._markFpDirty(900);
            this._outputDirty = false;
            this._rebuildOutput();
          }
          this._render();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
      dot.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        const roomId = dot.getAttribute("data-vertex-room");
        const idx = Number(dot.getAttribute("data-vertex-idx"));
        const room = activeFloor.rooms.find((r) => r.id === roomId);
        if (!room || room.locked) return;
        const pts = this._getRoomPolyPoints(room);
        if (pts.length <= 3) return;
        this._pushFpHistory();
        pts.splice(idx, 1);
        room.points = pts;
        const bb = this._bboxFromPoints(pts);
        room.x = bb.x;
        room.y = bb.y;
        room.width = bb.width;
        room.height = bb.height;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll(".fp-vertex-mid").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const roomId = btn.getAttribute("data-mid-room");
        const idx = Number(btn.getAttribute("data-mid-idx"));
        const room = activeFloor.rooms.find((r) => r.id === roomId);
        if (!room || room.locked) return;
        const pts = this._getRoomPolyPoints(room);
        if (pts.length >= 32) return;
        const a = pts[idx];
        const b = pts[(idx + 1) % pts.length];
        this._pushFpHistory();
        pts.splice(idx + 1, 0, {
          x: this._roundTwo((a.x + b.x) / 2),
          y: this._roundTwo((a.y + b.y) / 2),
        });
        room.points = pts;
        this._fpSelectedVertexIdx = idx + 1;
        this._markFpDirty();
        this._render();
      });
    });

    this.shadowRoot.querySelectorAll(".fp-pin-wrap").forEach((devEl) => {
      devEl.addEventListener("pointerdown", (e) => {
        if (this._fpPanMode) return;
        const entityId = devEl.getAttribute("data-dev-id");
        this._selectedDeviceId = entityId;
        this._fpSidebarTab = "inspect";
        this._fpMobileSheetOpen = true;
        if (this._editorMode === "select") {
          e.stopPropagation();
          if (this._selectedIds.has(entityId)) {
            this._selectedIds.delete(entityId);
          } else {
            this._selectedIds.add(entityId);
          }
          this._outputDirty = false;
          this._rebuildOutput();
          this._render();
          return;
        }
        if (this._editorMode === "locked" || this._editorMode === "openings" || this._editorMode === "draw") {
          e.stopPropagation();
          this._render();
          return;
        }
        const dev = (activeFloor.devices || []).find((d) => d.entity_id === entityId);
        if (!dev || !canvas) return;
        e.stopPropagation();

        const rect = canvas.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const initX = dev.x;
        const initY = dev.y;
        const beforeSnap = this._cloneFloorplans();
        let dragged = false;
        this._isFpDragging = true;

        const onMove = (ev) => {
          if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 3) {
            dragged = true;
          }
          const dxPct = ((ev.clientX - startX) / rect.width) * 100;
          const dyPct = ((ev.clientY - startY) / rect.height) * 100;
          dev.x = this._clampCoord(initX + dxPct, 0, 100);
          dev.y = this._clampCoord(initY + dyPct, 0, 100);
          devEl.style.left = `${dev.x}%`;
          devEl.style.top = `${dev.y}%`;
          this._fpRevision += 1;
          this._floorplansDirty = true;
          this._fpSaveState = "dirty";
        };

        const onUp = () => {
          this._isFpDragging = false;
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (dragged) {
            this._pushFpHistory(beforeSnap);
            const room = this._findRoomAtPoint(activeFloor.rooms || [], dev.x, dev.y);
            dev.room_id = room ? room.id : null;
            this._markFpDirty(900);
            this._outputDirty = false;
            this._rebuildOutput();
          }
          this._render();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    });

    const selectedDevice = (activeFloor.devices || []).find((d) => d.entity_id === this._selectedDeviceId);
    if (selectedDevice) {
      this.shadowRoot.getElementById("removeSelectedDeviceBtn")?.addEventListener("click", () => {
        activeFloor.devices = (activeFloor.devices || []).filter((d) => d.entity_id !== selectedDevice.entity_id);
        this._selectedDeviceId = null;
        this._fpMobileSheetOpen = false;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("fpMobileRemoveDevBtn")?.addEventListener("click", () => {
        activeFloor.devices = (activeFloor.devices || []).filter((d) => d.entity_id !== selectedDevice.entity_id);
        this._selectedDeviceId = null;
        this._fpMobileSheetOpen = false;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("devXInput")?.addEventListener("change", (e) => {
        if (this._editorMode === "locked") return;
        selectedDevice.x = this._clampCoord(this._physToPct(e.target.value, dims.width_m, dims.unit), 0, 100);
        const room = this._findRoomAtPoint(activeFloor.rooms || [], selectedDevice.x, selectedDevice.y);
        selectedDevice.room_id = room ? room.id : null;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("devYInput")?.addEventListener("change", (e) => {
        if (this._editorMode === "locked") return;
        selectedDevice.y = this._clampCoord(this._physToPct(e.target.value, dims.depth_m, dims.unit), 0, 100);
        const room = this._findRoomAtPoint(activeFloor.rooms || [], selectedDevice.x, selectedDevice.y);
        selectedDevice.room_id = room ? room.id : null;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
    }

    const selectedRoom = activeFloor.rooms.find((r) => r.id === this._selectedRoomId);
    if (selectedRoom) {
      this.shadowRoot.getElementById("toggleRoomLockBtn")?.addEventListener("click", () => {
        selectedRoom.locked = !selectedRoom.locked;
        if (selectedRoom.locked && this._fpEditVerticesRoomId === selectedRoom.id) {
          this._fpEditVerticesRoomId = null;
        }
        this._markFpDirty();
        this._render();
      });

      this.shadowRoot.getElementById("deleteRoomBtn")?.addEventListener("click", () => {
        this._pushFpHistory();
        const deletedId = selectedRoom.id;
        activeFloor.rooms = activeFloor.rooms.filter((r) => r.id !== deletedId);
        activeFloor.devices = (activeFloor.devices || []).map((d) =>
          d.room_id === deletedId ? { ...d, room_id: null } : d
        );
        activeFloor.openings = (activeFloor.openings || []).map((o) =>
          o.room_id === deletedId ? { ...o, room_id: null } : o
        );
        if (this._fpEditVerticesRoomId === deletedId) {
          this._fpEditVerticesRoomId = null;
        }
        this._fpMobileSheetOpen = false;
        this._selectedRoomId = activeFloor.rooms[0]?.id || null;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });

      this.shadowRoot.getElementById("roomAreaSelect")?.addEventListener("change", (e) => {
        const areaId = e.target.value || null;
        const found = this._areas.find((a) => a.id === areaId);
        selectedRoom.area_id = areaId;
        selectedRoom.area_name = found ? found.name : null;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });

      this.shadowRoot.getElementById("roomZoneInput")?.addEventListener("input", (e) => {
        selectedRoom.zone_name = e.target.value;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
      });

      this.shadowRoot.getElementById("roomXInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        const prev = { x: selectedRoom.x, y: selectedRoom.y, width: selectedRoom.width, height: selectedRoom.height };
        selectedRoom.x = this._clampCoord(
          this._physToPct(e.target.value, dims.width_m, dims.unit),
          0,
          100 - selectedRoom.width
        );
        if (Array.isArray(selectedRoom.points) && selectedRoom.points.length >= 3) {
          selectedRoom.points = this._transformRoomPoints(selectedRoom.points, prev, selectedRoom);
        }
        this._markFpDirty();
        this._render();
      });
      this.shadowRoot.getElementById("roomYInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        const prev = { x: selectedRoom.x, y: selectedRoom.y, width: selectedRoom.width, height: selectedRoom.height };
        selectedRoom.y = this._clampCoord(
          this._physToPct(e.target.value, dims.depth_m, dims.unit),
          0,
          100 - selectedRoom.height
        );
        if (Array.isArray(selectedRoom.points) && selectedRoom.points.length >= 3) {
          selectedRoom.points = this._transformRoomPoints(selectedRoom.points, prev, selectedRoom);
        }
        this._markFpDirty();
        this._render();
      });
      this.shadowRoot.getElementById("roomWInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        const prev = { x: selectedRoom.x, y: selectedRoom.y, width: selectedRoom.width, height: selectedRoom.height };
        selectedRoom.width = this._clampCoord(
          this._physToPct(e.target.value, dims.width_m, dims.unit),
          6,
          100 - selectedRoom.x
        );
        if (Array.isArray(selectedRoom.points) && selectedRoom.points.length >= 3) {
          selectedRoom.points = this._transformRoomPoints(selectedRoom.points, prev, selectedRoom);
        }
        this._markFpDirty();
        this._render();
      });
      this.shadowRoot.getElementById("roomHInput")?.addEventListener("change", (e) => {
        if (selectedRoom.locked) return;
        const prev = { x: selectedRoom.x, y: selectedRoom.y, width: selectedRoom.width, height: selectedRoom.height };
        selectedRoom.height = this._clampCoord(
          this._physToPct(e.target.value, dims.depth_m, dims.unit),
          6,
          100 - selectedRoom.y
        );
        if (Array.isArray(selectedRoom.points) && selectedRoom.points.length >= 3) {
          selectedRoom.points = this._transformRoomPoints(selectedRoom.points, prev, selectedRoom);
        }
        this._markFpDirty();
        this._render();
      });

      this.shadowRoot.getElementById("fpResetRectBtn")?.addEventListener("click", () => {
        if (selectedRoom.locked) return;
        this._pushFpHistory();
        delete selectedRoom.points;
        this._fpSelectedVertexIdx = null;
        if (this._fpEditVerticesRoomId === selectedRoom.id) {
          this._fpEditVerticesRoomId = null;
        }
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });

      this.shadowRoot.getElementById("fpDeletePtBtn")?.addEventListener("click", () => {
        if (selectedRoom.locked || this._fpSelectedVertexIdx === null) return;
        const pts = this._getRoomPolyPoints(selectedRoom);
        if (pts.length <= 3) return;
        const idx = this._fpSelectedVertexIdx;
        this._pushFpHistory();
        pts.splice(idx, 1);
        selectedRoom.points = pts;
        const bb = this._bboxFromPoints(pts);
        selectedRoom.x = bb.x;
        selectedRoom.y = bb.y;
        selectedRoom.width = bb.width;
        selectedRoom.height = bb.height;
        this._fpSelectedVertexIdx = Math.min(idx, pts.length - 1);
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });

      const updatePtCoord = (axis, rawVal) => {
        if (selectedRoom.locked || this._fpSelectedVertexIdx === null) return;
        const pts = this._getRoomPolyPoints(selectedRoom);
        const idx = this._fpSelectedVertexIdx;
        if (!pts[idx]) return;
        const nextPct = this._physToPct(
          Number(rawVal),
          axis === "x" ? dims.width_m : dims.depth_m,
          dims.unit
        );
        pts[idx] = axis === "x" ? { x: nextPct, y: pts[idx].y } : { x: pts[idx].x, y: nextPct };
        selectedRoom.points = pts;
        const bb = this._bboxFromPoints(pts);
        selectedRoom.x = bb.x;
        selectedRoom.y = bb.y;
        selectedRoom.width = bb.width;
        selectedRoom.height = bb.height;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      };
      this.shadowRoot.getElementById("fpPtXInput")?.addEventListener("change", (e) => updatePtCoord("x", e.target.value));
      this.shadowRoot.getElementById("fpPtYInput")?.addEventListener("change", (e) => updatePtCoord("y", e.target.value));

      const toggleEditVerts = () => {
        if (selectedRoom.locked) return;
        if (this._fpEditVerticesRoomId === selectedRoom.id) {
          this._fpEditVerticesRoomId = null;
          this._fpSelectedVertexIdx = null;
        } else {
          if (!Array.isArray(selectedRoom.points) || selectedRoom.points.length < 3) {
            selectedRoom.points = this._getRoomPolyPoints(selectedRoom);
          }
          this._fpEditVerticesRoomId = selectedRoom.id;
          this._fpSelectedVertexIdx = 0;
          this._editorMode = "rooms";
        }
        this._render();
      };
      this.shadowRoot.getElementById("toggleEditVerticesBtn")?.addEventListener("click", toggleEditVerts);
      this.shadowRoot.getElementById("fpMobileEditVertsBtn")?.addEventListener("click", toggleEditVerts);
      this.shadowRoot.getElementById("fpMobileAreaSelect")?.addEventListener("change", (e) => {
        const areaId = e.target.value || null;
        const found = this._areas.find((a) => a.id === areaId);
        selectedRoom.area_id = areaId;
        selectedRoom.area_name = found ? found.name : null;
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
      this.shadowRoot.getElementById("fpMobileToggleLockBtn")?.addEventListener("click", () => {
        selectedRoom.locked = !selectedRoom.locked;
        if (selectedRoom.locked && this._fpEditVerticesRoomId === selectedRoom.id) {
          this._fpEditVerticesRoomId = null;
        }
        this._markFpDirty();
        this._render();
      });
      this.shadowRoot.getElementById("fpMobileDeleteRoomBtn")?.addEventListener("click", () => {
        this.shadowRoot.getElementById("deleteRoomBtn")?.click();
      });
    }

    this.shadowRoot.getElementById("fpMobileSheetCloseBtn")?.addEventListener("click", () => {
      this._fpMobileSheetOpen = false;
      this._render();
    });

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
        this._markFpDirty();
        this._outputDirty = false;
        this._rebuildOutput();
        this._render();
      });
    });
  }
}

customElements.define("homecontext-panel", HomeContextPanel);
