// PRF-01 "Recently collected": the newest four items and the way to the whole collection.
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { AppText, Icon, ItemTile, RaisedSurface, color } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { OfflineNotice } from "./OfflineNotice";

export function CollectionPreview() {
  const router = useRouter();
  const economy = useEconomy();
  const state = economy.state;
  if (!state) return <OfflineNotice />;
  const order = new Map(state.catalog.map((item) => [item.id, item.sortOrder]));
  const recent = [...state.inventory]
    .sort((a, b) => b.acquiredAt - a.acquiredAt || (order.get(a.itemId) ?? 0) - (order.get(b.itemId) ?? 0))
    .slice(0, 4);
  return (
    <RaisedSurface style={styles.card}>
      <Pressable
        testID="open-collection"
        accessibilityRole="button"
        accessibilityLabel={`Collection, ${state.inventory.length} of ${state.catalog.length} collected`}
        onPress={() => router.push("/profile/collection")}
        style={styles.head}
      >
        <AppText variant="sectionHeader" style={styles.grow}>
          Recently collected
        </AppText>
        <AppText variant="status" tone="textSecondary">{`${state.inventory.length} of ${state.catalog.length}`}</AppText>
        <Icon name="chevronRight" size={18} color={color.textSecondary} />
      </Pressable>
      <View style={styles.row}>
        {recent.map(({ itemId }) => (
          <ItemTile
            key={itemId}
            size="small"
            source={itemIcon(itemId)}
            name={state.catalog.find((item) => item.id === itemId)?.name ?? itemId}
            state="owned"
            onPress={() => router.push(`/item/${itemId}`)}
          />
        ))}
      </View>
    </RaisedSurface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 24 },
  grow: { flex: 1 },
  row: { flexDirection: "row", gap: 8 },
});
