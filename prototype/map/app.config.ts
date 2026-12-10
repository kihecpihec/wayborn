import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * One codebase, three separate apps. APP_VARIANT is set by the build profile in eas.json
 * (and by the EAS workflow for fingerprints and updates); without it the existing
 * development-client identity is used, so current development builds keep working.
 *
 * Beta and production never share a bundle ID, URL scheme or update channel, so they can be
 * installed side by side and an update can never cross from one environment to the other.
 */
export type AppVariant = "development" | "beta" | "production";

/**
 * Corrected iOS location purpose string, waiting for the next native build. Changing it changes the
 * native fingerprint, which would stop over-the-air updates to installed apps, so it applies only
 * with WAYBORN_NATIVE_NEXT=1 (docs/beta-distribution.md).
 */
export const pendingLocationDescription =
  "Wayborn shows you on the map while open, and records your route only during adventures you start, even with the screen locked.";

export function applyPendingNative(config: Partial<ExpoConfig>, enabled: boolean): Partial<ExpoConfig> {
  if (!enabled) return config;
  return {
    ...config,
    plugins: (config.plugins ?? []).map((plugin) =>
      Array.isArray(plugin) && plugin[0] === "expo-location"
        ? ["expo-location", {
          ...plugin[1],
          locationWhenInUsePermission: pendingLocationDescription,
          locationAlwaysAndWhenInUsePermission: pendingLocationDescription,
        }]
        : plugin,
    ),
  };
}

const projectId = "0bfd9468-d134-4fb5-872c-6eaf677f9b36";

const variants: Record<AppVariant, { name: string; id: string; scheme: string }> = {
  development: { name: "Wayborn · Field Demo", id: "app.wayborn.fielddemo", scheme: "wayborn-field-demo" },
  beta: { name: "Wayborn Beta", id: "app.wayborn.beta", scheme: "wayborn-beta" },
  production: { name: "Wayborn", id: "app.wayborn", scheme: "wayborn" },
};

export function resolveVariant(value: string | undefined): AppVariant {
  if (value === undefined || value === "") return "development";
  if (value in variants) return value as AppVariant;
  throw new Error(`Unknown APP_VARIANT "${value}". Use development, beta or production.`);
}

export function buildConfig(config: Partial<ExpoConfig>, variant: AppVariant): ExpoConfig {
  // The development client keeps exactly the identity it had before beta distribution existed.
  if (variant === "development") return config as ExpoConfig;
  const { name, id, scheme } = variants[variant];
  return {
    ...config,
    name,
    slug: config.slug ?? "wayborn-field-demo",
    scheme,
    ios: { ...config.ios, bundleIdentifier: id },
    android: {
      ...config.android,
      package: id,
      // The first alpha is foreground walking (D-register): never request background location.
      blockedPermissions: ["android.permission.ACCESS_BACKGROUND_LOCATION"],
    },
    web: { ...config.web, name },
    // Binary compatibility is decided by the native fingerprint, so a JS-only change ships over
    // the air and anything that changes the native runtime needs a new build.
    runtimeVersion: { policy: "fingerprint" },
    updates: {
      url: `https://u.expo.dev/${projectId}`,
      checkAutomatically: "ON_LOAD",
      fallbackToCacheTimeout: 0,
    },
  };
}

/** The native location feasibility build (profile location-test); unchanged behaviour. */
function locationSpikeConfig({ config }: ConfigContext): ExpoConfig {
  if (process.env.EXPO_PUBLIC_LOCATION_SPIKE !== "1") return config as ExpoConfig;
  return {
    ...config,
    name: "Wayborn Location Test",
    slug: config.slug!,
    scheme: "wayborn-location-test",
    ios: { ...config.ios, bundleIdentifier: "com.wayborn.locationtest" },
    android: { ...config.android, package: "com.wayborn.locationtest" },
    plugins: (config.plugins ?? []).map((plugin) =>
      Array.isArray(plugin) && plugin[0] === "expo-location"
        ? ["expo-location", {
          ...plugin[1],
          isIosBackgroundLocationEnabled: true,
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
          locationAlwaysAndWhenInUsePermission: "Allow Wayborn Location Test to measure location updates while the screen is locked.",
        }]
        : plugin,
    ),
  };
}

export default (context: ConfigContext): ExpoConfig =>
  process.env.EXPO_PUBLIC_LOCATION_SPIKE === "1"
    ? locationSpikeConfig(context)
    : buildConfig(
      applyPendingNative(context.config, process.env.WAYBORN_NATIVE_NEXT === "1"),
      resolveVariant(process.env.APP_VARIANT),
    );
