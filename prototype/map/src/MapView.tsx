import React, { useEffect, useRef, useState } from "react";
import { WebView } from "react-native-webview";
import { mapDocument } from "./mapDocument";
import { locationMessage, territoryPress, type MapProps } from "./mapMessages";
import { fogStyle } from "./fogLayer";

export type { MapProps } from "./mapMessages";

export default function MapView(props: MapProps) {
  const { point, path, segments, phase, weak, insets, recenter, focus, pixel, discovery, reduceMotion, territory, capture, onTerritoryPress, look } = props;
  const ref = useRef<WebView<object>>(null);
  const [loaded, setLoaded] = useState(false);
  const top = insets?.top;
  const bottom = insets?.bottom;
  const attribution = insets?.attribution;
  useEffect(() => {
    if (loaded)
      ref.current?.injectJavaScript(
        `window.updateWayborn && window.updateWayborn(${JSON.stringify(
          locationMessage({
            point, path, segments, phase, weak, recenter, focus, pixel, reduceMotion, look,
            insets: top === undefined || bottom === undefined ? undefined : { top, bottom, attribution },
          }),
        )});true;`,
      );
  }, [point, path, segments, phase, weak, top, bottom, attribution, recenter, focus, pixel, reduceMotion, look, loaded]);
  useEffect(() => {
    if (loaded && discovery)
      ref.current?.injectJavaScript(
        `window.updateWayborn && window.updateWayborn(${JSON.stringify({ type: "wayborn-discovery", discovery })});true;`,
      );
  }, [discovery, loaded]);
  useEffect(() => {
    if (loaded)
      ref.current?.injectJavaScript(
        `window.updateWayborn && window.updateWayborn(${JSON.stringify({ type: "wayborn-territory-layer", territory: territory ?? [], capture: capture ?? null })});true;`,
      );
  }, [territory, capture, loaded]);
  return (
    <WebView<object>
      ref={ref}
      style={{ flex: 1, backgroundColor: fogStyle.deep }}
      source={{ html: mapDocument, baseUrl: "https://wayborn.demo/" }}
      onLoadStart={() => setLoaded(false)}
      onLoadEnd={() => setLoaded(true)}
      onMessage={(event) => {
        const owner = territoryPress(event.nativeEvent.data);
        if (owner) onTerritoryPress?.(owner);
      }}
      originWhitelist={["https://*"]}
      javaScriptEnabled
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      userAgent="WaybornDemo/1.0 (React Native walking prototype)"
    />
  );
}
