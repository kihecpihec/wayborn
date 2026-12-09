import React, { useEffect, useRef, useState } from "react";
import { locationMessage, type MapProps } from "./mapMessages";
import { mapDocument } from "./mapDocument";
export default function MapView(props: MapProps) {
  const { point, path, segments, phase, weak, insets, recenter, pixel, discovery, reduceMotion } = props;
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const top = insets?.top;
  const bottom = insets?.bottom;
  const attribution = insets?.attribution;
  useEffect(() => {
    if (loaded)
      frame.current?.contentWindow?.postMessage(
        locationMessage({
          point, path, segments, phase, weak, recenter, pixel, reduceMotion,
          insets: top === undefined || bottom === undefined ? undefined : { top, bottom, attribution },
        }),
        "*",
      );
  }, [point, path, segments, phase, weak, top, bottom, attribution, recenter, pixel, reduceMotion, loaded]);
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
