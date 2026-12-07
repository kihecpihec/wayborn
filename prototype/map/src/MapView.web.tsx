import React, { useEffect, useRef, useState } from "react";
import type { MapProps } from "./MapView";
import { mapDocument } from "./mapDocument";
export default function MapView({ point, path, recenter, pixel, discovery }: MapProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (loaded)
      frame.current?.contentWindow?.postMessage(
        { type: "wayborn-location", point, path, recenter, pixel },
        "*",
      );
  }, [point, path, recenter, pixel, loaded]);
  useEffect(() => {
    if (loaded && discovery)
      frame.current?.contentWindow?.postMessage({ type: "wayborn-discovery", discovery }, "*");
  }, [discovery, loaded]);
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
