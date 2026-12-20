// D25: the server decides the audience of each confirmed adventure.
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ActionSheet, AppText, Button, FlatRow, color } from "../ui";
import { zoneBlocks } from "../territory/overlay";
import { encodeSilhouette, silhouetteUsable, SILHOUETTE_COLUMNS, SILHOUETTE_ROWS } from "./model";
import { useLoad, useSocial } from "./SocialProvider";
import type { Audience } from "./types";

/** Who can see a confirmed adventure; the row opens "Share this walk" with Friends and Private (design/journeys E12). */
export function ShareRow({ expeditionId, cells = [], outing = "adventure" }: { expeditionId: string; cells?: readonly string[]; outing?: string }) {
  const { api } = useSocial();
  const current = useLoad(() => api.audience(expeditionId), expeditionId);
  const [audience, setAudience] = useState<Audience | null>(null);
  const [open, setOpen] = useState(false);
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
        ruled
        small
        icon={shown === "friends" ? "friends" : "lock"}
        iconSize={24}
        iconColor={color.info}
        title={shown === "friends" ? "Shared with friends" : "Only you can see this"}
        onPress={() => setOpen(true)}
        accessibilityHint="Chooses who can see this adventure"
        disabled={busy}
      />
      <ActionSheet
        testID="share-sheet"
        title={`Share this ${outing}`}
        open={open}
        onClose={() => setOpen(false)}
        actions={[
          { label: "Friends", icon: "friends", onPress: () => void (shown !== "friends" && change("friends")) },
          { label: "Private", icon: "lock", onPress: () => void (shown !== "private" && change("private")) },
        ]}
      />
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
