"""The HomeContext custom integration."""

from __future__ import annotations

import json
from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import (
    DOMAIN,
    FRONTEND_DIR,
    PANEL_ELEMENT_NAME,
    PANEL_ICON,
    PANEL_JS_FILE,
    PANEL_TITLE,
    PANEL_URL_PATH,
    STATIC_URL_PATH,
)
from .storage import HomeContextStore
from .websocket_api import async_register_websockets


def _get_panel_version() -> str:
    """Return the integration version from manifest.json for cache busting."""
    try:
        manifest = json.loads((Path(__file__).parent / "manifest.json").read_text(encoding="utf-8"))
        version = str(manifest.get("version") or "").strip()
        if version:
            return version
    except (OSError, ValueError):
        pass
    return "0.5.0"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up HomeContext from a config entry."""
    hass.data.setdefault(DOMAIN, {})

    store = HomeContextStore(hass)
    await store.async_load()
    hass.data[DOMAIN]["store"] = store

    frontend_path = Path(__file__).parent / FRONTEND_DIR
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                STATIC_URL_PATH,
                str(frontend_path),
                cache_headers=False,
            )
        ]
    )

    panel_version = _get_panel_version()
    frontend.async_register_built_in_panel(
        hass,
        component_name="custom",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        frontend_url_path=PANEL_URL_PATH,
        config={
            "_panel_custom": {
                "name": PANEL_ELEMENT_NAME,
                "module_url": f"{STATIC_URL_PATH}/{PANEL_JS_FILE}?v={panel_version}",
                "embed_iframe": False,
                "trust_external": False,
            }
        },
        require_admin=True,
    )

    async_register_websockets(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    frontend.async_remove_panel(hass, PANEL_URL_PATH)
    hass.data.pop(DOMAIN, None)
    return True
