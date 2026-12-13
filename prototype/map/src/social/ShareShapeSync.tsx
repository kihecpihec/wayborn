// Automatic sharing starts an adventure as a summary on the server; the zone shape is drawn here, from this phone's
// own cells (D25 point 4), and attached afterwards. Raw cells never leave the phone. It runs when the app opens, comes
// back to the foreground, or a new capture arrives, and never blocks anything: a server that cannot be reached leaves
// the summary as it is and is tried again next time.
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { zoneBlocks } from "../territory/overlay";
import { useWalkSession } from "../WalkSession";
import { encodeSilhouette, SILHOUETTE_COLUMNS, SILHOUETTE_ROWS, silhouetteUsable } from "./model";
import { useSocial } from "./SocialProvider";

export function ShareShapeSync() {
  const { api } = useSocial();
  const { walks } = useWalkSession();
  const captures = walks.captures;
  const tried = useRef(new Set<string>());
  useEffect(() => {
    let live = true;
    const run = async () => {
      const pending = await api.shapesPending();
      if (!live || !pending) return;
      for (const id of pending) {
        const cells = captures[id];
        if (!cells?.length || tried.current.has(id)) continue;
        const shape = encodeSilhouette(zoneBlocks(cells, SILHOUETTE_COLUMNS, SILHOUETTE_ROWS));
        tried.current.add(id);
        if (silhouetteUsable(shape)) await api.attachShape(id, shape);
      }
    };
    void run();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        tried.current.clear();
        void run();
      }
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [api, captures]);
  return null;
}
