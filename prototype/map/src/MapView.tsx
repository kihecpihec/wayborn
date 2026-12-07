import React, { useEffect, useRef, useState } from "react";
import { WebView } from "react-native-webview";
import { Coordinate } from "./geo";
import { mapDocument } from "./mapDocument";
import type { DiscoveryOverlay } from "./discovery.ts";
export type MapProps = {
  point: Coordinate | null;
  path: Coordinate[];
  recenter: number;
  /** Render OSM features as Wayborn pixel art instead of raster tiles. */
  pixel: boolean;
  discovery?: DiscoveryOverlay;
};
export default function MapView({ point, path, recenter, pixel, discovery }: MapProps) {
  const ref = useRef<WebView<object>>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (loaded)
      ref.current?.injectJavaScript(
        `window.updateWayborn && window.updateWayborn(${JSON.stringify({ type: "wayborn-location", point, path, recenter, pixel })});true;`,
      );
  }, [point, path, recenter, pixel, loaded]);
  useEffect(() => {
    if (loaded && discovery)
      ref.current?.injectJavaScript(
        `window.updateWayborn && window.updateWayborn(${JSON.stringify({ type: "wayborn-discovery", discovery })});true;`,
      );
  }, [discovery, loaded]);
  return (
    <WebView<object>
      ref={ref}
      style={{ flex: 1, backgroundColor: "#e4eadc" }}
      source={{ html: mapDocument, baseUrl: "https://wayborn.demo/" }}
      onLoadStart={() => setLoaded(false)}
      onLoadEnd={() => setLoaded(true)}
      originWhitelist={["https://*"]}
      javaScriptEnabled
      scrollEnabled={false}
      userAgent="WaybornDemo/1.0 (React Native walking prototype)"
    />
  );
}
