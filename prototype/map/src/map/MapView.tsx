import { useCallback, useRef, useState } from "react";
import { WebView } from "react-native-webview";
import { mapDocument } from "./mapDocument";
import { useMapMessages } from "./useMapMessages";
import { territoryPress, tilesState, type MapProps } from "./mapMessages";
import { fogStyle } from "./fogLayer";

export type { MapProps } from "./mapMessages";

export default function MapView(props: MapProps) {
  const ref = useRef<WebView<object>>(null);
  const [loaded, setLoaded] = useState(false);
  const send = useCallback((message: object) => {
    ref.current?.injectJavaScript(`window.updateWayborn && window.updateWayborn(${JSON.stringify(message)});true;`);
  }, []);
  useMapMessages(props, loaded ? send : null);
  return (
    <WebView<object>
      ref={ref}
      style={{ flex: 1, backgroundColor: fogStyle.deep }}
      source={{ html: mapDocument, baseUrl: "https://wayborn.demo/" }}
      onLoadStart={() => setLoaded(false)}
      onLoadEnd={() => setLoaded(true)}
      onMessage={(event) => {
        if (event.nativeEvent.data === "wayborn-ready") return setLoaded(true);
        const owner = territoryPress(event.nativeEvent.data);
        if (owner) props.onTerritoryPress?.(owner);
        const tiles = tilesState(event.nativeEvent.data);
        if (tiles) props.onTilesChange?.(tiles);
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
