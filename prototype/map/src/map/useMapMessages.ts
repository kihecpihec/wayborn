import { useEffect } from "react";
import { locationMessage, type MapProps } from "./mapMessages";

// Keep the large confirmed layer off the bridge when only the live track changes.
export function useMapMessages(props: MapProps, send: ((message: object) => void) | null) {
  const {
    point,
    path,
    segments,
    phase,
    weak,
    insets,
    recenter,
    focus,
    pixel,
    reduceMotion,
    look,
    pet,
    petCapture,
    discovery,
    territory,
    capture,
    retryTiles = 0,
  } = props;
  const { top, bottom, attribution, compact } = insets ?? {};
  useEffect(() => {
    send?.(
      locationMessage({
        point,
        path,
        segments,
        phase,
        weak,
        recenter,
        focus,
        pixel,
        reduceMotion,
        look,
        pet,
        insets: top === undefined || bottom === undefined ? undefined : { top, bottom, attribution, compact },
      }),
    );
  }, [point, path, segments, phase, weak, top, bottom, attribution, compact, recenter, focus, pixel, reduceMotion, look, pet, send]);

  useEffect(() => {
    send?.({ type: "wayborn-pet", pet: petCapture ?? null });
  }, [petCapture, send]);

  const { confirmed, provisional } = discovery ?? {};
  useEffect(() => {
    if (confirmed) send?.({ type: "wayborn-discovery", discovery: { confirmed } });
  }, [confirmed, send]);
  useEffect(() => {
    if (provisional) send?.({ type: "wayborn-discovery", discovery: { provisional } });
  }, [provisional, send]);
  useEffect(() => {
    if (retryTiles > 0) send?.({ type: "wayborn-retry-tiles" });
  }, [retryTiles, send]);
  useEffect(() => {
    send?.({ type: "wayborn-territory-layer", territory: territory ?? [], capture: capture ?? null });
  }, [territory, capture, send]);
}
