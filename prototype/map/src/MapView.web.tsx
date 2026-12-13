import React, { useEffect, useRef, useState } from "react";
import { locationMessage, territoryPress, type MapProps } from "./mapMessages";
import { mapDocument } from "./mapDocument";
export default function MapView(props: MapProps) {
  const { point, path, segments, phase, weak, insets, recenter, focus, pixel, discovery, reduceMotion, territory, capture, onTerritoryPress, look } = props;
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const top = insets?.top;
  const bottom = insets?.bottom;
  const attribution = insets?.attribution;
  useEffect(() => {
    if (loaded)
      frame.current?.contentWindow?.postMessage(
        locationMessage({
          point, path, segments, phase, weak, recenter, focus, pixel, reduceMotion, look,
          insets: top === undefined || bottom === undefined ? undefined : { top, bottom, attribution },
        }),
        "*",
      );
  }, [point, path, segments, phase, weak, top, bottom, attribution, recenter, focus, pixel, reduceMotion, look, loaded]);
  useEffect(() => {
    if (loaded && discovery)
      frame.current?.contentWindow?.postMessage({ type: "wayborn-discovery", discovery }, "*");
  }, [discovery, loaded]);
  useEffect(() => {
    if (loaded)
      frame.current?.contentWindow?.postMessage(
        { type: "wayborn-territory-layer", territory: territory ?? [], capture: capture ?? null }, "*");
  }, [territory, capture, loaded]);
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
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
