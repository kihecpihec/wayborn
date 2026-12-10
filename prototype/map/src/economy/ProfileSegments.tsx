// PRF-01 Achievements and Records. Neither segment is designed yet: both reuse the goal card and the
// grouped list (docs/m5-economy.md). Only confirmed server data is shown.
import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { itemIcon } from "../avatar/sprites";
import { formatArea, formatDistance, placesArea } from "../progressDisplay";
import { AppText, CoinAmount, ListGroup, ListRow, ProgressTrack, RaisedSurface, color } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { grouped } from "./model";
import { OfflineNotice } from "./OfflineNotice";

export function AchievementList() {
  const economy = useEconomy();
  const view = economy.achievements;
  if (!view) return <OfflineNotice what="your achievements" />;
  const unlocked = view.achievements.filter((a) => a.unlockedAt !== null).length;
  return (
    <View style={styles.list} testID="achievements">
      <AppText variant="status" tone="textSecondary">{`${unlocked} of ${view.achievements.length} unlocked`}</AppText>
      {view.achievements.map((a) => {
        const done = a.unlockedAt !== null;
        const progress = done ? a.target : Math.min(a.progress, a.target);
        const value =
          a.metric === "distance_m"
            ? `${formatDistance(progress)} / ${formatDistance(a.target)}`
            : `${grouped(progress)} / ${grouped(a.target)}`;
        const item = a.unlockItem ? economy.state?.catalog.find((c) => c.id === a.unlockItem) : undefined;
        return (
          <RaisedSurface key={a.id} style={styles.card} testID={`achievement-${a.id}`}>
            <View style={styles.tile}>
              <Image source={a.unlockItem ? itemIcon(a.unlockItem) : goalIcon(a.icon)} resizeMode="contain" style={styles.icon} />
            </View>
            <View style={styles.grow}>
              <AppText variant="cardTitle">{a.title}</AppText>
              <AppText variant="caption" tone="textSecondary">
                {item ? `${a.description} · Unlocks ${item.name}` : a.description}
              </AppText>
              <ProgressTrack value={progress} max={a.target} tone={done ? "green" : "gold"} label={`${a.title}: ${value}`} />
              <AppText variant="caption" tone={done ? "textSuccess" : "textSecondary"}>
                {done ? `Unlocked ${new Date(a.unlockedAt!).toLocaleDateString()}` : value}
              </AppText>
            </View>
            {a.coins > 0 ? <CoinAmount amount={a.coins} size={16} muted={!done} /> : null}
          </RaisedSurface>
        );
      })}
    </View>
  );
}

const MODES = [
  { mode: "walk", label: "Walking" },
  { mode: "run", label: "Running" },
  { mode: "cycle", label: "Cycling" },
] as const;

export function RecordList() {
  const { records } = useEconomy();
  if (!records) return <OfflineNotice what="your records" />;
  return (
    <View style={styles.list} testID="records">
      <ListGroup>
        <ListRow icon="route" iconFill={color.tileBlue} label="Distance, confirmed" value={formatDistance(records.distanceM)} testID="profile-distance" />
        <ListRow icon="flag" iconFill={color.tileGreen} label="Longest adventure" value={formatDistance(records.longestM)} />
        <ListRow icon="place" iconFill={color.tileNeutral} label="Discovered, lifetime" value={formatArea(placesArea(records.discoveredCells))} />
        <ListRow icon="shield" iconFill={color.tileNeutral} label="Territory held now" value={formatArea(placesArea(records.territoryCells))} />
      </ListGroup>
      <ListGroup>
        {MODES.map(({ mode, label }) => (
          <ListRow
            key={mode}
            icon={mode}
            iconFill={color.tileBlue}
            label={label}
            value={`${records.byMode[mode].adventures} · ${formatDistance(records.byMode[mode].distanceM)}`}
            accessibilityLabel={`${label}: ${records.byMode[mode].adventures} adventures, ${formatDistance(records.byMode[mode].distanceM)}`}
          />
        ))}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: { flexDirection: "row", gap: 12, padding: 14, alignItems: "flex-start" },
  tile: { width: 56, height: 56, borderRadius: 18, backgroundColor: "#24406a", alignItems: "center", justifyContent: "center" },
  icon: { width: 44, height: 44 },
  grow: { flex: 1, gap: 6 },
});
