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
    petTrip,
    discovery,
    territory,
    capture,
    loopStart,
    colour,
    retryTiles = 0,
  } = props;
  const { top, bottom } = insets ?? {};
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
        insets: top === undefined || bottom === undefined ? undefined : { top, bottom },
      }),
    );
  }, [point, path, segments, phase, weak, top, bottom, recenter, focus, pixel, reduceMotion, look, pet, send]);

  useEffect(() => {
    send?.({ type: "wayborn-pet", pet: petTrip ? { ...petTrip, colour } : null });
  }, [petTrip, colour, send]);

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
    send?.({ type: "wayborn-territory-layer", territory: territory ?? [] });
  }, [territory, send]);
  useEffect(() => {
    send?.({ type: "wayborn-capture", capture: capture ?? null });
  }, [capture, send]);
  const { latitude, longitude } = loopStart ?? {};
  useEffect(() => {
    send?.({ type: "wayborn-loop-start", start: latitude === undefined || longitude === undefined ? null : [latitude, longitude] });
  }, [latitude, longitude, send]);
}
