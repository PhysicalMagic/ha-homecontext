"""Read-only & Storage WebSocket API endpoints for HomeContext."""

from __future__ import annotations

import logging
from pathlib import Path
import re
from typing import Any

import voluptuous as vol
import yaml

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import (
    area_registry as ar,
    device_registry as dr,
    entity_registry as er,
)

from .const import (
    DOMAIN,
    NOISE_DOMAINS,
    NOISE_ENTITY_SUFFIXES,
    RELEVANT_CAPABILITY_ATTRIBUTES,
    SENSITIVE_ATTRIBUTE_KEYS,
)

_LOGGER = logging.getLogger(__name__)

_IPV4_RE = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
_ENTITY_REF_RE = re.compile(
    r"\b(?:light|switch|sensor|binary_sensor|climate|fan|media_player|cover|lock|"
    r"input_boolean|input_number|input_select|input_text|script|scene|automation|"
    r"person|device_tracker|vacuum|camera|humidifier|number|select|button)\.[a-z0-9_]+\b"
)
_IGNORED_SERVICE_KEYS = {"service", "action"}
_IGNORED_SERVICE_NAMES = {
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
}


def _is_entity_ref(candidate: str) -> bool:
    _, _, obj_id = candidate.partition(".")
    return obj_id not in _IGNORED_SERVICE_NAMES


def _extract_entity_refs(data: Any) -> list[str]:
    """Recursively collect unique Home Assistant entity_id references from parsed YAML."""
    found: set[str] = set()

    def _walk(node: Any) -> None:
        if isinstance(node, str):
            for match in _ENTITY_REF_RE.findall(node):
                if _is_entity_ref(match):
                    found.add(match)
        elif isinstance(node, list):
            for item in node:
                _walk(item)
        elif isinstance(node, dict):
            for k, v in node.items():
                if isinstance(k, str):
                    if k.lower() in _IGNORED_SERVICE_KEYS and isinstance(v, str):
                        continue
                    for match in _ENTITY_REF_RE.findall(k):
                        if _is_entity_ref(match):
                            found.add(match)
                _walk(v)

    _walk(data)
    return sorted(found)


def _collect_yaml_relations(config_dir: Path) -> dict[str, dict[str, Any]]:
    """Scan automations, scripts, and scenes YAML files to map entity references."""
    relations: dict[str, dict[str, Any]] = {}

    for file_path, source in _collect_yaml_candidates(
        config_dir, ["automations.yaml", "automations", "packages"]
    ):
        for item in _extract_dict_entries(source, "automation"):
            alias = str(item.get("alias") or "").strip()
            item_id = str(item.get("id") or "").strip()
            slug = _slugify_id(alias or item_id or file_path.stem)
            if not slug:
                continue
            key = f"automation.{slug}"
            relations[key] = {
                "name": alias or slug,
                "source": "automations",
                "refs": _extract_entity_refs(item),
                "match_id": item_id,
            }

    for file_path, source in _collect_yaml_candidates(
        config_dir, ["scripts.yaml", "scripts", "packages"]
    ):
        if not isinstance(source, dict):
            continue
        script_maps: list[dict[str, Any]] = []
        if "sequence" in source:
            script_maps.append({_slugify_id(file_path.stem): source})
        else:
            for k, v in source.items():
                ks = str(k)
                if (ks == "script" or ks.startswith("script ")) and isinstance(v, dict):
                    script_maps.append(v)
                elif isinstance(v, dict) and any(f in v for f in ("sequence", "fields")):
                    script_maps.append({ks: v})
        for smap in script_maps:
            for script_id, sdef in smap.items():
                if not isinstance(sdef, dict):
                    continue
                slug = _slugify_id(str(script_id))
                if not slug:
                    continue
                relations[f"script.{slug}"] = {
                    "name": str(sdef.get("alias") or slug),
                    "source": "scripts",
                    "refs": _extract_entity_refs(sdef),
                }

    for file_path, source in _collect_yaml_candidates(
        config_dir, ["scenes.yaml", "scenes", "packages"]
    ):
        for item in _extract_dict_entries(source, "scene"):
            name = str(item.get("name") or "").strip()
            item_id = str(item.get("id") or "").strip()
            slug = _slugify_id(name or item_id or file_path.stem)
            if not slug:
                continue
            relations[f"scene.{slug}"] = {
                "name": name or slug,
                "source": "scenes",
                "refs": _extract_entity_refs(item),
                "match_id": item_id,
            }

    return relations


class _HomeAssistantYamlLoader(yaml.SafeLoader):
    """Safe YAML loader that gracefully handles Home Assistant custom tags."""


def _secret_constructor(_loader: yaml.Loader, _node: yaml.Node) -> str:
    return "[REDACTED_SECRET]"


def _include_constructor(loader: yaml.Loader, node: yaml.ScalarNode) -> str:
    return f"!{node.tag.lstrip('!')} {loader.construct_scalar(node)}"


def _generic_ha_tag_constructor(loader: yaml.Loader, node: yaml.Node) -> Any:
    if isinstance(node, yaml.ScalarNode):
        return loader.construct_scalar(node)
    if isinstance(node, yaml.SequenceNode):
        return loader.construct_sequence(node)
    if isinstance(node, yaml.MappingNode):
        return loader.construct_mapping(node)
    return None


_HomeAssistantYamlLoader.add_constructor("!secret", _secret_constructor)
for _tag in (
    "!include",
    "!include_dir_named",
    "!include_dir_merge_named",
    "!include_dir_list",
    "!include_dir_merge_list",
    "!env_var",
    "!input",
    "!lambda",
):
    _HomeAssistantYamlLoader.add_constructor(_tag, _include_constructor)
_HomeAssistantYamlLoader.add_multi_constructor("!", _generic_ha_tag_constructor)


def _mask_sensitive_value(key: str, value: Any) -> Any:
    """Redact sensitive attribute values or embedded IP addresses."""
    lower_key = key.lower()
    if lower_key in SENSITIVE_ATTRIBUTE_KEYS or any(
        secret_word in lower_key for secret_word in ("token", "secret", "password", "api_key")
    ):
        return "[REDACTED]"

    if isinstance(value, str):
        return _IPV4_RE.sub("[REDACTED_IP]", value)
    if isinstance(value, dict):
        return {k: _mask_sensitive_value(str(k), v) for k, v in value.items()}
    if isinstance(value, list):
        return [_mask_sensitive_value(key, item) for item in value]
    return value


def _is_noise_entity(
    entity_id: str, entity_category: str | None
) -> bool:
    """Return True for diagnostic/noisy entities hidden by default."""
    domain = entity_id.split(".", 1)[0]
    if domain in NOISE_DOMAINS:
        return True
    if entity_category in ("diagnostic", "config"):
        return True
    if entity_id.endswith(NOISE_ENTITY_SUFFIXES):
        return True
    return False


def _load_yaml_file(path: Path) -> Any:
    """Safely parse a YAML file from disk (runs in executor)."""
    if not path.exists() or not path.is_file():
        return None
    try:
        content = path.read_text(encoding="utf-8")
        return yaml.load(content, Loader=_HomeAssistantYamlLoader)
    except Exception as err:  # noqa: BLE001
        _LOGGER.debug("Could not parse YAML file %s: %s", path, err)
        return None


def _collect_yaml_candidates(
    config_dir: Path, relative_paths: list[str]
) -> list[tuple[Path, Any]]:
    """Read candidate YAML files and folders in executor with file paths."""
    results: list[tuple[Path, Any]] = []
    for rel in relative_paths:
        target = config_dir / rel
        if target.is_file():
            loaded = _load_yaml_file(target)
            if loaded is not None:
                results.append((target, loaded))
        elif target.is_dir():
            for child in sorted(target.rglob("*.yaml")):
                loaded = _load_yaml_file(child)
                if loaded is not None:
                    results.append((child, loaded))
    return results


def _slugify_id(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")


def _extract_dict_entries(source: Any, section_prefix: str) -> list[dict[str, Any]]:
    """Normalize list-based, single-dict, or package-split HA YAML definitions."""
    if isinstance(source, list):
        return [item for item in source if isinstance(item, dict)]

    if isinstance(source, dict):
        entries: list[dict[str, Any]] = []
        # Single-file split automation/scene definition (!include_dir_list / !include_dir_merge_list)
        if any(k in source for k in ("alias", "trigger", "triggers", "entities", "name")):
            entries.append(source)

        for key, val in source.items():
            key_str = str(key)
            if key_str == section_prefix or key_str.startswith(f"{section_prefix} "):
                if isinstance(val, list):
                    entries.extend(item for item in val if isinstance(item, dict))
                elif isinstance(val, dict):
                    entries.append(val)
        return entries

    return []


def _find_automation_yaml(
    config_dir: Path, object_id: str, friendly_name: str | None, unique_id: str | None
) -> dict[str, Any] | None:
    """Find a specific automation definition in automations.yaml, split folders, or packages."""
    sources = _collect_yaml_candidates(
        config_dir, ["automations.yaml", "automations", "packages"]
    )
    for file_path, source in sources:
        items = _extract_dict_entries(source, "automation")
        for item in items:
            item_id = str(item.get("id", ""))
            item_alias = str(item.get("alias", ""))
            slug_alias = _slugify_id(item_alias)
            if (
                (unique_id and item_id == unique_id)
                or (item_id and item_id == object_id)
                or (friendly_name and item_alias == friendly_name)
                or (slug_alias and slug_alias == object_id)
                or (len(items) == 1 and _slugify_id(file_path.stem) == object_id)
            ):
                return item
    return None


def _find_script_yaml(config_dir: Path, object_id: str) -> dict[str, Any] | None:
    """Find a specific script definition in scripts.yaml, split folders, or packages."""
    sources = _collect_yaml_candidates(config_dir, ["scripts.yaml", "scripts", "packages"])
    for file_path, source in sources:
        if not isinstance(source, dict):
            continue
        if object_id in source and isinstance(source[object_id], dict):
            return {object_id: source[object_id]}
        for key, val in source.items():
            key_str = str(key)
            if (key_str == "script" or key_str.startswith("script ")) and isinstance(val, dict):
                if object_id in val and isinstance(val[object_id], dict):
                    return {object_id: val[object_id]}
        # Single-file named script via !include_dir_named
        if _slugify_id(file_path.stem) == object_id and any(
            k in source for k in ("sequence", "alias", "fields")
        ):
            return {object_id: source}
    return None


def _find_scene_yaml(
    config_dir: Path, object_id: str, friendly_name: str | None, unique_id: str | None
) -> dict[str, Any] | None:
    """Find a specific scene definition in scenes.yaml, split folders, or packages."""
    sources = _collect_yaml_candidates(config_dir, ["scenes.yaml", "scenes", "packages"])
    for file_path, source in sources:
        items = _extract_dict_entries(source, "scene")
        for item in items:
            item_id = str(item.get("id", ""))
            item_name = str(item.get("name", ""))
            slug_name = _slugify_id(item_name)
            if (
                (unique_id and item_id == unique_id)
                or (item_id and item_id == object_id)
                or (friendly_name and item_name == friendly_name)
                or (slug_name and slug_name == object_id)
                or (len(items) == 1 and _slugify_id(file_path.stem) == object_id)
            ):
                return item
    return None


@callback
def async_register_websockets(hass: HomeAssistant) -> None:
    """Register all WebSocket commands for HomeContext."""
    websocket_api.async_register_command(hass, ws_get_entities_context)
    websocket_api.async_register_command(hass, ws_get_dashboards)
    websocket_api.async_register_command(hass, ws_get_item_yaml)
    websocket_api.async_register_command(hass, ws_get_storage_data)
    websocket_api.async_register_command(hass, ws_save_descriptions)
    websocket_api.async_register_command(hass, ws_delete_description)
    websocket_api.async_register_command(hass, ws_save_settings)
    websocket_api.async_register_command(hass, ws_save_floorplans)
    websocket_api.async_register_command(hass, ws_get_relations)
    websocket_api.async_register_command(hass, ws_get_automation_trace)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/get_entities_context",
        vol.Optional("include_noise", default=False): bool,
        vol.Optional("mask_sensitive", default=True): bool,
        vol.Optional("domain_filter"): str,
        vol.Optional("search"): str,
        vol.Optional("limit"): vol.All(int, vol.Range(min=1, max=5000)),
    }
)
@callback
def ws_get_entities_context(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return enriched entities with areas, capabilities, noise filter, and privacy masking."""
    include_noise: bool = msg["include_noise"]
    mask_sensitive: bool = msg["mask_sensitive"]
    domain_filter: str | None = msg.get("domain_filter")
    search_query: str = str(msg.get("search") or "").strip().lower()
    limit: int | None = msg.get("limit")

    entity_reg = er.async_get(hass)
    device_reg = dr.async_get(hass)
    area_reg = ar.async_get(hass)
    store = hass.data.get(DOMAIN, {}).get("store")
    stored_descriptions: dict[str, str] = (
        store.data.get("descriptions", {}) if store else {}
    )
    spatial_map: dict[str, dict[str, Any]] = (
        store.get_device_spatial_map() if store else {}
    )

    entities: list[dict[str, Any]] = []
    areas: list[dict[str, str]] = [
        {"id": area.id, "name": area.name}
        for area in sorted(area_reg.async_list_areas(), key=lambda a: a.name.lower())
    ]

    for state in sorted(hass.states.async_all(), key=lambda s: s.entity_id):
        entity_id = state.entity_id
        domain = entity_id.split(".", 1)[0]
        if domain_filter and domain != domain_filter:
            continue

        reg_entry = entity_reg.async_get(entity_id)
        entity_category = (
            str(reg_entry.entity_category)
            if reg_entry and reg_entry.entity_category
            else None
        )

        is_noise = _is_noise_entity(entity_id, entity_category)
        if is_noise and not include_noise:
            continue

        raw_attrs = dict(state.attributes)
        friendly_name = str(raw_attrs.get("friendly_name") or entity_id)
        if search_query and search_query not in entity_id.lower() and search_query not in friendly_name.lower():
            continue

        area_id = reg_entry.area_id if reg_entry else None
        device_info: dict[str, Any] | None = None
        if reg_entry and reg_entry.device_id:
            dev = device_reg.async_get(reg_entry.device_id)
            if dev:
                if not area_id:
                    area_id = dev.area_id
                device_info = {
                    "id": dev.id,
                    "name": dev.name_by_user or dev.name,
                    "manufacturer": dev.manufacturer,
                    "model": dev.model,
                }

        area_name: str | None = None
        if area_id:
            area = area_reg.async_get_area(area_id)
            if area:
                area_name = area.name

        capabilities: dict[str, Any] = {}
        for attr_key in RELEVANT_CAPABILITY_ATTRIBUTES:
            if attr_key in raw_attrs and attr_key != "friendly_name":
                val = raw_attrs[attr_key]
                capabilities[attr_key] = (
                    _mask_sensitive_value(attr_key, val) if mask_sensitive else val
                )

        if mask_sensitive:
            masked_attrs = {
                k: _mask_sensitive_value(str(k), v) for k, v in raw_attrs.items()
            }
        else:
            masked_attrs = raw_attrs

        entities.append(
            {
                "entity_id": entity_id,
                "domain": domain,
                "name": friendly_name,
                "state": state.state,
                "area_id": area_id,
                "area_name": area_name,
                "entity_category": entity_category,
                "is_noise": is_noise,
                "device": device_info,
                "capabilities": capabilities,
                "attributes": masked_attrs,
                "enriched_description": stored_descriptions.get(entity_id),
                "spatial_location": spatial_map.get(entity_id),
            }
        )
        if limit is not None and len(entities) >= limit:
            break

    connection.send_result(
        msg["id"],
        {
            "entities": entities,
            "areas": areas,
            "total_returned": len(entities),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/get_dashboards",
    }
)
@websocket_api.async_response
async def ws_get_dashboards(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return available Lovelace dashboards and their views."""
    lovelace_data = hass.data.get("lovelace")
    dashboards_out: list[dict[str, Any]] = []

    if lovelace_data and hasattr(lovelace_data, "dashboards"):
        for url_path, dashboard in lovelace_data.dashboards.items():
            key = url_path or "lovelace"
            title = key
            if getattr(dashboard, "config", None) and isinstance(dashboard.config, dict):
                title = dashboard.config.get("title") or key

            views_out: list[dict[str, Any]] = []
            try:
                config = await dashboard.async_load(False)
                if isinstance(config, dict):
                    for idx, view in enumerate(config.get("views", [])):
                        if isinstance(view, dict):
                            views_out.append(
                                {
                                    "index": idx,
                                    "path": view.get("path") or str(idx),
                                    "title": view.get("title") or f"View {idx + 1}",
                                    "cards_count": len(view.get("cards", []))
                                    + len(view.get("sections", [])),
                                }
                            )
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Failed loading dashboard %s: %s", key, err)

            dashboards_out.append(
                {
                    "url_path": key,
                    "title": title,
                    "mode": getattr(dashboard, "mode", "storage"),
                    "views": views_out,
                }
            )

    connection.send_result(msg["id"], {"dashboards": dashboards_out})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/get_item_yaml",
        vol.Required("item_type"): vol.In(
            ["automation", "script", "scene", "dashboard_view"]
        ),
        vol.Required("item_id"): str,
        vol.Optional("dashboard_path", default="lovelace"): str,
        vol.Optional("mask_sensitive", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_get_item_yaml(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Safely return read-only YAML for a single automation, script, scene, or dashboard view."""
    item_type: str = msg["item_type"]
    item_id: str = msg["item_id"]
    mask_sensitive: bool = msg["mask_sensitive"]
    config_dir = Path(hass.config.config_dir)

    result_data: Any = None
    source_note = ""

    if item_type == "dashboard_view":
        dashboard_path = msg["dashboard_path"]
        lovelace_data = hass.data.get("lovelace")
        if lovelace_data and hasattr(lovelace_data, "dashboards"):
            lookup_key = None if dashboard_path == "lovelace" else dashboard_path
            dashboard = lovelace_data.dashboards.get(lookup_key) or lovelace_data.dashboards.get(
                dashboard_path
            )
            if dashboard:
                config = await dashboard.async_load(False)
                if isinstance(config, dict):
                    for idx, view in enumerate(config.get("views", [])):
                        view_path = str(view.get("path") or idx)
                        if view_path == item_id or str(idx) == item_id:
                            result_data = view
                            source_note = f"dashboard:{dashboard_path}/view:{view_path}"
                            break
    else:
        entity_reg = er.async_get(hass)
        reg_entry = entity_reg.async_get(item_id)
        unique_id = reg_entry.unique_id if reg_entry else None
        state = hass.states.get(item_id)
        friendly_name = (
            state.attributes.get("friendly_name") if state else None
        )
        object_id = item_id.split(".", 1)[1] if "." in item_id else item_id

        if item_type == "automation":
            result_data = await hass.async_add_executor_job(
                _find_automation_yaml, config_dir, object_id, friendly_name, unique_id
            )
            source_note = "automations.yaml"
        elif item_type == "script":
            result_data = await hass.async_add_executor_job(
                _find_script_yaml, config_dir, object_id
            )
            source_note = "scripts.yaml"
        elif item_type == "scene":
            result_data = await hass.async_add_executor_job(
                _find_scene_yaml, config_dir, object_id, friendly_name, unique_id
            )
            source_note = "scenes.yaml"

        if result_data is None and state is not None:
            result_data = {
                "entity_id": item_id,
                "state": state.state,
                "attributes": dict(state.attributes),
                "_note": "YAML source not found on disk; showing live state attributes.",
            }
            source_note = "live_state_fallback"

    if result_data is not None and mask_sensitive:
        result_data = _mask_sensitive_value("root", result_data)

    yaml_text = (
        yaml.safe_dump(result_data, allow_unicode=True, sort_keys=False).strip()
        if result_data is not None
        else ""
    )

    connection.send_result(
        msg["id"],
        {
            "item_id": item_id,
            "item_type": item_type,
            "source": source_note,
            "found": result_data is not None,
            "yaml": yaml_text,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/get_storage_data",
    }
)
@callback
def ws_get_storage_data(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return persisted descriptions, settings, and floorplan metadata."""
    store = hass.data.get(DOMAIN, {}).get("store")
    if not store:
        connection.send_error(msg["id"], "store_unavailable", "HomeContext storage is not initialized")
        return

    floorplans = store.data.get("floorplans", [])
    connection.send_result(
        msg["id"],
        {
            "descriptions": store.data.get("descriptions", {}),
            "settings": store.data.get("settings", {}),
            "floorplans": floorplans,
            "floorplans_count": len(floorplans),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/save_descriptions",
        vol.Required("descriptions"): {str: str},
        vol.Optional("merge", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_save_descriptions(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Save AI-generated or edited item descriptions into .storage."""
    store = hass.data.get(DOMAIN, {}).get("store")
    if not store:
        connection.send_error(msg["id"], "store_unavailable", "HomeContext storage is not initialized")
        return

    saved = await store.async_save_descriptions(
        msg["descriptions"], merge=msg["merge"]
    )
    connection.send_result(
        msg["id"],
        {
            "descriptions": saved,
            "saved_count": len(msg["descriptions"]),
            "total_count": len(saved),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/delete_description",
        vol.Required("item_id"): str,
    }
)
@websocket_api.async_response
async def ws_delete_description(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete a single persisted item description."""
    store = hass.data.get(DOMAIN, {}).get("store")
    if not store:
        connection.send_error(msg["id"], "store_unavailable", "HomeContext storage is not initialized")
        return

    remaining = await store.async_delete_description(msg["item_id"])
    connection.send_result(
        msg["id"],
        {
            "descriptions": remaining,
            "total_count": len(remaining),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/save_settings",
        vol.Optional("custom_cards"): [str],
        vol.Optional("ignored_entity_ids"): [str],
        vol.Optional("hide_diagnostic_entities"): bool,
        vol.Optional("mask_sensitive_attributes"): bool,
        vol.Optional("include_enriched_descriptions"): bool,
    }
)
@websocket_api.async_response
async def ws_save_settings(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Update and persist Module E preferences (custom cards, privacy, filters)."""
    store = hass.data.get(DOMAIN, {}).get("store")
    if not store:
        connection.send_error(msg["id"], "store_unavailable", "HomeContext storage is not initialized")
        return

    patch = {
        k: msg[k]
        for k in (
            "custom_cards",
            "ignored_entity_ids",
            "hide_diagnostic_entities",
            "mask_sensitive_attributes",
            "include_enriched_descriptions",
        )
        if k in msg
    }
    updated = await store.async_update_settings(patch)
    connection.send_result(msg["id"], {"settings": updated})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/save_floorplans",
        vol.Required("floorplans"): [dict],
    }
)
@websocket_api.async_response
async def ws_save_floorplans(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Validate and persist Module D 2D floorplan layouts into .storage."""
    store = hass.data.get(DOMAIN, {}).get("store")
    if not store:
        connection.send_error(msg["id"], "store_unavailable", "HomeContext storage is not initialized")
        return

    saved = await store.async_save_floorplans(msg["floorplans"])
    connection.send_result(
        msg["id"],
        {
            "floorplans": saved,
            "floorplans_count": len(saved),
            "placed_devices_count": sum(len(f.get("devices", [])) for f in saved),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/get_relations",
    }
)
@websocket_api.async_response
async def ws_get_relations(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return entity references for automations, scripts, scenes, and dashboard views."""
    config_dir = Path(hass.config.config_dir)
    relations = await hass.async_add_executor_job(_collect_yaml_relations, config_dir)

    # Remap YAML slugs to live HA entity_ids using friendly_name / unique_id where available
    entity_reg = er.async_get(hass)
    by_unique: dict[str, str] = {}
    by_name: dict[str, str] = {}
    for st in hass.states.async_all():
        domain = st.entity_id.split(".", 1)[0]
        if domain not in ("automation", "script", "scene"):
            continue
        reg = entity_reg.async_get(st.entity_id)
        if reg and reg.unique_id:
            by_unique[f"{domain}:{reg.unique_id}"] = st.entity_id
        fname = str(st.attributes.get("friendly_name") or "").strip()
        if fname:
            by_name[f"{domain}:{fname}"] = st.entity_id

    normalized: dict[str, dict[str, Any]] = {}
    for raw_key, info in relations.items():
        domain = raw_key.split(".", 1)[0]
        resolved_key = (
            by_unique.get(f"{domain}:{info.get('match_id', '')}")
            or by_name.get(f"{domain}:{info.get('name', '')}")
            or raw_key
        )
        normalized[resolved_key] = {
            "name": info["name"],
            "source": info["source"],
            "refs": info["refs"],
        }

    # Add Lovelace dashboard views
    lovelace_data = hass.data.get("lovelace")
    if lovelace_data and hasattr(lovelace_data, "dashboards"):
        for url_path, dashboard in lovelace_data.dashboards.items():
            dash_key = url_path or "lovelace"
            dash_title = dash_key
            if getattr(dashboard, "config", None) and isinstance(dashboard.config, dict):
                dash_title = dashboard.config.get("title") or dash_key
            try:
                config = await dashboard.async_load(False)
                if isinstance(config, dict):
                    for idx, view in enumerate(config.get("views", [])):
                        if not isinstance(view, dict):
                            continue
                        vpath = str(view.get("path") or idx)
                        vtitle = str(view.get("title") or f"View {idx + 1}")
                        normalized[f"dashboard:{dash_key}:{vpath}"] = {
                            "name": f"{dash_title} / {vtitle}",
                            "source": "dashboards",
                            "refs": _extract_entity_refs(view),
                        }
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Skipping relations for dashboard %s: %s", dash_key, err)

    connection.send_result(msg["id"], {"items": normalized})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/get_automation_trace",
        vol.Required("entity_id"): str,
    }
)
@websocket_api.async_response
async def ws_get_automation_trace(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Safely return a compact summary of the latest automation trace or last_triggered."""
    entity_id: str = msg["entity_id"]
    state = hass.states.get(entity_id)
    last_triggered = (
        str(state.attributes.get("last_triggered") or "") if state else ""
    )

    summary: dict[str, Any] = {
        "entity_id": entity_id,
        "found": False,
        "timestamp": last_triggered or None,
        "state": None,
        "trigger": None,
        "step": None,
        "error": None,
    }

    try:
        trace_data = hass.data.get("trace")
        if trace_data is not None and hasattr(trace_data, "async_list_traces"):
            entity_reg = er.async_get(hass)
            reg_entry = entity_reg.async_get(entity_id)
            item_id = (
                reg_entry.unique_id
                if reg_entry and reg_entry.unique_id
                else entity_id.split(".", 1)[-1]
            )
            traces = trace_data.async_list_traces("automation", item_id) or []
            if traces:
                latest = sorted(
                    traces,
                    key=lambda t: str(t.get("timestamp", {}).get("start", "")),
                    reverse=True,
                )[0]
                summary["found"] = True
                summary["timestamp"] = str(
                    latest.get("timestamp", {}).get("start") or last_triggered or ""
                ) or None
                summary["state"] = str(latest.get("state") or "") or None
                summary["trigger"] = str(latest.get("trigger") or "") or None
                summary["error"] = str(latest.get("error") or "") or None
    except Exception as err:  # noqa: BLE001
        _LOGGER.debug("Could not read trace for %s: %s", entity_id, err)

    connection.send_result(msg["id"], summary)

