import React, { useEffect, useRef, useState } from "react";
import { WebView } from "react-native-webview";
import { mapDocument } from "./mapDocument";
import { locationMessage, type MapProps } from "./mapMessages";
import { fogStyle } from "./fogLayer";

export type { MapProps } from "./mapMessages";

export default function MapView(props: MapProps) {
  const { point, path, segments, phase, weak, insets, recenter, pixel, discovery, reduceMotion } = props;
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
            point, path, segments, phase, weak, recenter, pixel, reduceMotion,
            insets: top === undefined || bottom === undefined ? undefined : { top, bottom, attribution },
          }),
        )});true;`,
      );
  }, [point, path, segments, phase, weak, top, bottom, attribution, recenter, pixel, reduceMotion, loaded]);
  useEffect(() => {
    if (loaded && discovery)
      ref.current?.injectJavaScript(
        `window.updateWayborn && window.updateWayborn(${JSON.stringify({ type: "wayborn-discovery", discovery })});true;`,
      );
  }, [discovery, loaded]);
  return (
    <WebView<object>
      ref={ref}
      style={{ flex: 1, backgroundColor: fogStyle.deep }}
      source={{ html: mapDocument, baseUrl: "https://wayborn.demo/" }}
      onLoadStart={() => setLoaded(false)}
      onLoadEnd={() => setLoaded(true)}
      originWhitelist={["https://*"]}
      javaScriptEnabled
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      userAgent="WaybornDemo/1.0 (React Native walking prototype)"
    />
  );
}
