"""Constants for HomeContext."""

from __future__ import annotations

DOMAIN = "homecontext"
PANEL_URL_PATH = "homecontext"
PANEL_TITLE = "HomeContext"
PANEL_ICON = "mdi:brain"
STATIC_URL_PATH = "/homecontext_static"
FRONTEND_DIR = "frontend"
PANEL_JS_FILE = "homecontext-panel.js"
PANEL_ELEMENT_NAME = "homecontext-panel"

STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.data"

# Attributes excluded or masked for privacy before sending context to external LLMs
SENSITIVE_ATTRIBUTE_KEYS: frozenset[str] = frozenset(
    {
        "latitude",
        "longitude",
        "gps_accuracy",
        "ip_address",
        "local_ip",
        "wan_ip",
        "mac",
        "mac_address",
        "access_token",
        "token",
        "api_key",
        "password",
        "secret",
        "pin",
        "code",
        "entity_picture",
    }
)

# Entity prefixes/suffixes hidden by default when the noise filter is active
NOISE_DOMAINS: frozenset[str] = frozenset({"update"})
NOISE_ENTITY_SUFFIXES: tuple[str, ...] = (
    "_linkquality",
    "_rssi",
    "_lqi",
    "_signal_strength",
    "_restart",
    "_identify",
    "_ota",
)

# Capability attributes worth forwarding per domain for rich LLM context
RELEVANT_CAPABILITY_ATTRIBUTES: tuple[str, ...] = (
    "friendly_name",
    "device_class",
    "state_class",
    "unit_of_measurement",
    "supported_features",
    "supported_color_modes",
    "color_mode",
    "min_color_temp_kelvin",
    "max_color_temp_kelvin",
    "min_temp",
    "max_temp",
    "target_temp_step",
    "hvac_modes",
    "fan_modes",
    "preset_modes",
    "swing_modes",
    "options",
    "min",
    "max",
    "step",
    "mode",
    "source_list",
    "sound_mode_list",
    "effect_list",
    "entity_id",
)
