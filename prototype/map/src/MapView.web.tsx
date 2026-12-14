import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useMapMessages } from "./useMapMessages";
import { territoryPress, type MapProps } from "./mapMessages";
import { mapDocument } from "./mapDocument";
export default function MapView(props: MapProps) {
  const { onTerritoryPress } = props;
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const send = useCallback((message: object) => frame.current?.contentWindow?.postMessage(message, "*"), []);
  useMapMessages(props, loaded ? send : null);
  useLayoutEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data === "wayborn-ready") return setLoaded(true);
      const owner = territoryPress(event.data);
      if (owner) onTerritoryPress?.(owner);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [onTerritoryPress]);
  return (
    <iframe
      ref={frame}
      title="Wayborn map"
      srcDoc={mapDocument}
      onLoad={() => setLoaded(true)}
      style={{ width: "100%", height: "100%", border: 0 }}
    />
  );
}
