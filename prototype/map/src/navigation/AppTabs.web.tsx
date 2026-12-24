import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "expo-router/build/layouts/Tabs";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, color, haptics, Icon } from "../ui";
import { primaryTabs } from "./tabs";

/**
 * Web fallback. Browsers have no system tab bar, so the web build draws the Journeys
 * tab bar (design/journeys "Tab bar"): a 360 × 63 navy capsule with 28 pt corners,
 * 15 pt from the screen edges and 34 pt above the bottom. Five 72 pt items, a 20 pt
 * icon 10 pt from the top and a Signika Bold 12 label centred 44 pt from the top, mint
 * when selected. The banner is pinned inside each non-Map screen (TabScreen), as on
 * Android and iOS before 26.
 */
const BAR = { height: 63, side: 15, bottom: 34, radius: 28 };

function JourneysTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  return (
    <View style={styles.bar}>
      <View testID="tab-bar" style={styles.capsule} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const tab = primaryTabs.find((t) => t.name === route.name);
          if (!tab) return null;
          const selected = state.index === index;
          const tint = selected ? color.success : color.textSecondary;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              aria-selected={selected}
              accessibilityLabel={tab.title}
              onPress={() => {
                haptics.selection();
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={styles.item}
            >
              <View style={styles.icon}>
                <Icon name={tab.icon} size={20} color={tint} weight="regular" />
              </View>
              <AppText variant="tabLabel" chrome align="center" numberOfLines={1} style={[styles.label, { color: tint }]}>
                {tab.title}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function AppTabs() {
  return (
    <Tabs tabBar={(props) => <JourneysTabBar {...props} />} screenOptions={{ headerShown: false }}>
      {primaryTabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: color.background, paddingHorizontal: BAR.side, paddingBottom: BAR.bottom },
  capsule: {
    height: BAR.height,
    flexDirection: "row",
    justifyContent: "center",
    borderRadius: BAR.radius,
    backgroundColor: color.surfaceCard,
  },
  item: { width: 72, height: BAR.height, alignItems: "center" },
  icon: { marginTop: 10, width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  // Label box 22 pt tall from y 33 (centre 44).
  label: { position: "absolute", top: 33, left: 0, right: 0, height: 22, lineHeight: 22 },
});
