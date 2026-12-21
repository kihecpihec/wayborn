import { useCallback, useEffect, useReducer, useRef } from "react";
import { initialBoot, mapBoot } from "./mapBoot";
import { WebView } from "react-native-webview";
import { mapDocument } from "./mapDocument";
import { useMapMessages } from "./useMapMessages";
import { territoryPress, tilesState, type MapProps } from "./mapMessages";
import { fogStyle } from "./fogLayer";

export type { MapProps } from "./mapMessages";

export default function MapView(props: MapProps) {
  const ref = useRef<WebView<object>>(null);
  const [{ generation, status }, dispatch] = useReducer(mapBoot, initialBoot);
  const { onTilesChange, retryTiles } = props;
  const previousRetry = useRef(retryTiles);
  useEffect(() => {
    if (previousRetry.current !== retryTiles) dispatch({ generation, type: "retry" });
    previousRetry.current = retryTiles;
  }, [generation, retryTiles]);

  // The embedded document can stall before its own tile deadline even starts.
  useEffect(() => {
    if (status === "failed") onTilesChange?.("unavailable");
    if (status !== "waiting") return;
    onTilesChange?.("loading");
    const timer = setTimeout(() => dispatch({ generation, type: "timeout" }), 1500);
    return () => clearTimeout(timer);
  }, [generation, status, onTilesChange]);

  const failed = () => dispatch({ generation, type: "failure" });
  const send = useCallback((message: object) => {
    ref.current?.injectJavaScript(`window.updateWayborn && window.updateWayborn(${JSON.stringify(message)});true;`);
  }, []);
  useMapMessages(props, status === "ready" ? send : null);
  if (status === "failed") return null;
  return (
    <WebView<object>
      key={generation}
      ref={ref}
      style={{ flex: 1, backgroundColor: fogStyle.deep }}
      source={{ html: mapDocument, baseUrl: "https://wayborn.demo/" }}
      onError={failed}
      onContentProcessDidTerminate={failed}
      onRenderProcessGone={failed}
      onMessage={(event) => {
        if (event.nativeEvent.data === "wayborn-ready") return dispatch({ generation, type: "ready" });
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
