// "Who can see this adventure" for a confirmed capture (D25 points 3 and 4). Private is the default; Friends
// shares a shape-only zone snapshot. The shape is made here from the player's own cells and checked by the
// server. Nothing changes unless the server confirms it.
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, Button, Icon, color } from "../ui";
import { zoneBlocks } from "../territory/overlay";
import { encodeSilhouette, silhouetteUsable, SILHOUETTE_COLUMNS, SILHOUETTE_ROWS } from "./model";
import { useLoad, useSocial } from "./SocialProvider";
import type { Audience } from "./types";

export function ShareRow({ expeditionId, cells = [] }: { expeditionId: string; cells?: readonly string[] }) {
  const { api } = useSocial();
  const current = useLoad(() => api.audience(expeditionId), expeditionId);
  const [audience, setAudience] = useState<Audience | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shape = useMemo(() => encodeSilhouette(zoneBlocks(cells, SILHOUETTE_COLUMNS, SILHOUETTE_ROWS)), [cells]);
  const shown: Audience = audience ?? current.data?.audience ?? "private";
  // Any confirmed adventure can be shared; only one that captured ground carries a shape.
  const zone = cells.length > 0 && silhouetteUsable(shape);
  const change = async (next: Audience) => {
    setBusy(true);
    const result = await api.setAudience(expeditionId, next, next === "friends" && zone ? shape : undefined);
    setBusy(false);
    if (result?.status === "ok") {
      setAudience(next);
      setError("");
    } else {
      setError(
        result?.status === "no_display_name" ? "Choose a display name in Profile before sharing." : result ? "This adventure can't be shared." : "Can't reach Wayborn. Who can see it did not change.",
      );
    }
  };
  if (!current.data && !audience) return current.status === "offline"
    ? <Button variant="secondary" label="Retry sharing status" onPress={() => void current.reload()} />
    : <AppText tone="textSecondary">Checking sharing…</AppText>;
  return (
    <View style={styles.box} testID="share-row">
      <Pressable style={styles.head} accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(!expanded)}>
        <Icon name={shown === "friends" ? "friends" : "lock"} size={20} color={color.textSecondary} />
        <AppText variant="rowLabel" style={styles.grow}>{shown === "friends" ? "Friends can see this adventure" : "Only you can see this"}</AppText>
        <Icon name="chevronRight" size={18} color={color.textSecondary} />
      </Pressable>
      {expanded && <>
      <AppText variant="caption" tone="textSecondary">
        {shown === "friends"
          ? `Friends see ${zone ? "a zone shape, " : ""}time, distance, places found and your name. Your route and location stay private.`
          : `Share ${zone ? "a shape-only zone snapshot and " : ""}a summary with your friends. You can stop any time.`}
      </AppText>
      <Button
        variant="secondary"
        label={shown === "friends" ? "Stop sharing" : "Share with friends"}
        icon={shown === "friends" ? "hide" : "friends"}
        loading={busy}
        disabled={busy || current.status === "loading"}
        onPress={() => void change(shown === "friends" ? "private" : "friends")}
      />
      </>}
      {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
    </View>
  );
}
const styles = StyleSheet.create({ box: { gap: 8 }, head: { minHeight:44, flexDirection: "row", alignItems: "center", gap: 8 }, grow: { flex: 1 } });
