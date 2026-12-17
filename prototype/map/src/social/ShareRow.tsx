// D25: the server decides the audience of each confirmed adventure.
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, Button, FlatRow } from "../ui";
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
  const shown = audience ?? current.data?.audience;
  // Any confirmed adventure can be shared; only one that captured ground carries a shape.
  const zone = cells.length > 0 && silhouetteUsable(shape);
  if (!shown)
    return (
      <View style={styles.box} testID="share-row">
        <AppText accessibilityLiveRegion="polite">
          {current.status === "loading" ? "Checking who can see this…" : "Couldn’t check who can see this adventure."}
        </AppText>
        {current.status !== "loading" && (
          <Button variant="secondary" label="Retry sharing check" onPress={() => void current.reload()} />
        )}
      </View>
    );
  const change = async (next: Audience) => {
    setBusy(true);
    const result = await api.setAudience(expeditionId, next, next === "friends" && zone ? shape : undefined);
    setBusy(false);
    if (result?.status === "ok" && result.audience === next) {
      setAudience(next);
      setError("");
    } else {
      setAudience(null);
      void current.reset();
      setError(
        result?.status === "no_display_name"
          ? "Choose a display name in Profile before sharing."
          : result
            ? "This adventure can't be shared."
            : "Couldn’t confirm the sharing change.",
      );
    }
  };
  return (
    <View style={styles.box} testID="share-row">
      <FlatRow
        icon={shown === "friends" ? "friends" : "lock"}
        title={shown === "friends" ? "Shared with friends" : "Only you can see this"}
        height={60}
        onPress={() => setExpanded(!expanded)}
        accessibilityHint={expanded ? "Hides the sharing choice" : "Shows the sharing choice"}
        expanded={expanded}
      />
      {expanded && (
        <>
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
        </>
      )}
      {error ? (
        <AppText accessibilityLiveRegion="polite" tone="textDanger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  box: { gap: 8 },
});
