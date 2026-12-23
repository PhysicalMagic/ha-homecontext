"""Persistent storage helper for HomeContext.

Stores AI-generated descriptions (Module C), management/filter preferences
(Module E), and 2D floorplan layouts with physical scale & locks (Module D).
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import STORAGE_KEY, STORAGE_VERSION


DEFAULT_STORAGE_DATA: dict[str, Any] = {
    "descriptions": {},
    "floorplans": [],
    "settings": {
        "custom_cards": [],
        "ignored_entity_ids": [],
        "hide_diagnostic_entities": True,
        "mask_sensitive_attributes": True,
        "include_enriched_descriptions": True,
    },
}


def _clamp_coord(value: Any, min_val: float = 0.0, max_val: float = 100.0) -> float:
    """Clamp numeric coordinate into normalized 0-100 range with 2-decimal precision."""
    try:
        num = float(value)
    except (TypeError, ValueError):
        return round(float(min_val), 2)
    return round(max(min_val, min(max_val, num)), 2)


def _clamp_floor_dim(
    value: Any, default: float = 10.0, min_val: float = 2.0, max_val: float = 50.0
) -> float:
    """Clamp physical floor width/depth in meters."""
    try:
        num = float(value)
    except (TypeError, ValueError):
        return default
    return round(max(min_val, min(max_val, num)), 2)


def _describe_relative_position(x: float, y: float, front_edge: str) -> str:
    """Return a concise Dutch orientation description based on X/Y and front edge."""
    horiz = "links" if x < 34 else ("rechts" if x > 66 else "midden")
    vert = "boven" if y < 34 else ("onder" if y > 66 else "midden")

    if front_edge == "bottom":
        depth = "voorzijde (raamkant)" if y > 66 else ("achterzijde" if y < 34 else "midden")
        return f"{horiz}-{depth}" if horiz != "midden" else depth
    if front_edge == "top":
        depth = "voorzijde (raamkant)" if y < 34 else ("achterzijde" if y > 66 else "midden")
        return f"{horiz}-{depth}" if horiz != "midden" else depth
    if front_edge == "left":
        depth = "voorzijde (raamkant)" if x < 34 else ("achterzijde" if x > 66 else "midden")
        return f"{depth}-{vert}" if vert != "midden" else depth
    if front_edge == "right":
        depth = "voorzijde (raamkant)" if x > 66 else ("achterzijde" if x < 34 else "midden")
        return f"{depth}-{vert}" if vert != "midden" else depth

    if horiz == "midden" and vert == "midden":
        return "centraal"
    return f"{horiz}-{vert}"


def _sanitize_floorplans(raw_floorplans: Any) -> list[dict[str, Any]]:
    """Validate and normalize 2D floorplan data stored in .storage."""
    if not isinstance(raw_floorplans, list):
        return []

    cleaned_floors: list[dict[str, Any]] = []
    for idx, raw_floor in enumerate(raw_floorplans):
        if not isinstance(raw_floor, dict):
            continue
        floor_id = str(raw_floor.get("id") or f"floor_{idx + 1}").strip()
        floor_name = str(raw_floor.get("name") or f"Verdieping {idx + 1}").strip()
        if not floor_id or not floor_name:
            continue

        front_edge = str(raw_floor.get("front_edge") or "bottom").strip().lower()
        if front_edge not in ("top", "right", "bottom", "left"):
            front_edge = "bottom"

        width_m = _clamp_floor_dim(raw_floor.get("width_m", 10.0), default=10.0)
        depth_m = _clamp_floor_dim(raw_floor.get("depth_m", 8.0), default=8.0)
        unit = "cm" if str(raw_floor.get("unit", "m")).strip().lower() == "cm" else "m"
        snap_enabled = bool(raw_floor.get("snap_enabled", True))
        try:
            snap_step_cm = int(raw_floor.get("snap_step_cm", 25))
            if snap_step_cm <= 0:
                snap_step_cm = 25
        except (TypeError, ValueError):
            snap_step_cm = 25

        cleaned_rooms: list[dict[str, Any]] = []
        raw_rooms = raw_floor.get("rooms", [])
        if isinstance(raw_rooms, list):
            for r_idx, raw_room in enumerate(raw_rooms):
                if not isinstance(raw_room, dict):
                    continue
                room_id = str(raw_room.get("id") or f"{floor_id}_room_{r_idx + 1}").strip()
                x = _clamp_coord(raw_room.get("x", 10), 0.0, 94.0)
                y = _clamp_coord(raw_room.get("y", 10), 0.0, 94.0)
                width = _clamp_coord(raw_room.get("width", 30), 6.0, 100.0 - x)
                height = _clamp_coord(raw_room.get("height", 30), 6.0, 100.0 - y)
                area_id = raw_room.get("area_id")
                area_name = raw_room.get("area_name")
                zone_name = raw_room.get("zone_name")
                color = str(raw_room.get("color") or "#0284c7").strip()
                room_entry: dict[str, Any] = {
                    "id": room_id,
                    "area_id": str(area_id).strip() if area_id else None,
                    "area_name": str(area_name).strip() if area_name else None,
                    "zone_name": str(zone_name).strip() if zone_name else "",
                    "x": x,
                    "y": y,
                    "width": width,
                    "height": height,
                    "color": color,
                    "locked": bool(raw_room.get("locked", False)),
                }
                raw_points = raw_room.get("points")
                if isinstance(raw_points, list) and len(raw_points) >= 3:
                    clean_points: list[dict[str, float]] = []
                    for pt in raw_points[:32]:
                        if isinstance(pt, dict) and "x" in pt and "y" in pt:
                            clean_points.append(
                                {
                                    "x": _clamp_coord(pt.get("x"), 0.0, 100.0),
                                    "y": _clamp_coord(pt.get("y"), 0.0, 100.0),
                                }
                            )
                    if len(clean_points) >= 3:
                        room_entry["points"] = clean_points
                raw_tex = str(raw_room.get("floor_texture") or "").strip().lower()
                if raw_tex in {"wood", "tile", "carpet", "grass"}:
                    room_entry["floor_texture"] = raw_tex
                cleaned_rooms.append(room_entry)

        cleaned_devices: list[dict[str, Any]] = []
        seen_entities: set[str] = set()
        raw_devices = raw_floor.get("devices", [])
        if isinstance(raw_devices, list):
            for raw_dev in raw_devices:
                if not isinstance(raw_dev, dict):
                    continue
                entity_id = str(raw_dev.get("entity_id") or "").strip()
                if not entity_id or entity_id in seen_entities:
                    continue
                seen_entities.add(entity_id)
                dx = _clamp_coord(raw_dev.get("x", 50), 0.0, 100.0)
                dy = _clamp_coord(raw_dev.get("y", 50), 0.0, 100.0)
                room_id = raw_dev.get("room_id")
                cleaned_devices.append(
                    {
                        "entity_id": entity_id,
                        "x": dx,
                        "y": dy,
                        "room_id": str(room_id).strip() if room_id else None,
                    }
                )

        cleaned_openings: list[dict[str, Any]] = []
        raw_openings = raw_floor.get("openings", [])
        if isinstance(raw_openings, list):
            for o_idx, raw_op in enumerate(raw_openings):
                if not isinstance(raw_op, dict):
                    continue
                kind = str(raw_op.get("kind") or "door").strip().lower()
                if kind not in {"door", "window"}:
                    kind = "door"
                orientation = str(raw_op.get("orientation") or "h").strip().lower()
                if orientation not in {"h", "v"}:
                    orientation = "h"
                op_id = str(raw_op.get("id") or f"{floor_id}_open_{o_idx + 1}").strip()
                ox = _clamp_coord(raw_op.get("x", 10), 0.0, 100.0)
                oy = _clamp_coord(raw_op.get("y", 10), 0.0, 100.0)
                owidth = _clamp_coord(raw_op.get("width", 10), 4.0, 40.0)
                op_room_id = raw_op.get("room_id")
                op_label = raw_op.get("label")
                entry: dict[str, Any] = {
                    "id": op_id,
                    "kind": kind,
                    "orientation": orientation,
                    "x": ox,
                    "y": oy,
                    "width": owidth,
                    "room_id": str(op_room_id).strip() if op_room_id else None,
                }
                if isinstance(op_label, str) and op_label.strip():
                    entry["label"] = op_label.strip()
                cleaned_openings.append(entry)

        raw_bg_image = raw_floor.get("bg_image")
        bg_image = ""
        if isinstance(raw_bg_image, str):
            stripped_bg = raw_bg_image.strip()
            # Accept safe data URLs (image/*) or http(s)/relative paths up to ~2.5MB
            if stripped_bg and len(stripped_bg) <= 2_500_000 and (
                stripped_bg.startswith("data:image/")
                or stripped_bg.startswith("http://")
                or stripped_bg.startswith("https://")
                or stripped_bg.startswith("/")
            ):
                bg_image = stripped_bg
        try:
            bg_opacity = int(round(float(raw_floor.get("bg_opacity", 35))))
        except (TypeError, ValueError):
            bg_opacity = 35
        bg_opacity = max(0, min(100, bg_opacity))
        bg_fit = str(raw_floor.get("bg_fit") or "contain").strip().lower()
        if bg_fit not in {"contain", "cover"}:
            bg_fit = "contain"

        cleaned_furniture: list[dict[str, Any]] = []
        raw_furniture = raw_floor.get("furniture", [])
        valid_furn_kinds = {"sofa", "bed", "table", "desk", "tv", "kitchen", "plant"}
        if isinstance(raw_furniture, list):
            for f_idx, raw_f in enumerate(raw_furniture[:60]):
                if not isinstance(raw_f, dict):
                    continue
                f_kind = str(raw_f.get("kind") or "sofa").strip().lower()
                if f_kind not in valid_furn_kinds:
                    f_kind = "sofa"
                f_id = str(raw_f.get("id") or f"{floor_id}_furn_{f_idx + 1}").strip()
                fx = _clamp_coord(raw_f.get("x", 20), 0.0, 96.0)
                fy = _clamp_coord(raw_f.get("y", 20), 0.0, 96.0)
                fw = _clamp_coord(raw_f.get("width", 14), 2.0, 80.0)
                fh = _clamp_coord(raw_f.get("height", 8), 2.0, 80.0)
                try:
                    rot = int(raw_f.get("rotation", 0))
                except (TypeError, ValueError):
                    rot = 0
                if rot not in {0, 90, 180, 270}:
                    rot = 0
                f_room_id = raw_f.get("room_id")
                f_entry: dict[str, Any] = {
                    "id": f_id,
                    "kind": f_kind,
                    "x": fx,
                    "y": fy,
                    "width": fw,
                    "height": fh,
                    "rotation": rot,
                    "room_id": str(f_room_id).strip() if f_room_id else None,
                }
                f_label = raw_f.get("label")
                if isinstance(f_label, str) and f_label.strip():
                    f_entry["label"] = f_label.strip()[:40]
                cleaned_furniture.append(f_entry)

        floor_entry: dict[str, Any] = {
            "id": floor_id,
            "name": floor_name,
            "order": int(raw_floor.get("order", idx)),
            "front_edge": front_edge,
            "width_m": width_m,
            "depth_m": depth_m,
            "unit": unit,
            "snap_enabled": snap_enabled,
            "snap_step_cm": snap_step_cm,
            "rooms": cleaned_rooms,
            "devices": cleaned_devices,
            "openings": cleaned_openings,
            "bg_opacity": bg_opacity,
            "bg_fit": bg_fit,
        }
        if cleaned_furniture:
            floor_entry["furniture"] = cleaned_furniture
        if bg_image:
            floor_entry["bg_image"] = bg_image
        cleaned_floors.append(floor_entry)

    return cleaned_floors


class HomeContextStore:
    """Wrapper around Home Assistant's .storage JSON store."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, STORAGE_KEY
        )
        self._data: dict[str, Any] = deepcopy(DEFAULT_STORAGE_DATA)

    async def async_load(self) -> dict[str, Any]:
        """Load persisted data or return defaults."""
        stored = await self._store.async_load()
        if isinstance(stored, dict):
            raw_descriptions = stored.get("descriptions", {})
            clean_descriptions = (
                {
                    str(k): str(v)
                    for k, v in raw_descriptions.items()
                    if isinstance(k, str) and isinstance(v, str) and v.strip()
                }
                if isinstance(raw_descriptions, dict)
                else {}
            )
            self._data = {
                "descriptions": clean_descriptions,
                "floorplans": _sanitize_floorplans(stored.get("floorplans", [])),
                "settings": {
                    **DEFAULT_STORAGE_DATA["settings"],
                    **(
                        stored.get("settings", {})
                        if isinstance(stored.get("settings"), dict)
                        else {}
                    ),
                },
            }
        return self._data

    async def async_save(self) -> None:
        """Persist current store state."""
        await self._store.async_save(self._data)

    async def async_save_descriptions(
        self, descriptions: dict[str, str], merge: bool = True
    ) -> dict[str, str]:
        """Validate, store, and persist entity/automation/script/scene descriptions."""
        cleaned = {
            item_id.strip(): desc.strip()
            for item_id, desc in descriptions.items()
            if isinstance(item_id, str)
            and isinstance(desc, str)
            and item_id.strip()
            and desc.strip()
        }
        if merge:
            self._data["descriptions"] = {
                **self._data.get("descriptions", {}),
                **cleaned,
            }
        else:
            self._data["descriptions"] = cleaned
        await self.async_save()
        return self._data["descriptions"]

    async def async_delete_description(self, item_id: str) -> dict[str, str]:
        """Remove a single description from .storage."""
        descriptions = dict(self._data.get("descriptions", {}))
        if item_id in descriptions:
            descriptions.pop(item_id)
            self._data["descriptions"] = descriptions
            await self.async_save()
        return self._data["descriptions"]

    async def async_save_floorplans(
        self, floorplans: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Validate, store, and persist Module D 2D floorplans."""
        self._data["floorplans"] = _sanitize_floorplans(floorplans)
        await self.async_save()
        return self._data["floorplans"]

    def get_device_spatial_map(self) -> dict[str, dict[str, Any]]:
        """Build a lookup map from entity_id to its 2D floorplan placement."""
        spatial_map: dict[str, dict[str, Any]] = {}
        for floor in self._data.get("floorplans", []):
            width_m = _clamp_floor_dim(floor.get("width_m", 10.0), default=10.0)
            depth_m = _clamp_floor_dim(floor.get("depth_m", 8.0), default=8.0)
            rooms_by_id = {room["id"]: room for room in floor.get("rooms", [])}
            front_edge = floor.get("front_edge", "bottom")
            for dev in floor.get("devices", []):
                entity_id = dev.get("entity_id")
                if not entity_id:
                    continue
                x = _clamp_coord(dev.get("x", 50), 0.0, 100.0)
                y = _clamp_coord(dev.get("y", 50), 0.0, 100.0)
                room = rooms_by_id.get(dev.get("room_id"))
                if not room:
                    for candidate in floor.get("rooms", []):
                        if (
                            candidate["x"] <= x <= candidate["x"] + candidate["width"]
                            and candidate["y"] <= y <= candidate["y"] + candidate["height"]
                        ):
                            room = candidate
                            break
                spatial_map[entity_id] = {
                    "floor_id": floor["id"],
                    "floor_name": floor["name"],
                    "front_edge": front_edge,
                    "floor_width_m": width_m,
                    "floor_depth_m": depth_m,
                    "room_id": room["id"] if room else None,
                    "area_id": room.get("area_id") if room else None,
                    "area_name": room.get("area_name") if room else None,
                    "zone_name": (room.get("zone_name") or None) if room else None,
                    "x": x,
                    "y": y,
                    "x_m": round((x / 100.0) * width_m, 2),
                    "y_m": round((y / 100.0) * depth_m, 2),
                    "position_label": _describe_relative_position(x, y, front_edge),
                }
        return spatial_map

    async def async_update_settings(
        self, patch: dict[str, Any]
    ) -> dict[str, Any]:
        """Update and persist Module E settings (custom cards, privacy, filters)."""
        current = dict(self._data.get("settings", DEFAULT_STORAGE_DATA["settings"]))
        if "custom_cards" in patch and isinstance(patch["custom_cards"], list):
            seen: set[str] = set()
            cards: list[str] = []
            for card in patch["custom_cards"]:
                name = str(card).strip()
                if name and name.lower() not in seen:
                    seen.add(name.lower())
                    cards.append(name)
            current["custom_cards"] = cards

        if "ignored_entity_ids" in patch and isinstance(patch["ignored_entity_ids"], list):
            seen_ignored: set[str] = set()
            ignored: list[str] = []
            for item_id in patch["ignored_entity_ids"]:
                eid = str(item_id).strip()
                if eid and eid not in seen_ignored:
                    seen_ignored.add(eid)
                    ignored.append(eid)
            current["ignored_entity_ids"] = sorted(ignored)

        for bool_key in (
            "hide_diagnostic_entities",
            "mask_sensitive_attributes",
            "include_enriched_descriptions",
        ):
            if bool_key in patch and isinstance(patch[bool_key], bool):
                current[bool_key] = patch[bool_key]

        self._data["settings"] = current
        await self.async_save()
        return self._data["settings"]

    @property
    def data(self) -> dict[str, Any]:
        """Return in-memory store data."""
        return self._data
