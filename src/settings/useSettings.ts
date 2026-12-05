import { useState, useEffect, useCallback } from "react";
import { parseCcLayout, parsePanelOrder, type CcLayout, type PanelId } from "../panelOrder";
import { invoke } from "@tauri-apps/api/core";
import { listen, emit } from "@tauri-apps/api/event";
import { getVersion } from "@tauri-apps/api/app";
import type { UpdateCheckResult } from "../updater";
import { useSettingsSync } from "../hooks/useSettingsSync";
import { hexToHsl, DEFAULT_ACCENT_COLOR, STYLE_OPACITY, type ThemePreset } from "../theme";
import { DEFAULT_DUAL_CLOCK_ZONE } from "../dualClock";
import { parseNotchDateFormat, parseNotchDatePosition, type NotchDateFormat, type NotchDatePosition } from "../notchDate";
import type { WidgetConfig, MonitorInfo, MonitorMode } from "./types";

function saveSetting(key: string, value: string) {
  localStorage.setItem(key, value);
  invoke("save_setting", { key, value }).catch(console.error);
}

function readBool(val: string | null): boolean {
  return val === "true";
}

export const DOCK_MENU_IDS = ["calendar", "settings", "taskmgr", "restart", "clearicons", "quit"];

function parseMenuItems(val: unknown): string[] {
  try {
    const parsed = typeof val === "string" ? JSON.parse(val) : val;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => DOCK_MENU_IDS.includes(id)) : DOCK_MENU_IDS;
  } catch {
    return DOCK_MENU_IDS;
  }
}

export interface HiddenDockApp { id: string; name: string }

function parseHiddenApps(val: unknown): HiddenDockApp[] {
  try {
    const parsed = typeof val === "string" ? JSON.parse(val) : val;
    return Array.isArray(parsed)
      ? parsed.filter((h): h is HiddenDockApp => !!h && typeof h.id === "string" && typeof h.name === "string")
      : [];
  } catch {
    return [];
  }
}

function parseDrives(val: string | null): string[] {
  try {
    const parsed = JSON.parse(val ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((d): d is string => typeof d === "string") : [];
  } catch {
    return [];
  }
}

export function useSettings() {
  const [autostart, setAutostart] = useState(false);
  const [weatherEnabled, setWeatherEnabled] = useState(true);
  const [calendarEnabled, setCalendarEnabled] = useState(true);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timerSoundEnabled, setTimerSoundEnabled] = useState(true);
  const [notchTimerProgress, setNotchTimerProgress] = useState(
    () => localStorage.getItem("doruk-notch-timer-progress") !== "false"
  );
  const [stopwatchEnabled, setStopwatchEnabled] = useState(true);
  const [dualClockEnabled, setDualClockEnabled] = useState(
    () => localStorage.getItem("doruk-dual-clock-enabled") === "true"
  );
  const [dateEnabled, setDateEnabled] = useState(
    () => localStorage.getItem("doruk-notch-date-enabled") === "true"
  );
  const [dateFormat, setDateFormat] = useState<NotchDateFormat>(
    () => parseNotchDateFormat(localStorage.getItem("doruk-notch-date-format"))
  );
  const [datePosition, setDatePosition] = useState<NotchDatePosition>(
    () => parseNotchDatePosition(localStorage.getItem("doruk-notch-date-position"))
  );
  const [dualClockZone, setDualClockZone] = useState(
    () => localStorage.getItem("doruk-dual-clock-zone") || DEFAULT_DUAL_CLOCK_ZONE
  );
  const [dualClockLabel, setDualClockLabel] = useState(
    () => localStorage.getItem("doruk-dual-clock-label") || DEFAULT_DUAL_CLOCK_ZONE
  );
  const [musicModeEnabled, setMusicModeEnabled] = useState(true);
  const [musicCompactNotch, setMusicCompactNotch] = useState(true);
  const [notchScrollVolume, setNotchScrollVolume] = useState(
    () => localStorage.getItem("doruk-notch-scroll-volume") === "true"
  );
  const [rememberMode, setRememberMode] = useState(
    () => localStorage.getItem("doruk-notch-remember-mode") === "true"
  );
  const [shelfPersist, setShelfPersist] = useState(
    () => localStorage.getItem("doruk-shelf-persist") === "true"
  );
  const [volumeOverlayEnabled, setVolumeOverlayEnabled] = useState(true);
  const [volumeEdgeEnabled, setVolumeEdgeEnabled] = useState(
    () => localStorage.getItem("doruk-volume-edge-enabled") !== "false"
  );
  const [brightnessOverlayEnabled, setBrightnessOverlayEnabled] = useState(
    () => localStorage.getItem("doruk-brightness-overlay-enabled") !== "false"
  );
  const [brightnessEdgeEnabled, setBrightnessEdgeEnabled] = useState(
    () => localStorage.getItem("doruk-brightness-edge-enabled") !== "false"
  );
  const [mediaAmbienceEnabled, setMediaAmbienceEnabled] = useState(true);
  const [mediaCompactGlowEnabled, setMediaCompactGlowEnabled] = useState(true);
  const [mediaArtworkThemeEnabled, setMediaArtworkThemeEnabled] = useState(
    () => localStorage.getItem("doruk-media-artwork-theme") === "true"
  );
  const [mediaLayout, setMediaLayout] = useState<"classic" | "compact">(
    () => (localStorage.getItem("doruk-media-layout") as "classic" | "compact") || "classic"
  );
  const [cornersEnabled, setCornersEnabled] = useState(
    () => localStorage.getItem("doruk-corners-enabled") === "true"
  );
  const [showUpdateIndicator, setShowUpdateIndicator] = useState(
    () => localStorage.getItem("doruk-show-update-indicator") !== "false"
  );
  const [timeFormat24h, setTimeFormat24h] = useState(
    () => localStorage.getItem("doruk-time-format-24h") !== "false"
  );
  const [legacyMode, setLegacyMode] = useState(
    () => localStorage.getItem("doruk-legacy-mode") === "true"
  );
  const [ramSaver, setRamSaver] = useState(
    () => localStorage.getItem("doruk-ram-saver") === "true"
  );
  const [ramUltra, setRamUltra] = useState(
    () => localStorage.getItem("doruk-ram-ultra") === "true"
  );
  const [tempUnitFahrenheit, setTempUnitFahrenheit] = useState(false);
  const [cityName, setCityName] = useState("");
  const [cityQuery, setCityQuery] = useState("");
  const [citySearchResults, setCitySearchResults] = useState<
    Array<{ name: string; country: string; latitude: number; longitude: number }>
  >([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [statusWidgets, setStatusWidgets] = useState<WidgetConfig>({
    left: ["weather"],
    right: ["battery"],
  });
  const [dockEnabled, setDockEnabled] = useState(true);
  const [dockPreviewEnabled, setDockPreviewEnabled] = useState(true);
  const [dockAttentionEnabled, setDockAttentionEnabled] = useState(true);
  const [dockConsoleWindows, setDockConsoleWindows] = useState(() => localStorage.getItem("doruk-dock-console-windows") === "true");
  const [dockSearchEnabled, setDockSearchEnabled] = useState(true);
  const [dockSearchProvider, setDockSearchProvider] = useState(
    () => localStorage.getItem("doruk-dock-search-provider") || "windows"
  );
  const [dockSearchShortcut, setDockSearchShortcut] = useState(
    () => localStorage.getItem("doruk-dock-search-shortcut") || ""
  );
  const [dockCalendarEnabled, setDockCalendarEnabled] = useState(true);
  const [dockTray, setDockTray] = useState(
    () => localStorage.getItem("doruk-dock-tray-enabled") !== "false"
  );
  const [dockShowDesktop, setDockShowDesktop] = useState(
    () => localStorage.getItem("doruk-dock-show-desktop-corner") === "true"
  );
  const [panelControlCenter, setPanelControlCenter] = useState(
    () => localStorage.getItem("doruk-panel-control-center-enabled") !== "false"
  );
  const [panelOrder, setPanelOrder] = useState<PanelId[] | null>(
    () => parsePanelOrder(localStorage.getItem("doruk-panel-order"))
  );
  const [ccLayout, setCcLayout] = useState<CcLayout>(
    () => parseCcLayout(localStorage.getItem("doruk-cc-layout"))
  );
  const [panelStatus, setPanelStatus] = useState(
    () => localStorage.getItem("doruk-panel-status-enabled") !== "false"
  );
  const [panelShelf, setPanelShelf] = useState(
    () => localStorage.getItem("doruk-panel-shelf-enabled") !== "false"
  );
  const [dockTaskView, setDockTaskView] = useState(
    () => localStorage.getItem("doruk-dock-taskview-enabled") === "true"
  );
  const [dockRecycle, setDockRecycle] = useState(
    () => localStorage.getItem("doruk-dock-recycle-enabled") === "true"
  );
  const [dockMenuItems, setDockMenuItems] = useState<string[]>(() => parseMenuItems(localStorage.getItem("doruk-dock-menu-items")));
  const [dockIndicator, setDockIndicator] = useState(() => localStorage.getItem("doruk-dock-indicator") ?? "bar");
  const [panelScrollDirection, setPanelScrollDirection] = useState(() => localStorage.getItem("doruk-notch-scroll-direction") ?? "down");
  const [weekStart, setWeekStart] = useState(() => localStorage.getItem("doruk-week-start") ?? "auto");
  const [dockDrives, setDockDrives] = useState<string[]>(() => parseDrives(localStorage.getItem("doruk-dock-drives")));
  const [hiddenDockApps, setHiddenDockApps] = useState<HiddenDockApp[]>(() => parseHiddenApps(localStorage.getItem("doruk-dock-hidden-apps")));
  const [dockIconOnly, setDockIconOnly] = useState(
    () => localStorage.getItem("doruk-dock-icon-only") === "true"
  );
  const [startIcon, setStartIcon] = useState(
    () => localStorage.getItem("doruk-start-icon") || "default"
  );
  const [notchEnabled, setNotchEnabled] = useState(
    () => localStorage.getItem("doruk-notch-enabled") !== "false"
  );
  const [dockAdaptive, setDockAdaptive] = useState(
    () => localStorage.getItem("doruk-dock-adaptive") === "true"
  );
  const [dockFloatGap, setDockFloatGap] = useState(
    () => localStorage.getItem("doruk-dock-float-gap") ?? "0"
  );
  const [dockWinNumberEnabled, setDockWinNumberEnabled] = useState(
    () => localStorage.getItem("doruk-dock-win-number-enabled") !== "false"
  );
  const [dockMixedReorder, setDockMixedReorder] = useState(
    () => localStorage.getItem("doruk-dock-mixed-reorder") === "true"
  );
  const [dockMode, setDockMode] = useState(() => {
    const raw = localStorage.getItem("doruk-dock-mode") || "smart";
    return raw === "auto-hide" ? "smart" : raw;
  });
  const [notchMode, setNotchMode] = useState("fixed");
  const [dockMonitorMode, setDockMonitorMode] = useState<MonitorMode>(
    () => (localStorage.getItem("doruk-dock-monitor-mode") as MonitorMode) || "primary"
  );
  const [dockMonitorId, setDockMonitorId] = useState(
    () => localStorage.getItem("doruk-dock-monitor-id") || ""
  );
  const [notchMonitorMode, setNotchMonitorMode] = useState<MonitorMode>(
    () => (localStorage.getItem("doruk-notch-monitor-mode") as MonitorMode) || "primary"
  );
  const [notchMonitorId, setNotchMonitorId] = useState(
    () => localStorage.getItem("doruk-notch-monitor-id") || ""
  );
  const [dockModeByMonitor, setDockModeByMonitor] = useState<Record<string, string>>({});
  const [notchModeByMonitor, setNotchModeByMonitor] = useState<Record<string, string>>({});
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [lowBatteryThreshold, setLowBatteryThreshold] = useState(20);
  const [hasBattery, setHasBattery] = useState(() => localStorage.getItem("doruk-has-battery") !== "false");
  const [updateStatus, setUpdateStatus] = useState<
    "idle" | "checking" | "available" | "uptodate" | "error" | "downloading" | "installing"
  >("idle");
  const [updateVersion, setUpdateVersion] = useState("");
  const [appVersion, setAppVersion] = useState("");
  const [autoUpdate, setAutoUpdate] = useState(
    () => localStorage.getItem("doruk-auto-update") === "true"
  );
  const [prereleaseChannel, setPrereleaseChannel] = useState(
    () => localStorage.getItem("doruk-update-channel") === "prerelease"
  );
  const [scale, setScale] = useState(
    () => parseFloat(localStorage.getItem("doruk-scale") || "1.0")
  );
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem("doruk-theme-mode") || "dark"
  );
  const [themeColor, setThemeColor] = useState(
    () => localStorage.getItem("doruk-theme-color") || "#007aff"
  );
  const [themeOpacity, setThemeOpacity] = useState(() => {
    const val = localStorage.getItem("doruk-theme-opacity");
    return val !== null ? parseFloat(val) : 0.8;
  });
  const [themeSaturation, setThemeSaturation] = useState(() => {
    const val = localStorage.getItem("doruk-theme-saturation");
    return val !== null ? parseFloat(val) : 0.5;
  });
  const [themeBrightness, setThemeBrightness] = useState(() => {
    const val = localStorage.getItem("doruk-theme-brightness");
    return val !== null ? parseFloat(val) : 0.15;
  });
  const [themeStyle, setThemeStyle] = useState(() => localStorage.getItem("doruk-theme-style") || "solid");
  const [themeAccent, setThemeAccent] = useState(() => localStorage.getItem("doruk-theme-accent") || "mono");
  const [themeAccentColor, setThemeAccentColor] = useState(
    () => localStorage.getItem("doruk-theme-accent-color") || DEFAULT_ACCENT_COLOR
  );
  const [exportStatus, setExportStatus] = useState<"idle" | "exporting" | "success" | "error">("idle");
  const [importStatus, setImportStatus] = useState<"idle" | "importing" | "success" | "error">("idle");
  const [resetStatus, setResetStatus] = useState<"idle" | "confirm" | "resetting">("idle");
  const [uninstallStatus, setUninstallStatus] = useState<"idle" | "confirm" | "uninstalling" | "error">("idle");
  const [uninstallError, setUninstallError] = useState("");

  // ── Load all settings from backend + localStorage ──
  const loadAllSettings = useCallback(async () => {
    try {
      const settings: Record<string, string> = await invoke("load_settings");
      const getVal = (key: string) => {
        const val = settings[key];
        if (val !== undefined && val !== null) return String(val);
        return localStorage.getItem(key);
      };

      const apply = <T>(val: string | null, setter: (v: T) => void, transform: (v: string) => T) => {
        if (val !== null) setter(transform(val));
      };

      apply(getVal("doruk-weather-enabled"), setWeatherEnabled, readBool);
      apply(getVal("doruk-calendar-enabled"), setCalendarEnabled, readBool);
      apply(getVal("doruk-timer-enabled") ?? getVal("doruk-calendar-enabled"), setTimerEnabled, readBool);
      apply(getVal("doruk-timer-sound-enabled"), setTimerSoundEnabled, readBool);
      apply(getVal("doruk-notch-timer-progress"), setNotchTimerProgress, readBool);
      apply(getVal("doruk-stopwatch-enabled") ?? getVal("doruk-calendar-enabled"), setStopwatchEnabled, readBool);
      apply(getVal("doruk-dual-clock-enabled"), setDualClockEnabled, readBool);
      apply(getVal("doruk-dual-clock-zone"), setDualClockZone, (v) => v);
      apply(getVal("doruk-dual-clock-label"), setDualClockLabel, (v) => v);
      apply(getVal("doruk-notch-date-enabled"), setDateEnabled, readBool);
      apply(getVal("doruk-notch-date-format"), setDateFormat, parseNotchDateFormat);
      apply(getVal("doruk-notch-date-position"), setDatePosition, parseNotchDatePosition);
      apply(getVal("doruk-music-mode-enabled"), setMusicModeEnabled, readBool);
      apply(getVal("doruk-music-compact-notch"), setMusicCompactNotch, readBool);
      apply(getVal("doruk-notch-scroll-volume"), setNotchScrollVolume, (v) => v === "true");
      apply(getVal("doruk-shelf-persist"), setShelfPersist, (v) => v === "true");
      apply(getVal("doruk-notch-remember-mode"), setRememberMode, (v) => v === "true");
      apply(getVal("doruk-volume-overlay-enabled"), setVolumeOverlayEnabled, readBool);
      apply(getVal("doruk-brightness-overlay-enabled"), setBrightnessOverlayEnabled, readBool);
      apply(getVal("doruk-media-ambience-enabled"), setMediaAmbienceEnabled, readBool);
      apply(getVal("doruk-media-compact-glow-enabled"), setMediaCompactGlowEnabled, readBool);
      apply(getVal("doruk-media-artwork-theme"), setMediaArtworkThemeEnabled, (v) => v === "true");
      apply(getVal("doruk-corners-enabled"), setCornersEnabled, readBool);
      apply(getVal("doruk-time-format-24h"), setTimeFormat24h, readBool);
      apply(getVal("doruk-legacy-mode"), setLegacyMode, readBool);
      apply(getVal("doruk-show-update-indicator"), setShowUpdateIndicator, readBool);
      apply(getVal("doruk-ram-saver"), setRamSaver, (v) => v === "true");
      apply(getVal("doruk-ram-ultra"), setRamUltra, readBool);
      apply(getVal("doruk-auto-update"), setAutoUpdate, readBool);
      apply(getVal("doruk-update-channel"), setPrereleaseChannel, (v) => v === "prerelease");
      apply(getVal("doruk-volume-edge-enabled"), setVolumeEdgeEnabled, readBool);
      apply(getVal("doruk-brightness-edge-enabled"), setBrightnessEdgeEnabled, readBool);
      apply(getVal("doruk-dock-enabled"), setDockEnabled, readBool);
      apply(getVal("doruk-dock-preview-enabled"), setDockPreviewEnabled, readBool);
      apply(getVal("doruk-dock-attention-enabled"), setDockAttentionEnabled, (v) => v !== "false");
      apply(getVal("doruk-dock-console-windows"), setDockConsoleWindows, readBool);
      apply(getVal("doruk-dock-search-enabled"), setDockSearchEnabled, readBool);
      apply(getVal("doruk-dock-search-provider"), setDockSearchProvider, (v) => v);
      apply(getVal("doruk-dock-search-shortcut"), setDockSearchShortcut, (v) => v);
      apply(getVal("doruk-dock-calendar-enabled"), setDockCalendarEnabled, readBool);
      apply(getVal("doruk-dock-tray-enabled"), setDockTray, (v) => v !== "false");
      apply(getVal("doruk-dock-taskview-enabled"), setDockTaskView, readBool);
      apply(getVal("doruk-dock-show-desktop-corner"), setDockShowDesktop, readBool);
      apply(getVal("doruk-panel-control-center-enabled"), setPanelControlCenter, (v) => v !== "false");
      apply(getVal("doruk-panel-shelf-enabled"), setPanelShelf, (v) => v !== "false");
      apply(getVal("doruk-panel-status-enabled"), setPanelStatus, (v) => v !== "false");
      apply(getVal("doruk-panel-order"), setPanelOrder, (v) => parsePanelOrder(v));
      apply(getVal("doruk-cc-layout"), setCcLayout, (v) => parseCcLayout(v));
      apply(getVal("doruk-dock-recycle-enabled"), setDockRecycle, readBool);
      apply(getVal("doruk-week-start"), setWeekStart, (v) => v ?? "auto");
      apply(getVal("doruk-notch-scroll-direction"), setPanelScrollDirection, (v) => v);
      apply(getVal("doruk-dock-indicator"), setDockIndicator, (v) => v);
      apply(getVal("doruk-dock-menu-items"), setDockMenuItems, parseMenuItems);
      apply(getVal("doruk-dock-drives"), setDockDrives, parseDrives);
      apply(getVal("doruk-dock-hidden-apps"), setHiddenDockApps, parseHiddenApps);
      apply(getVal("doruk-dock-icon-only"), setDockIconOnly, readBool);
      apply(getVal("doruk-start-icon"), setStartIcon, (v) => v);
      apply(getVal("doruk-dock-adaptive"), setDockAdaptive, readBool);
      apply(getVal("doruk-notch-enabled"), setNotchEnabled, (v) => String(v) !== "false");
      apply(getVal("doruk-dock-float-gap"), setDockFloatGap, (v) => String(v ?? "0"));
      apply(getVal("doruk-dock-win-number-enabled"), setDockWinNumberEnabled, readBool);
      apply(getVal("doruk-dock-mixed-reorder"), setDockMixedReorder, readBool);

      apply(getVal("doruk-temp-unit"), setTempUnitFahrenheit, (v) => v === "fahrenheit");
      apply(getVal("doruk-scale"), setScale, parseFloat);
      apply(getVal("doruk-low-battery-threshold"), setLowBatteryThreshold, parseInt);

      apply(getVal("doruk-notch-mode"), setNotchMode, (v) => (v === "auto-hide" ? "smart" : v));
      apply(getVal("doruk-dock-mode"), setDockMode, (v) => (v === "auto-hide" ? "smart" : v));

      apply(getVal("doruk-dock-monitor-mode"), setDockMonitorMode, (v) => v as MonitorMode);
      apply(getVal("doruk-dock-monitor-id"), setDockMonitorId, (v) => v);
      apply(getVal("doruk-notch-monitor-mode"), setNotchMonitorMode, (v) => v as MonitorMode);
      apply(getVal("doruk-notch-monitor-id"), setNotchMonitorId, (v) => v);

      const dockByMonVal = getVal("doruk-dock-mode-by-monitor");
      if (dockByMonVal) {
        try { setDockModeByMonitor(JSON.parse(dockByMonVal)); } catch {}
      }
      const notchByMonVal = getVal("doruk-notch-mode-by-monitor");
      if (notchByMonVal) {
        try { setNotchModeByMonitor(JSON.parse(notchByMonVal)); } catch {}
      }

      const savedCity = getVal("doruk-weather-city");
      if (savedCity) {
        setCityName(savedCity);
        setCityQuery(savedCity);
      }

      apply(getVal("doruk-theme-mode"), setThemeMode, (v) => v);
      apply(getVal("doruk-theme-color"), setThemeColor, (v) => v);
      apply(getVal("doruk-theme-opacity"), setThemeOpacity, parseFloat);
      apply(getVal("doruk-theme-saturation"), setThemeSaturation, parseFloat);
      apply(getVal("doruk-theme-brightness"), setThemeBrightness, parseFloat);
      apply(getVal("doruk-theme-style"), setThemeStyle, (v) => v);
      apply(getVal("doruk-theme-accent"), setThemeAccent, (v) => v);
      apply(getVal("doruk-theme-accent-color"), setThemeAccentColor, (v) => v);

      const widgetsVal = getVal("doruk-status-widgets");
      if (widgetsVal) {
        try {
          const parsed = JSON.parse(widgetsVal);
          if (parsed && Array.isArray(parsed.left) && Array.isArray(parsed.right)) {
            setStatusWidgets({ ...parsed, left: parsed.left.slice(0, 2), right: parsed.right.slice(0, 2) });
          }
        } catch {}
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    }
  }, []);

  // ── Initialize on mount ──
  useEffect(() => {
    loadAllSettings();

    invoke<boolean>("get_autostart")
      .then(setAutostart)
      .catch(() => {});

    getVersion()
      .then((ver) => setAppVersion(ver))
      .catch(() => setAppVersion(""));

    invoke<boolean>("has_battery").then((present) => {
      setHasBattery(present);
      localStorage.setItem("doruk-has-battery", String(present));
    }).catch(() => {});

    checkForUpdates(false);
  }, []);

  useEffect(() => {
    const refreshMonitors = () => {
      invoke<MonitorInfo[]>("get_monitors").then(setMonitors).catch(() => {});
    };
    refreshMonitors();
    const unlisten = listen("monitors-changed", refreshMonitors);
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  // ── Sync settings from other windows ──
  useSettingsSync({
    "doruk-dock-mode": setDockMode,
    "doruk-notch-mode": setNotchMode,
    "doruk-dock-monitor-mode": (v) => setDockMonitorMode(v as MonitorMode),
    "doruk-dock-monitor-id": setDockMonitorId,
    "doruk-notch-monitor-mode": (v) => setNotchMonitorMode(v as MonitorMode),
    "doruk-notch-monitor-id": setNotchMonitorId,
    "doruk-dock-mode-by-monitor": (v) => { try { setDockModeByMonitor(JSON.parse(v)); } catch {} },
    "doruk-notch-mode-by-monitor": (v) => { try { setNotchModeByMonitor(JSON.parse(v)); } catch {} },
    "doruk-dock-enabled": setDockEnabled,
    "doruk-dock-tray-enabled": (v) => setDockTray(v !== false && v !== "false"),
    "doruk-dock-taskview-enabled": setDockTaskView,
    "doruk-dock-show-desktop-corner": setDockShowDesktop,
    "doruk-panel-control-center-enabled": (v) => setPanelControlCenter(v !== false && v !== "false"),
    "doruk-panel-shelf-enabled": (v) => setPanelShelf(v !== false && v !== "false"),
    "doruk-panel-status-enabled": (v) => setPanelStatus(v !== false && v !== "false"),
    "doruk-panel-order": (v) => setPanelOrder(parsePanelOrder(v === null ? null : String(v))),
    "doruk-cc-layout": (v) => setCcLayout(parseCcLayout(v === null ? null : String(v))),
    "doruk-dock-recycle-enabled": setDockRecycle,
    "doruk-week-start": (v) => setWeekStart(String(v)),
    "doruk-notch-scroll-direction": (v) => setPanelScrollDirection(String(v)),
    "doruk-dock-indicator": (v) => setDockIndicator(String(v)),
    "doruk-dock-menu-items": (v) => setDockMenuItems(parseMenuItems(v)),
    "doruk-dock-drives": (v) => setDockDrives(parseDrives(v)),
    "doruk-dock-hidden-apps": (v) => setHiddenDockApps(parseHiddenApps(v)),
    "doruk-dock-icon-only": setDockIconOnly,
    "doruk-start-icon": setStartIcon,
    "doruk-dock-adaptive": setDockAdaptive,
    "doruk-notch-enabled": (v) => setNotchEnabled(String(v) !== "false"),
    "doruk-dock-float-gap": (v) => setDockFloatGap(String(v)),
    "doruk-dock-win-number-enabled": setDockWinNumberEnabled,
    "doruk-dock-preview-enabled": setDockPreviewEnabled,
    "doruk-dock-attention-enabled": (v) => setDockAttentionEnabled(v !== false && v !== "false"),
    "doruk-dock-console-windows": setDockConsoleWindows,
    "doruk-dock-search-enabled": setDockSearchEnabled,
    "doruk-dock-search-provider": (v) => setDockSearchProvider(String(v)),
    "doruk-dock-search-shortcut": (v) => setDockSearchShortcut(String(v)),
    "doruk-dock-calendar-enabled": setDockCalendarEnabled,
    "doruk-dock-mixed-reorder": setDockMixedReorder,
    "doruk-weather-enabled": setWeatherEnabled,
    "doruk-calendar-enabled": setCalendarEnabled,
    "doruk-timer-enabled": setTimerEnabled,
    "doruk-timer-sound-enabled": setTimerSoundEnabled,
    "doruk-notch-timer-progress": setNotchTimerProgress,
    "doruk-stopwatch-enabled": setStopwatchEnabled,
    "doruk-dual-clock-enabled": setDualClockEnabled,
    "doruk-dual-clock-zone": (v) => setDualClockZone(String(v)),
    "doruk-dual-clock-label": (v) => setDualClockLabel(String(v)),
    "doruk-notch-date-enabled": (v) => setDateEnabled(v === true || v === "true"),
    "doruk-notch-date-format": (v) => setDateFormat(parseNotchDateFormat(v)),
    "doruk-notch-date-position": (v) => setDatePosition(parseNotchDatePosition(v)),
    "doruk-music-mode-enabled": setMusicModeEnabled,
    "doruk-music-compact-notch": setMusicCompactNotch,
    "doruk-notch-scroll-volume": setNotchScrollVolume,
    "doruk-shelf-persist": setShelfPersist,
    "doruk-notch-remember-mode": setRememberMode,
    "doruk-media-ambience-enabled": setMediaAmbienceEnabled,
    "doruk-media-compact-glow-enabled": setMediaCompactGlowEnabled,
    "doruk-media-artwork-theme": setMediaArtworkThemeEnabled,
    "doruk-media-layout": setMediaLayout,
    "doruk-corners-enabled": setCornersEnabled,
    "doruk-show-update-indicator": setShowUpdateIndicator,
    "doruk-time-format-24h": setTimeFormat24h,
    "doruk-legacy-mode": setLegacyMode,
    "doruk-ram-saver": (v) => setRamSaver(v === true || v === "true"),
    "doruk-ram-ultra": (v) => setRamUltra(v === true || v === "true"),
    "doruk-low-battery-threshold": setLowBatteryThreshold,
    "doruk-scale": setScale,
    "doruk-temp-unit": (v) => setTempUnitFahrenheit(v === "fahrenheit"),
    "doruk-auto-update": setAutoUpdate,
    "doruk-update-channel": (v) => setPrereleaseChannel(v === "prerelease"),
    "doruk-volume-overlay-enabled": setVolumeOverlayEnabled,
    "doruk-volume-edge-enabled": setVolumeEdgeEnabled,
    "doruk-brightness-overlay-enabled": setBrightnessOverlayEnabled,
    "doruk-brightness-edge-enabled": setBrightnessEdgeEnabled,
    "doruk-theme-mode": setThemeMode,
    "doruk-theme-color": setThemeColor,
    "doruk-theme-opacity": setThemeOpacity,
    "doruk-theme-saturation": setThemeSaturation,
    "doruk-theme-brightness": setThemeBrightness,
    "doruk-theme-style": (v) => setThemeStyle(String(v)),
    "doruk-theme-accent": (v) => setThemeAccent(String(v)),
    "doruk-theme-accent-color": (v) => setThemeAccentColor(String(v)),
    "doruk-weather-city": (v) => {
      setCityName(v || "");
      setCityQuery(v || "");
    },
  });

  // ── Listen for system accent changes (adaptive theme) ──
  useEffect(() => {
    const unlisten = listen<string>("system-accent-changed", (event) => {
      const mode = localStorage.getItem("doruk-theme-mode") || "dark";
      if (mode === "adaptive") {
        try {
          const hsl = hexToHsl(event.payload);
          setThemeSaturation(hsl.s / 100);
          setThemeBrightness(hsl.l / 100);
        } catch (e) {
          console.error("Failed to parse system accent color change HSL:", e);
        }
      }
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  // ── City search debounce ──
  useEffect(() => {
    if (cityQuery.trim().length < 2 || cityQuery === cityName) {
      setCitySearchResults([]);
      setShowCityDropdown(false);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=5&language=en&format=json`
        );
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          setCitySearchResults(
            data.results.map((r: any) => ({
              name: r.name,
              country: r.country || "",
              latitude: r.latitude,
              longitude: r.longitude,
            }))
          );
          setShowCityDropdown(true);
        } else {
          setCitySearchResults([]);
        }
      } catch {
        setCitySearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [cityQuery, cityName]);

  // ── Update checker ──
  const checkForUpdates = async (manual = true) => {
    setUpdateStatus("checking");
    try {
      const result = await invoke<UpdateCheckResult>("check_for_updates", { force: manual });
      if (result.available) {
        setUpdateStatus("available");
        setUpdateVersion(result.version ?? "");
      } else {
        setUpdateStatus("uptodate");
      }
    } catch (e) {
      console.error("Updater error:", e);
      setUpdateStatus("error");
    }
  };

  const installUpdate = async () => {
    try {
      setUpdateStatus("downloading");
      await invoke("install_update");
      setUpdateStatus("idle");
    } catch (e) {
      console.error(e);
      setUpdateStatus("error");
    }
  };

  // Reflect install progress triggered from any window (including auto-update).
  useEffect(() => {
    const unlisten = listen<{ status: string; progress?: number }>("auto-update-status", (event) => {
      switch (event.payload.status) {
        case "downloading":
          setUpdateStatus("downloading");
          break;
        case "installing":
          setUpdateStatus("installing");
          break;
        case "done":
          setUpdateStatus((prev) => (prev === "downloading" || prev === "installing" ? "idle" : prev));
          break;
      }
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  // ── Autostart ──
  const toggleAutostart = async () => {
    try {
      const next = !(await invoke<boolean>("get_autostart"));
      await invoke("set_autostart", { enabled: next });
      setAutostart(next);
    } catch (err) {}
  };

  // ── Simple boolean toggles ──
  const toggleWeather = () => {
    const next = !weatherEnabled;
    setWeatherEnabled(next);
    saveSetting("doruk-weather-enabled", String(next));
  };

  const toggleCalendar = () => {
    const next = !calendarEnabled;
    setCalendarEnabled(next);
    saveSetting("doruk-calendar-enabled", String(next));
  };

  const toggleTimerEnabled = () => {
    const next = !timerEnabled;
    setTimerEnabled(next);
    saveSetting("doruk-timer-enabled", String(next));
  };

  const toggleTimerSound = () => {
    const next = !timerSoundEnabled;
    setTimerSoundEnabled(next);
    saveSetting("doruk-timer-sound-enabled", String(next));
  };

  const toggleNotchTimerProgress = () => {
    const next = !notchTimerProgress;
    setNotchTimerProgress(next);
    saveSetting("doruk-notch-timer-progress", String(next));
  };

  const toggleStopwatchEnabled = () => {
    const next = !stopwatchEnabled;
    setStopwatchEnabled(next);
    saveSetting("doruk-stopwatch-enabled", String(next));
  };

  const toggleDualClock = () => {
    const next = !dualClockEnabled;
    setDualClockEnabled(next);
    saveSetting("doruk-dual-clock-enabled", String(next));
  };

  const toggleDate = () => {
    const next = !dateEnabled;
    setDateEnabled(next);
    saveSetting("doruk-notch-date-enabled", String(next));
  };

  const selectDateFormat = (format: NotchDateFormat) => {
    setDateFormat(format);
    saveSetting("doruk-notch-date-format", format);
  };

  const selectDatePosition = (position: NotchDatePosition) => {
    setDatePosition(position);
    saveSetting("doruk-notch-date-position", position);
  };

  const selectDualClockZone = ({ label, zone }: { label: string; zone: string }) => {
    setDualClockZone(zone);
    setDualClockLabel(label);
    saveSetting("doruk-dual-clock-zone", zone);
    saveSetting("doruk-dual-clock-label", label);
  };

  const toggleMusicMode = () => {
    const next = !musicModeEnabled;
    setMusicModeEnabled(next);
    saveSetting("doruk-music-mode-enabled", String(next));
  };

  const toggleMusicCompactNotch = () => {
    const next = !musicCompactNotch;
    setMusicCompactNotch(next);
    saveSetting("doruk-music-compact-notch", String(next));
  };

  const toggleNotchScrollVolume = () => {
    const next = !notchScrollVolume;
    setNotchScrollVolume(next);
    saveSetting("doruk-notch-scroll-volume", String(next));
  };

  const toggleRememberMode = () => {
    const next = !rememberMode;
    setRememberMode(next);
    saveSetting("doruk-notch-remember-mode", String(next));
  };

  const toggleShelfPersist = () => {
    const next = !shelfPersist;
    setShelfPersist(next);
    saveSetting("doruk-shelf-persist", String(next));
  };

  const toggleMediaLayout = (layout: "classic" | "compact") => {
    setMediaLayout(layout);
    saveSetting("doruk-media-layout", layout);
  };

  const toggleVolumeOverlay = () => {
    const next = !volumeOverlayEnabled;
    setVolumeOverlayEnabled(next);
    saveSetting("doruk-volume-overlay-enabled", String(next));
  };

  const toggleVolumeEdge = () => {
    const next = !volumeEdgeEnabled;
    setVolumeEdgeEnabled(next);
    saveSetting("doruk-volume-edge-enabled", String(next));
  };

  const toggleBrightnessOverlay = () => {
    const next = !brightnessOverlayEnabled;
    setBrightnessOverlayEnabled(next);
    saveSetting("doruk-brightness-overlay-enabled", String(next));
  };

  const toggleBrightnessEdge = () => {
    const next = !brightnessEdgeEnabled;
    setBrightnessEdgeEnabled(next);
    saveSetting("doruk-brightness-edge-enabled", String(next));
  };

  const toggleAmbience = () => {
    const next = !mediaAmbienceEnabled;
    setMediaAmbienceEnabled(next);
    saveSetting("doruk-media-ambience-enabled", String(next));
  };

  const toggleCompactGlow = () => {
    const next = !mediaCompactGlowEnabled;
    setMediaCompactGlowEnabled(next);
    saveSetting("doruk-media-compact-glow-enabled", String(next));
  };

  const toggleArtworkTheme = () => {
    const next = !mediaArtworkThemeEnabled;
    setMediaArtworkThemeEnabled(next);
    saveSetting("doruk-media-artwork-theme", String(next));
  };

  const toggleCorners = () => {
    const next = !cornersEnabled;
    setCornersEnabled(next);
    saveSetting("doruk-corners-enabled", String(next));
  };

  const toggleUpdateIndicator = () => {
    const next = !showUpdateIndicator;
    setShowUpdateIndicator(next);
    saveSetting("doruk-show-update-indicator", String(next));
  };

  const toggleTimeFormat24h = () => {
    const next = !timeFormat24h;
    setTimeFormat24h(next);
    saveSetting("doruk-time-format-24h", String(next));
  };

  const toggleLegacyMode = () => {
    const next = !legacyMode;
    setLegacyMode(next);
    saveSetting("doruk-legacy-mode", String(next));
  };

  const toggleRamSaver = () => {
    const next = !ramSaver;
    setRamSaver(next);
    saveSetting("doruk-ram-saver", String(next));
  };

  const toggleRamUltra = () => {
    const next = !ramUltra;
    setRamUltra(next);
    saveSetting("doruk-ram-ultra", String(next));
  };

  const toggleTempUnit = () => {
    const next = !tempUnitFahrenheit;
    setTempUnitFahrenheit(next);
    saveSetting("doruk-temp-unit", next ? "fahrenheit" : "celsius");
  };

  const toggleDock = () => {
    const next = !dockEnabled;
    setDockEnabled(next);
    saveSetting("doruk-dock-enabled", String(next));
  };

  const toggleDockPreview = () => {
    const next = !dockPreviewEnabled;
    setDockPreviewEnabled(next);
    saveSetting("doruk-dock-preview-enabled", String(next));
  };

  const toggleDockConsoleWindows = () => {
    const next = !dockConsoleWindows;
    setDockConsoleWindows(next);
    saveSetting("doruk-dock-console-windows", String(next));
  };

  const toggleDockAttention = () => {
    const next = !dockAttentionEnabled;
    setDockAttentionEnabled(next);
    saveSetting("doruk-dock-attention-enabled", String(next));
  };

  const handleDockSearchProviderChange = (provider: string) => {
    setDockSearchProvider(provider);
    saveSetting("doruk-dock-search-provider", provider);
  };

  const handleDockSearchShortcutChange = (shortcut: string) => {
    setDockSearchShortcut(shortcut);
    saveSetting("doruk-dock-search-shortcut", shortcut);
  };

  const toggleDockSearch = () => {
    const next = !dockSearchEnabled;
    setDockSearchEnabled(next);
    saveSetting("doruk-dock-search-enabled", String(next));
  };

  const toggleDockTray = () => {
    const next = !dockTray;
    setDockTray(next);
    saveSetting("doruk-dock-tray-enabled", String(next));
  };

  const toggleDockShowDesktop = () => {
    const next = !dockShowDesktop;
    setDockShowDesktop(next);
    saveSetting("doruk-dock-show-desktop-corner", String(next));
  };

  const togglePanelControlCenter = () => {
    const next = !panelControlCenter;
    setPanelControlCenter(next);
    saveSetting("doruk-panel-control-center-enabled", String(next));
  };

  const reorderPanels = (order: PanelId[]) => {
    setPanelOrder(order);
    saveSetting("doruk-panel-order", JSON.stringify(order));
  };

  const changeCcLayout = (next: CcLayout) => {
    setCcLayout(next);
    saveSetting("doruk-cc-layout", JSON.stringify(next));
  };

  const resetCcLayout = () => {
    setCcLayout({});
    localStorage.removeItem("doruk-cc-layout");
    invoke("save_setting", { key: "doruk-cc-layout", value: null }).catch(() => {});
  };

  const resetPanelOrder = () => {
    setPanelOrder(null);
    localStorage.removeItem("doruk-panel-order");
    invoke("save_setting", { key: "doruk-panel-order", value: null }).catch(() => {});
  };

  const togglePanelStatus = () => {
    const next = !panelStatus;
    setPanelStatus(next);
    saveSetting("doruk-panel-status-enabled", String(next));
  };

  const togglePanelShelf = () => {
    const next = !panelShelf;
    setPanelShelf(next);
    saveSetting("doruk-panel-shelf-enabled", String(next));
  };

  const toggleDockTaskView = () => {
    const next = !dockTaskView;
    setDockTaskView(next);
    saveSetting("doruk-dock-taskview-enabled", String(next));
  };

  const toggleDockRecycle = () => {
    const next = !dockRecycle;
    setDockRecycle(next);
    saveSetting("doruk-dock-recycle-enabled", String(next));
  };

  const toggleDockDrive = (letter: string) => {
    const next = dockDrives.includes(letter) ? dockDrives.filter((d) => d !== letter) : [...dockDrives, letter].sort();
    setDockDrives(next);
    saveSetting("doruk-dock-drives", JSON.stringify(next));
  };

  const toggleDockMenuItem = (id: string) => {
    const next = dockMenuItems.includes(id) ? dockMenuItems.filter((x) => x !== id) : DOCK_MENU_IDS.filter((x) => x === id || dockMenuItems.includes(x));
    setDockMenuItems(next);
    saveSetting("doruk-dock-menu-items", JSON.stringify(next));
  };

  const changeDockIndicator = (value: string) => {
    setDockIndicator(value);
    saveSetting("doruk-dock-indicator", value);
  };

  const changePanelScrollDirection = (value: string) => {
    setPanelScrollDirection(value);
    saveSetting("doruk-notch-scroll-direction", value);
  };

  const changeWeekStart = (value: string) => {
    setWeekStart(value);
    saveSetting("doruk-week-start", value);
  };

  const restoreHiddenDockApp = (id: string) => {
    const next = hiddenDockApps.filter((h) => h.id !== id);
    setHiddenDockApps(next);
    saveSetting("doruk-dock-hidden-apps", JSON.stringify(next));
  };

  const toggleDockCalendar = () => {
    const next = !dockCalendarEnabled;
    setDockCalendarEnabled(next);
    saveSetting("doruk-dock-calendar-enabled", String(next));
  };

  const toggleDockMixedReorder = () => {
    const next = !dockMixedReorder;
    setDockMixedReorder(next);
    saveSetting("doruk-dock-mixed-reorder", String(next));
  };

  const toggleDockIconOnly = () => {
    const next = !dockIconOnly;
    setDockIconOnly(next);
    saveSetting("doruk-dock-icon-only", String(next));
  };

  const handleStartIconChange = (icon: string) => {
    setStartIcon(icon);
    saveSetting("doruk-start-icon", icon);
  };

  const changeDockFloatGap = (value: string) => {
    setDockFloatGap(value);
    saveSetting("doruk-dock-float-gap", value);
  };

  const toggleNotchEnabled = () => {
    const next = !notchEnabled;
    setNotchEnabled(next);
    saveSetting("doruk-notch-enabled", String(next));
  };

  const toggleDockAdaptive = () => {
    const next = !dockAdaptive;
    setDockAdaptive(next);
    saveSetting("doruk-dock-adaptive", String(next));
  };

  const toggleDockWinNumber = () => {
    const next = !dockWinNumberEnabled;
    setDockWinNumberEnabled(next);
    saveSetting("doruk-dock-win-number-enabled", String(next));
  };

  const toggleAutoUpdate = () => {
    const next = !autoUpdate;
    setAutoUpdate(next);
    saveSetting("doruk-auto-update", String(next));
  };

  const togglePrereleaseChannel = async () => {
    const next = !prereleaseChannel;
    const value = next ? "prerelease" : "stable";
    setPrereleaseChannel(next);
    localStorage.setItem("doruk-update-channel", value);
    await invoke("save_setting", { key: "doruk-update-channel", value }).catch(console.error);
    checkForUpdates();
  };

  // ── Value setters ──
  const setDockModeValue = (newMode: string) => {
    setDockMode(newMode);
    saveSetting("doruk-dock-mode", newMode);
  };

  const setNotchModeValue = (newMode: string) => {
    setNotchMode(newMode);
    saveSetting("doruk-notch-mode", newMode);
  };

  const setDockMonitorModeValue = (mode: MonitorMode) => {
    setDockMonitorMode(mode);
    saveSetting("doruk-dock-monitor-mode", mode);
  };

  const setDockMonitorIdValue = (id: string) => {
    setDockMonitorId(id);
    saveSetting("doruk-dock-monitor-id", id);
  };

  const setNotchMonitorModeValue = (mode: MonitorMode) => {
    setNotchMonitorMode(mode);
    saveSetting("doruk-notch-monitor-mode", mode);
  };

  const setNotchMonitorIdValue = (id: string) => {
    setNotchMonitorId(id);
    saveSetting("doruk-notch-monitor-id", id);
  };

  const setDockModeForMonitor = (monitorId: string, mode: string | null) => {
    setDockModeByMonitor((prev) => {
      const next = { ...prev };
      if (mode === null) delete next[monitorId]; else next[monitorId] = mode;
      saveSetting("doruk-dock-mode-by-monitor", JSON.stringify(next));
      return next;
    });
  };

  const replaceDockModesByMonitor = (next: Record<string, string>) => {
    setDockModeByMonitor(next);
    saveSetting("doruk-dock-mode-by-monitor", JSON.stringify(next));
  };

  const replaceNotchModesByMonitor = (next: Record<string, string>) => {
    setNotchModeByMonitor(next);
    saveSetting("doruk-notch-mode-by-monitor", JSON.stringify(next));
  };

  const setNotchModeForMonitor = (monitorId: string, mode: string | null) => {
    setNotchModeByMonitor((prev) => {
      const next = { ...prev };
      if (mode === null) delete next[monitorId]; else next[monitorId] = mode;
      saveSetting("doruk-notch-mode-by-monitor", JSON.stringify(next));
      return next;
    });
  };

  const handleThresholdChange = (val: number) => {
    setLowBatteryThreshold(val);
    saveSetting("doruk-low-battery-threshold", val.toString());
  };

  const handleScaleChange = (val: number) => {
    setScale(val);
    saveSetting("doruk-scale", val.toString());
  };

  const handleWidgetsChange = (config: WidgetConfig) => {
    setStatusWidgets(config);
    saveSetting("doruk-status-widgets", JSON.stringify(config));
  };

  // ── Theme handlers ──
  const handleThemeModeChange = async (mode: string) => {
    setThemeMode(mode);
    saveSetting("doruk-theme-mode", mode);

    if (mode === "adaptive") {
      try {
        const accentHex = await invoke<string>("get_system_accent_color");
        const hsl = hexToHsl(accentHex);
        setThemeSaturation(hsl.s / 100);
        saveSetting("doruk-theme-saturation", String(hsl.s / 100));
        setThemeBrightness(hsl.l / 100);
        saveSetting("doruk-theme-brightness", String(hsl.l / 100));
      } catch (e) {
        console.error("Failed to parse adaptive accent HSL:", e);
      }
    }
  };

  const handleThemeColorChange = (color: string) => {
    setThemeColor(color);
    saveSetting("doruk-theme-color", color);

    try {
      const hsl = hexToHsl(color);
      setThemeSaturation(hsl.s / 100);
      saveSetting("doruk-theme-saturation", String(hsl.s / 100));
      setThemeBrightness(hsl.l / 100);
      saveSetting("doruk-theme-brightness", String(hsl.l / 100));
    } catch (e) {
      console.error("Failed to parse custom color HSL:", e);
    }
  };

  const handleOpacityChange = (value: number) => {
    setThemeOpacity(value);
    saveSetting("doruk-theme-opacity", String(value));
  };

  const handleSaturationChange = (value: number) => {
    setThemeSaturation(value);
    saveSetting("doruk-theme-saturation", String(value));
  };

  const handleBrightnessChange = (value: number) => {
    setThemeBrightness(value);
    saveSetting("doruk-theme-brightness", String(value));
  };

  const handleThemeStyleChange = (style: string) => {
    setThemeStyle(style);
    saveSetting("doruk-theme-style", style);
    // Each style is tuned for an opacity; the slider can still change it afterwards.
    const opacity = STYLE_OPACITY[style];
    if (opacity !== undefined) {
      setThemeOpacity(opacity);
      saveSetting("doruk-theme-opacity", String(opacity));
    }
  };

  const handleAccentChange = (accent: string) => {
    setThemeAccent(accent);
    saveSetting("doruk-theme-accent", accent);
  };

  const handleAccentColorChange = (color: string) => {
    setThemeAccentColor(color);
    saveSetting("doruk-theme-accent-color", color);
  };

  const applyThemePreset = (preset: ThemePreset) => {
    setThemeMode("custom");
    setThemeColor(preset.color);
    setThemeSaturation(preset.saturation);
    setThemeBrightness(preset.brightness);
    setThemeAccent("custom");
    setThemeAccentColor(preset.accent);
    saveSetting("doruk-theme-mode", "custom");
    saveSetting("doruk-theme-color", preset.color);
    saveSetting("doruk-theme-saturation", String(preset.saturation));
    saveSetting("doruk-theme-brightness", String(preset.brightness));
    saveSetting("doruk-theme-accent", "custom");
    saveSetting("doruk-theme-accent-color", preset.accent);
  };

  // ── City search ──
  const selectCity = async (city: {
    name: string;
    country: string;
    latitude: number;
    longitude: number;
  }) => {
    setCityName(city.name);
    setCityQuery(city.name);
    setShowCityDropdown(false);
    setCitySearchResults([]);
    localStorage.setItem("doruk-weather-city", city.name);
    localStorage.setItem("doruk-weather-lat", city.latitude.toString());
    localStorage.setItem("doruk-weather-lon", city.longitude.toString());
    await invoke("save_setting", { key: "doruk-weather-lat", value: city.latitude.toString() }).catch(() => {});
    await invoke("save_setting", { key: "doruk-weather-lon", value: city.longitude.toString() }).catch(() => {});
    await invoke("save_setting", { key: "doruk-weather-city", value: city.name }).catch(() => {});
    emit("weather-refresh", { lat: city.latitude, lon: city.longitude, city: city.name });
  };

  const handleCityClear = async () => {
    setCityName("");
    setCityQuery("");
    setShowCityDropdown(false);
    setCitySearchResults([]);
    localStorage.removeItem("doruk-weather-city");
    localStorage.removeItem("doruk-weather-lat");
    localStorage.removeItem("doruk-weather-lon");
    await invoke("save_setting", { key: "doruk-weather-lat", value: null }).catch(() => {});
    await invoke("save_setting", { key: "doruk-weather-lon", value: null }).catch(() => {});
    await invoke("save_setting", { key: "doruk-weather-city", value: null }).catch(() => {});
    emit("weather-refresh", true);
  };

  // ── Export / Import ──
  const handleExportSettings = async () => {
    setExportStatus("exporting");
    try {
      const saved = await invoke<boolean>("export_settings_dialog");
      if (saved) {
        setExportStatus("success");
        setTimeout(() => setExportStatus("idle"), 2000);
      } else {
        setExportStatus("idle");
      }
    } catch (e) {
      console.error("Export failed:", e);
      setExportStatus("error");
      setTimeout(() => setExportStatus("idle"), 3000);
    }
  };

  const handleImportSettings = async () => {
    setImportStatus("importing");
    try {
      const imported = await invoke<boolean>("import_settings_dialog");
      if (imported) {
        await loadAllSettings();
        setImportStatus("success");
        setTimeout(() => setImportStatus("idle"), 2000);
      } else {
        setImportStatus("idle");
      }
    } catch (e) {
      console.error("Import failed:", e);
      setImportStatus("error");
      setTimeout(() => setImportStatus("idle"), 3000);
    }
  };

  const handleResetSettings = async () => {
    if (resetStatus === "idle") {
      setResetStatus("confirm");
      setTimeout(() => setResetStatus((s) => (s === "confirm" ? "idle" : s)), 4000);
      return;
    }
    if (resetStatus !== "confirm") return;

    setResetStatus("resetting");
    try {
      await invoke("reset_settings");
      localStorage.clear();
      await invoke("restart_doruk");
    } catch (e) {
      console.error("Reset failed:", e);
      setResetStatus("idle");
    }
  };

  const handleUninstallDoruk = async () => {
    if (uninstallStatus === "idle" || uninstallStatus === "error") {
      setUninstallStatus("confirm");
      setTimeout(() => setUninstallStatus((s) => (s === "confirm" ? "idle" : s)), 4000);
      return;
    }
    if (uninstallStatus !== "confirm") return;

    setUninstallStatus("uninstalling");
    try {
      await invoke("uninstall_doruk");
    } catch (e) {
      console.error("Uninstall failed:", e);
      setUninstallError(typeof e === "string" ? e : String((e as Error)?.message ?? e));
      setUninstallStatus("error");
      setTimeout(() => setUninstallStatus((s) => (s === "error" ? "idle" : s)), 12000);
    }
  };

  return {
    // System
    autostart,
    toggleAutostart,
    autoUpdate,
    toggleAutoUpdate,
    prereleaseChannel,
    togglePrereleaseChannel,
    lowBatteryThreshold,
    handleThresholdChange,
    timeFormat24h,
    toggleTimeFormat24h,
    legacyMode,
    toggleLegacyMode,
    showUpdateIndicator,
    toggleUpdateIndicator,
    ramSaver,
    toggleRamSaver,
    ramUltra,
    toggleRamUltra,
    scale,
    handleScaleChange,
    cornersEnabled,
    toggleCorners,

    // Theme
    themeMode,
    handleThemeModeChange,
    themeColor,
    handleThemeColorChange,
    themeOpacity,
    handleOpacityChange,
    themeSaturation,
    handleSaturationChange,
    themeBrightness,
    handleBrightnessChange,
    themeStyle,
    handleThemeStyleChange,
    themeAccent,
    handleAccentChange,
    themeAccentColor,
    handleAccentColorChange,
    applyThemePreset,

    // Notch
    notchMode,
    setNotchModeValue,
    calendarEnabled,
    toggleCalendar,
    timerEnabled,
    toggleTimerEnabled,
    timerSoundEnabled,
    toggleTimerSound,
    notchTimerProgress,
    toggleNotchTimerProgress,
    stopwatchEnabled,
    toggleStopwatchEnabled,
    dualClockEnabled,
    toggleDualClock,
    dualClockZone,
    dualClockLabel,
    selectDualClockZone,
    dateEnabled,
    toggleDate,
    dateFormat,
    selectDateFormat,
    datePosition,
    selectDatePosition,
    musicModeEnabled,
    toggleMusicMode,
    musicCompactNotch,
    toggleMusicCompactNotch,
    notchScrollVolume,
    toggleNotchScrollVolume,
    shelfPersist,
    toggleShelfPersist,
    rememberMode,
    toggleRememberMode,
    mediaLayout,
    toggleMediaLayout,
    mediaAmbienceEnabled,
    toggleAmbience,
    mediaCompactGlowEnabled,
    toggleCompactGlow,
    mediaArtworkThemeEnabled,
    toggleArtworkTheme,

    // Weather
    weatherEnabled,
    toggleWeather,
    tempUnitFahrenheit,
    toggleTempUnit,
    cityName,
    cityQuery,
    setCityQuery,
    citySearchResults,
    showCityDropdown,
    setShowCityDropdown,
    selectCity,
    handleCityClear,

    // Widgets
    statusWidgets,
    handleWidgetsChange,
    hasBattery,

    // Dock
    dockEnabled,
    toggleDock,
    dockMode,
    setDockModeValue,
    dockPreviewEnabled,
    toggleDockPreview,
    dockAttentionEnabled,
    toggleDockAttention,
    dockConsoleWindows,
    toggleDockConsoleWindows,
    dockSearchEnabled,
    toggleDockSearch,
    dockSearchProvider,
    handleDockSearchProviderChange,
    dockSearchShortcut,
    handleDockSearchShortcutChange,
    dockCalendarEnabled,
    toggleDockCalendar,
    dockTray,
    toggleDockTray,
    dockTaskView,
    toggleDockTaskView,
    dockShowDesktop,
    toggleDockShowDesktop,
    panelControlCenter,
    togglePanelControlCenter,
    panelShelf,
    togglePanelShelf,
    panelStatus,
    togglePanelStatus,
    panelOrder,
    reorderPanels,
    resetPanelOrder,
    ccLayout,
    changeCcLayout,
    resetCcLayout,
    dockRecycle,
    toggleDockRecycle,
    dockDrives,
    toggleDockDrive,
    weekStart,
    changeWeekStart,
    panelScrollDirection,
    changePanelScrollDirection,
    dockIndicator,
    changeDockIndicator,
    dockMenuItems,
    toggleDockMenuItem,
    hiddenDockApps,
    restoreHiddenDockApp,
    dockIconOnly,
    toggleDockIconOnly,
    startIcon,
    handleStartIconChange,
    dockAdaptive,
    toggleDockAdaptive,
    notchEnabled,
    toggleNotchEnabled,
    dockFloatGap,
    changeDockFloatGap,
    dockWinNumberEnabled,
    toggleDockWinNumber,
    dockMixedReorder,
    toggleDockMixedReorder,

    monitors,
    dockMonitorMode,
    setDockMonitorModeValue,
    dockMonitorId,
    setDockMonitorIdValue,
    notchMonitorMode,
    setNotchMonitorModeValue,
    notchMonitorId,
    setNotchMonitorIdValue,
    dockModeByMonitor,
    setDockModeForMonitor,
    replaceDockModesByMonitor,
    notchModeByMonitor,
    setNotchModeForMonitor,
    replaceNotchModesByMonitor,

    // Overlays
    volumeOverlayEnabled,
    toggleVolumeOverlay,
    volumeEdgeEnabled,
    toggleVolumeEdge,
    brightnessOverlayEnabled,
    toggleBrightnessOverlay,
    brightnessEdgeEnabled,
    toggleBrightnessEdge,

    // Updates
    updateStatus,
    updateVersion,
    appVersion,
    checkForUpdates,
    installUpdate,

    exportStatus,
    importStatus,
    handleExportSettings,
    handleImportSettings,
    resetStatus,
    handleResetSettings,
    uninstallStatus,
    uninstallError,
    handleUninstallDoruk,

    // Utilities
    restartDoruk: () => invoke("restart_doruk"),
    quitDoruk: () => invoke("quit_doruk"),
  };
}
