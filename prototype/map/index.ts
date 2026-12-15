// Background tasks must be defined before the router starts, only in the feasibility build.
/* eslint-disable @typescript-eslint/no-require-imports -- synchronous task registration precedes router initialization */
if (process.env.EXPO_PUBLIC_LOCATION_SPIKE === "1") require("./src/locationSpike");
require("expo-router/entry");
