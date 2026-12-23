"""Unit tests for HomeContext backend helpers (storage & WebSocket logic)."""

from __future__ import annotations

import importlib
import sys
import tempfile
import types
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))


def _install_ha_stubs() -> None:
    """Install lightweight Home Assistant / voluptuous stubs when running outside HA."""
    if "homeassistant" not in sys.modules:
        ha = types.ModuleType("homeassistant")
        ha_core = types.ModuleType("homeassistant.core")
        ha_core.HomeAssistant = object
        ha_core.callback = lambda fn: fn

        ha_helpers = types.ModuleType("homeassistant.helpers")
        ha_storage = types.ModuleType("homeassistant.helpers.storage")

        class _MockStore:
            def __init__(self, hass, version, key) -> None:  # noqa: D401
                self.hass = hass
                self.version = version
                self.key = key

            @classmethod
            def __class_getitem__(cls, _item):
                return cls

            async def async_load(self):
                return None

            async def async_save(self, _data):
                return None

        ha_storage.Store = _MockStore
        ha_area = types.ModuleType("homeassistant.helpers.area_registry")
        ha_device = types.ModuleType("homeassistant.helpers.device_registry")
        ha_entity = types.ModuleType("homeassistant.helpers.entity_registry")

        ha_components = types.ModuleType("homeassistant.components")
        ha_ws = types.ModuleType("homeassistant.components.websocket_api")
        ha_ws.ActiveConnection = object
        ha_ws.websocket_command = lambda _schema: (lambda fn: fn)
        ha_ws.async_response = lambda fn: fn
        ha_ws.async_register_command = lambda _hass, _cmd: None

        ha_frontend = types.ModuleType("homeassistant.components.frontend")
        ha_frontend.async_register_built_in_panel = lambda *_a, **_kw: None
        ha_frontend.async_remove_panel = lambda *_a, **_kw: None

        ha_http = types.ModuleType("homeassistant.components.http")
        ha_http.StaticPathConfig = lambda *_a, **_kw: None

        ha_cfg = types.ModuleType("homeassistant.config_entries")
        ha_cfg.ConfigEntry = object

        ha_components.frontend = ha_frontend
        ha_components.http = ha_http
        ha_components.websocket_api = ha_ws

        sys.modules["homeassistant"] = ha
        sys.modules["homeassistant.core"] = ha_core
        sys.modules["homeassistant.config_entries"] = ha_cfg
        sys.modules["homeassistant.helpers"] = ha_helpers
        sys.modules["homeassistant.helpers.storage"] = ha_storage
        sys.modules["homeassistant.helpers.area_registry"] = ha_area
        sys.modules["homeassistant.helpers.device_registry"] = ha_device
        sys.modules["homeassistant.helpers.entity_registry"] = ha_entity
        sys.modules["homeassistant.components"] = ha_components
        sys.modules["homeassistant.components.frontend"] = ha_frontend
        sys.modules["homeassistant.components.http"] = ha_http
        sys.modules["homeassistant.components.websocket_api"] = ha_ws

    if "voluptuous" not in sys.modules:
        vol = types.ModuleType("voluptuous")
        vol.Required = lambda key, **_kw: key
        vol.Optional = lambda key, **_kw: key
        vol.In = lambda choices: choices
        vol.All = lambda *args: args
        vol.Range = lambda **kw: kw
        sys.modules["voluptuous"] = vol

    if "yaml" not in sys.modules:
        yaml_mod = types.ModuleType("yaml")

        class _SafeLoader:
            @classmethod
            def add_constructor(cls, *_args, **_kwargs) -> None:
                return None

            @classmethod
            def add_multi_constructor(cls, *_args, **_kwargs) -> None:
                return None

        yaml_mod.SafeLoader = _SafeLoader
        yaml_mod.Loader = object
        yaml_mod.Node = object
        yaml_mod.ScalarNode = object
        yaml_mod.SequenceNode = object
        yaml_mod.MappingNode = object
        yaml_mod.load = lambda _s, **_kw: None
        yaml_mod.safe_dump = lambda data, **_kw: str(data)
        sys.modules["yaml"] = yaml_mod


_install_ha_stubs()

storage_mod = importlib.import_module("custom_components.homecontext.storage")
ws_mod = importlib.import_module("custom_components.homecontext.websocket_api")


class HomeContextBackendTests(unittest.TestCase):
    def test_sanitize_floorplans_preserves_units_snap_locks_and_meter_coords(self) -> None:
        raw = [
            {
                "id": "begane_grond",
                "name": "Begane grond",
                "order": 0,
                "front_edge": "bottom",
                "width_m": 12.5,
                "depth_m": 6.0,
                "unit": "cm",
                "snap_enabled": True,
                "snap_step_cm": 25,
                "rooms": [
                    {
                        "id": "r1",
                        "area_id": "woonkamer",
                        "area_name": "Woonkamer",
                        "zone_name": "",
                        "x": 5.5,
                        "y": 10,
                        "width": 50,
                        "height": 80,
                        "locked": True,
                        "floor_texture": "wood",
                        "points": [
                            {"x": 5.5, "y": 10},
                            {"x": 35, "y": 10},
                            {"x": 35, "y": 50},
                            {"x": 55.5, "y": 50},
                            {"x": 55.5, "y": 90},
                            {"x": 5.5, "y": 90},
                        ],
                    }
                ],
                "bg_image": "https://example.local/floor.png",
                "bg_opacity": 42,
                "bg_fit": "cover",
                "devices": [
                    {"entity_id": "light.woonkamer_plafond", "x": 40, "y": 50, "room_id": "r1"},
                    {"entity_id": "light.woonkamer_plafond", "x": 99, "y": 99, "room_id": "r1"},
                ],
                "openings": [
                    {"id": "op1", "kind": "door", "orientation": "v", "x": 55.5, "y": 25, "width": 11, "room_id": "r1"},
                    {"id": "op2", "kind": "invalid", "orientation": "diag", "x": -10, "y": 120, "width": 99, "room_id": None},
                ],
                "furniture": [
                    {"id": "f1", "kind": "sofa", "label": "Hoekbank", "x": 10, "y": 60, "width": 22, "height": 10, "rotation": 90, "room_id": "r1"},
                    {"id": "f2", "kind": "invalid_kind", "x": -5, "y": 110, "width": 120, "height": 1, "rotation": 45},
                ],
            }
        ]
        cleaned = storage_mod._sanitize_floorplans(raw)
        self.assertEqual(len(cleaned), 1)
        floor = cleaned[0]
        self.assertEqual(floor["width_m"], 12.5)
        self.assertEqual(floor["depth_m"], 6.0)
        self.assertEqual(floor["unit"], "cm")
        self.assertEqual(floor["snap_step_cm"], 25)
        self.assertTrue(floor["rooms"][0]["locked"])
        self.assertEqual(floor["rooms"][0]["floor_texture"], "wood")
        self.assertEqual(len(floor["rooms"][0]["points"]), 6)
        self.assertEqual(floor["bg_image"], "https://example.local/floor.png")
        self.assertEqual(floor["bg_opacity"], 42)
        self.assertEqual(floor["bg_fit"], "cover")
        self.assertEqual(len(floor["furniture"]), 2)
        self.assertEqual(floor["furniture"][0]["kind"], "sofa")
        self.assertEqual(floor["furniture"][0]["label"], "Hoekbank")
        self.assertEqual(floor["furniture"][0]["rotation"], 90)
        self.assertEqual(floor["furniture"][1]["kind"], "sofa")
        self.assertEqual(floor["furniture"][1]["x"], 0.0)
        self.assertEqual(floor["furniture"][1]["y"], 96.0)
        self.assertEqual(floor["furniture"][1]["width"], 80.0)
        self.assertEqual(floor["furniture"][1]["height"], 2.0)
        self.assertEqual(floor["furniture"][1]["rotation"], 0)
        # Duplicate entity placement is deduplicated cleanly
        self.assertEqual(len(floor["devices"]), 1)
        self.assertEqual(len(floor["openings"]), 2)
        self.assertEqual(floor["openings"][0]["kind"], "door")
        self.assertEqual(floor["openings"][0]["orientation"], "v")
        self.assertEqual(floor["openings"][1]["kind"], "door")
        self.assertEqual(floor["openings"][1]["orientation"], "h")
        self.assertEqual(floor["openings"][1]["x"], 0.0)
        self.assertEqual(floor["openings"][1]["y"], 100.0)
        self.assertEqual(floor["openings"][1]["width"], 40.0)

        store = storage_mod.HomeContextStore(None)
        store._data["floorplans"] = cleaned
        spatial_map = store.get_device_spatial_map()
        loc = spatial_map["light.woonkamer_plafond"]
        self.assertEqual(loc["floor_width_m"], 12.5)
        self.assertEqual(loc["floor_depth_m"], 6.0)
        self.assertEqual(loc["x_m"], 5.0)
        self.assertEqual(loc["y_m"], 3.0)

    def test_mask_sensitive_value_redacts_ips_and_secrets(self) -> None:
        masked = ws_mod._mask_sensitive_value(
            "root",
            {
                "latitude": 52.37,
                "token": "super_secret",
                "host_url": "http://192.168.1.40:8123",
                "brightness": 180,
            },
        )
        self.assertEqual(masked["latitude"], "[REDACTED]")
        self.assertEqual(masked["token"], "[REDACTED]")
        self.assertEqual(masked["host_url"], "http://[REDACTED_IP]:8123")
        self.assertEqual(masked["brightness"], 180)

    def test_is_noise_entity_identifies_diagnostic_and_update_entities(self) -> None:
        self.assertTrue(ws_mod._is_noise_entity("update.core_update", None))
        self.assertTrue(ws_mod._is_noise_entity("sensor.hal_linkquality", "diagnostic"))
        self.assertFalse(ws_mod._is_noise_entity("light.woonkamer_plafond", None))

    def test_extract_dict_entries_handles_split_yaml_packages_and_lists(self) -> None:
        pkg = {
            "automation lighting": [
                {"id": "hall_on", "alias": "Hal aan bij beweging"}
            ]
        }
        entries = ws_mod._extract_dict_entries(pkg, "automation")
        self.assertEqual(len(entries), 1)
        self.assertEqual(entries[0]["id"], "hall_on")

        single_file = {"alias": "Nachtlamp uit", "trigger": [], "action": []}
        single_entries = ws_mod._extract_dict_entries(single_file, "automation")
        self.assertEqual(len(single_entries), 1)

    def test_extract_entity_refs_collects_unique_ha_entities(self) -> None:
        sample = {
            "alias": "Avond",
            "trigger": [{"entity_id": "binary_sensor.hal_beweging"}],
            "action": [
                {"service": "scene.turn_on", "target": {"entity_id": ["scene.filmavond", "light.woonkamer_plafond"]}},
                {"note": "Herhaal light.woonkamer_plafond en negeer foo.bar"},
            ],
        }
        refs = ws_mod._extract_entity_refs(sample)
        self.assertEqual(
            refs,
            ["binary_sensor.hal_beweging", "light.woonkamer_plafond", "scene.filmavond"],
        )

    def test_update_settings_normalizes_ignored_entity_ids(self) -> None:
        import asyncio

        store = storage_mod.HomeContextStore(None)
        updated = asyncio.run(
            store.async_update_settings(
                {
                    "ignored_entity_ids": [
                        " scene.tuya_oud ",
                        "automation.oud",
                        "scene.tuya_oud",
                        "",
                        "   ",
                    ]
                }
            )
        )
        self.assertEqual(
            updated["ignored_entity_ids"],
            ["automation.oud", "scene.tuya_oud"],
        )


if __name__ == "__main__":
    unittest.main()
