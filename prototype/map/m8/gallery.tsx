import React, { useState } from "react";
import { AppRegistry, Image, Pressable, ScrollView, Switch, useWindowDimensions, View } from "react-native";
import { AppFonts, AppText as T, Icon, color as c, Button, type IconName } from "../src/ui";
import { Frontier } from "./Frontier";
import { screens, type Screen } from "./fixtures";
import { dawn, dusk } from "./art";
import { row } from "./pieces";
const groups = ["Competition", "Season & rewards", "Other states"];
const ids = Object.keys(screens) as Screen[];
const icons: IconName[] = [
  "flag",
  "shield",
  "person",
  "friends",
  "info",
  "show",
  "timer",
  "map",
  "sparkles",
  "history",
  "star",
  "verified",
  "owned",
  "shirt",
];
const params = new URLSearchParams(location.search);
const direct = params.get("screen") as Screen;
const initial = ids.includes(direct) ? direct : "overview";
const directions = ["Summit", "Field guide"];
function Gallery() {
  const { width, height } = useWindowDimensions();
  const mobile = width < 760;
  const [menu, showMenu] = useState(false);
  const [stack, setStack] = useState<Screen[]>([initial]);
  const screen = stack[stack.length - 1];
  const [guildView, setGuildView] = useState<Screen>(initial === "solo" || initial === "late" ? initial : "guilds");
  const [compact, choose] = useState(params.get("style") === "compact");
  const [still, reduce] = useState(matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [global, setGlobal] = useState(false);
  const [mode, setMode] = useState("Walk");
  const [round, selectRound] = useState(3);
  const [item, selectItem] = useState([1, 2].includes(Number(params.get("item"))) ? Number(params.get("item")) : 0);
  const [replay, setReplay] = useState(0);
  function go(id: Screen) {
    if (id === "solo" || id === "late") setGuildView(id);
    const boards = ["guilds", "individual", "solo", "late"];
    if (boards.includes(id) && boards.includes(screen)) setStack([...stack.slice(0, -1), id]);
    else setStack([...stack, id]);
  }
  function pick(id: Screen) {
    setStack([id]);
    setGuildView(id === "solo" || id === "late" ? id : "guilds");
    setMode("Walk");
    selectRound(3);
    selectItem(0);
    showMenu(false);
    setReplay(replay + 1);
  }
  function back() {
    if (stack.length > 1) setStack(stack.slice(0, -1));
    else pick("overview");
  }
  const variant = ["overview", "guilds", "individual", "results", "review", "archive"].includes(screen);
  const panel = (
    <View style={{ gap: 14 }}>
      <T variant="overline" tone="textTertiary">
        Art direction
      </T>
      {directions.map((label, i) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityState={{ selected: compact === !!i }}
          onPress={() => {
            choose(!!i);
            if (!variant) pick("guilds");
            showMenu(false);
          }}
          style={[
            row,
            {
              padding: 9,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: compact === !!i ? c.accent : c.strokeSheet,
              backgroundColor: compact === !!i ? c.accentTint : c.surfaceRaised,
            },
          ]}
        >
          <Image source={{ uri: i ? dusk : dawn }} style={{ width: 64, height: 54, borderRadius: 9 }} />
          <View style={{ flex: 1 }}>
            <T variant="cardTitle">{label}</T>
            <T variant="caption" tone="textSecondary">
              {i ? "Compact list" : "Scenic podium"}
            </T>
          </View>
          {compact === !!i && <Icon name="check" color={c.accent} size={18} />}
        </Pressable>
      ))}
      <T tone="textSecondary" variant="subtitle">
        {variant ? "Compare both layouts on this screen." : "Choose a direction to open the standings."}
      </T>
      <View style={[row, { marginTop: 8, justifyContent: "space-between" }]}>
        <T variant="sectionHeader">Reduce motion</T>
        <Switch
          value={still}
          accessibilityLabel="Reduce motion"
          onValueChange={reduce}
          trackColor={{ false: c.tileNeutral, true: c.success }}
        />
      </View>
      <Button
        label="Replay screen"
        icon="retry"
        variant="secondary"
        onPress={() => {
          setReplay(replay + 1);
          showMenu(false);
        }}
      />
      <T tone="textTertiary" variant="subtitle">
        Local preview · Synthetic data
      </T>
    </View>
  );
  const sidebar = (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 24, gap: 2 }}>
      <View style={[row, { marginBottom: 12 }]}>
        <Image source={require("../assets/wayborn-icon.png")} style={{ width: 44, height: 44, borderRadius: 12 }} />
        <View>
          <T variant="title">Wayborn</T>
          <T tone="textAccent" variant="overline">
            M8 design gallery
          </T>
        </View>
      </View>
      {width < 1040 && panel}
      {ids.map((id, i) => (
        <React.Fragment key={id}>
          {[0, 6, 14].includes(i) && (
            <T style={{ marginTop: 22, marginBottom: 6, paddingLeft: 12 }} variant="overline" tone="textTertiary">
              {groups[[0, 6, 14].indexOf(i)]}
            </T>
          )}
          <Pressable
            onPress={() => pick(id)}
            accessibilityRole="button"
            accessibilityState={{ selected: screen === id }}
            style={({ pressed }) => [
              row,
              {
                minHeight: 44,
                paddingHorizontal: 12,
                borderRadius: 12,
                backgroundColor: screen === id ? c.accentTint : pressed ? c.surfaceRaised : undefined,
              },
            ]}
          >
            <Icon name={icons[i] ?? "layers"} size={18} color={screen === id ? c.accent : c.textTertiary} />
            <T variant="sectionHeader" tone={screen === id ? "textAccent" : "textSecondary"}>
              {screens[id]}
            </T>
          </Pressable>
        </React.Fragment>
      ))}
    </ScrollView>
  );
  return (
    <View
      style={{
        flex: 1,
        flexDirection: mobile ? "column" : "row",
        alignItems: "center",
        justifyContent: "center",
        gap: mobile ? 0 : width > 1180 ? 64 : 24,
        backgroundColor: c.backgroundDeep,
        backgroundImage:
          "radial-gradient(ellipse at center, " + c.backgroundGlow + ", " + c.backgroundDeep + " 68%)",
      }}
    >
      {mobile && !direct && (
        <Pressable accessibilityRole="button" onPress={() => showMenu(!menu)} style={[row, { height: 44 }]}>
          <Icon name={menu ? "close" : "layers"} size={16} />
          <T variant="chip">{menu ? "Close gallery" : "M8 gallery  ·  " + screens[screen]}</T>
        </Pressable>
      )}
      {(!mobile || menu) && (
        <View style={{ width: mobile ? "86%" : 246, height: mobile ? "90%" : "100%" }}>{sidebar}</View>
      )}
      {(!mobile || !menu) && (
        <View
          testID="frame"
          style={
            mobile
              ? { width: "100%", flex: 1 }
              : {
                  width: 390,
                  height: Math.min(height - 32, 844),
                  borderRadius: 36,
                  overflow: "hidden",
                  boxShadow: "0 0 0 5px " + c.strokeGlass + ", 0 22px 70px " + c.shadowSheet,
                }
          }
        >
          <Frontier
            key={replay + "-" + compact}
            {...{
              guildView,
              mode,
              setMode,
              go,
              back,
              screen,
              compact,
              still,
              global,
              setGlobal,
              round,
              selectRound,
              item,
              selectItem,
            }}
          />
        </View>
      )}
      {width >= 1040 && (
        <View style={{ width: 246, gap: 24 }}>
          <View>
            <T variant="overline" tone="textAccent">
              Preview {String(ids.indexOf(screen) + 1).padStart(2, "0")} / {ids.length}
            </T>
            <T variant="title">{screens[screen]}</T>
          </View>
          {panel}
        </View>
      )}
    </View>
  );
}
AppRegistry.registerComponent(
  "M8",
  () =>
    function Root() {
      return (
        <AppFonts>
          <Gallery />
        </AppFonts>
      );
    },
);
AppRegistry.runApplication("M8", {
  initialProps: {},
  rootTag: document.getElementById("root") as unknown as import("react-native").RootTag,
});
