// The flat layout of the simplified screens (design/simplicity): rows without card
// backgrounds, one quiet rule between groups, a row of three figures and short section
// heads. Presentational: values and callbacks only.
import type { ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { AppText, type AppTextProps } from "./AppText";
import { Tap, Turn } from "./motion";
import { haptics } from "./haptics";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { usePlaceTheme } from "./placeTheme";
import { color, layout } from "./tokens";

export type FlatRowProps = {
  title: string;
  /** Parts are split by a thin metadata rule: "Level 20 | Outfit unlocked" (design/journeys 29). */
  detail?: string | readonly string[];
  detailTone?: "textSecondary" | "textSuccess" | "textAccent" | "textDanger";
  /** An interface icon. Pixel art, portraits and emblems go in `leading`. */
  icon?: IconName;
  /** Ruled rows: 20 pt by default; 24 pt for the share row (design/journeys 29). */
  iconSize?: number;
  iconColor?: string;
  leading?: ReactNode;
  value?: string;
  valueTone?: "textSecondary" | "textSuccess" | "textAccent" | "textDanger";
  /** design/journeys 06: a short status on the title's line, before the chevron ("Pending", "+240 XP"). */
  status?: { label: string; tone: "textSecondary" | "textSuccess" | "textAccent" | "textDanger" };
  /** Extra content before the chevron. Give the row an `accessibilityLabel` that says it. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Defaults to shown for rows that open something. */
  chevron?: boolean;
  destructive?: boolean;
  /** Minimum row height; settings rows are taller than the rest. 56, or 52 when ruled. */
  height?: number;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** A row that discloses content under it: the chevron turns and the state is announced. */
  expanded?: boolean;
  /** One choice of a set: announced as a radio button. */
  checked?: boolean;
  /** The 16 pt title of reward and item lists. */
  small?: boolean;
  /**
   * Journeys link row (design/journeys 01): 52 pt, 20 pt icon, Inter Bold 15 title and a
   * rule under the title that stops at the row's end. With `small` the title is Inter Bold 16
   * (the reward and share rows of design/journeys 29).
   */
  ruled?: boolean;
  /** Where a ruled row's text and rule start: 41 after a 20 pt icon, 42 after 24 pt, 58 after art. */
  ruleInset?: number;
  /** A ruled row without its rule: the last row of a list (design/journeys 38 "Delete account"). */
  rule?: boolean;
};

export function FlatRow({
  title, detail, detailTone = "textSecondary", icon, leading, value, valueTone = "textSecondary",
  trailing, onPress, chevron = !!onPress, destructive = false, height, disabled = false,
  testID, accessibilityLabel, accessibilityHint, expanded, checked, small = false, ruled = false,
  iconSize, iconColor, ruleInset, status, rule = true,
}: FlatRowProps) {
  const place = usePlaceTheme();
  const quiet = place?.textSecondary ?? color.textSecondary;
  const parts = detail === undefined ? [] : typeof detail === "string" ? [detail] : detail;
  const size = iconSize ?? (ruled ? 20 : 22);
  const inset = ruleInset ?? (icon ? (size > 20 ? 42 : 41) : 58);
  const iconView = icon ? (
    <Icon name={icon} size={size} color={destructive ? color.danger : (iconColor ?? quiet)} />
  ) : null;
  const rowStyle = [styles.row, { minHeight: height ?? (ruled ? 52 : 56) }, ruled && styles.ruledRow, disabled && styles.disabled];
  const content = (
    <>
      {ruled ? (
        // The slot ends where the title and the rule start.
        <View style={{ width: inset }}>
          {iconView ? <View style={{ marginLeft: Math.round((32 - size) / 2) }}>{iconView}</View> : leading}
        </View>
      ) : icon ? (
        <View style={styles.icon}>{iconView}</View>
      ) : (
        leading
      )}
      <View style={ruled ? styles.ruledText : styles.text}>
        <AppText
          variant={ruled ? (small ? "rewardTitle" : "rowTitle") : small ? "cardTitle" : "listTitle"}
          tone={destructive ? "textDanger" : "textPrimary"}
        >
          {title}
        </AppText>
        {parts.length === 1 ? (
          <AppText variant={ruled ? "rowNote" : "rowDetail"} tone={detailTone}>
            {parts[0]}
          </AppText>
        ) : parts.length ? (
          <View style={styles.detail}>
            {parts.map((part, i) => (
              <View key={i} style={styles.detailPart}>
                {i > 0 && <View style={[styles.detailRule, { backgroundColor: quiet }]} />}
                <AppText variant={ruled ? "rowNote" : "rowDetail"} tone={detailTone} style={styles.detailText}>
                  {part}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {value ? (
        <AppText variant="link" tone={valueTone} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {status ? (
        <AppText variant="rowStatus" tone={status.tone} numberOfLines={1} style={[styles.status, { marginTop: ((height ?? 52) - 46) / 2 }]}>
          {status.label}
        </AppText>
      ) : null}
      {trailing}
      {chevron ? (
        <Turn on={!!expanded}>
          <Icon name="chevronRight" size={ruled ? 16 : 18} color={quiet} />
        </Turn>
      ) : null}
      {ruled && rule && <View style={[styles.rowRule, { left: inset }, place && { backgroundColor: place.separator }]} />}
    </>
  );
  const label = accessibilityLabel ?? [title, ...parts, value, status?.label].filter(Boolean).join(", ");
  if (!onPress) {
    // A row without its own action: an action in `trailing` stays separately reachable.
    return (
      <View testID={testID} style={rowStyle} accessible={!trailing} accessibilityRole={trailing ? undefined : "text"}
        accessibilityLabel={trailing ? undefined : label} accessibilityHint={accessibilityHint}>
        {content}
      </View>
    );
  }
  return (
    <Tap
      testID={testID}
      disabled={disabled}
      accessibilityRole={checked !== undefined ? "radio" : "button"}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, expanded, checked }}
      aria-expanded={expanded}
      aria-checked={checked}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={rowStyle}
    >
      {content}
    </Tap>
  );
}

type NoteTone = "textSecondary" | "textSuccess" | "textAccent" | "textDanger";
/** Centres the 17.5 pt note on the 24 pt name line of a centred 46 pt (name and detail) or 24 pt text block. */
const noteTop = (height: number, detail: boolean) => (height - (detail ? 46 : 24)) / 2 + 12 - 8.75;

/**
 * A reward or item row (design/journeys 15, 17, 18, 32): 44 pt pixel art, an Inter Bold 16 name over its
 * metadata, a Bold 14 note on the name's line ("Owned", "Next", "+5 coins") and the rule from x 58.
 */
export function ArtRow({ art, note, ...row }: Omit<FlatRowProps, "leading" | "trailing" | "ruled" | "small" | "icon" | "value"> & {
  art: ImageSourcePropType;
  note?: { label: string; tone: NoteTone };
}) {
  return (
    <FlatRow {...row} ruled small
      accessibilityLabel={row.accessibilityLabel ?? [row.title, ...(row.detail === undefined ? [] : typeof row.detail === "string" ? [row.detail] : row.detail), note?.label].filter(Boolean).join(", ")}
      leading={<Image source={art} resizeMode="contain" style={[styles.art, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />}
      trailing={note ? (
        // Before a chevron the note keeps 8 pt from it; without one it ends at the row's edge (design/journeys 26, P04).
        <AppText variant="headNote" tone={note.tone} numberOfLines={1}
          style={[styles.artNote, { marginTop: noteTop(row.height ?? 52, row.detail !== undefined), marginRight: (row.chevron ?? !!row.onPress) ? 8 : 1 }]}>{note.label}</AppText>
      ) : undefined} />
  );
}

/**
 * A rounded note with a leading icon (design/journeys 06 "Saved on this device…", 43 "Friends can see…"):
 * 354 pt wide on a 390 pt screen, Inter SemiBold 14 beside a 20 pt icon.
 */
export function InfoNotice({ icon, iconColor = color.accent, text, minHeight, alert, testID, textStyle }: {
  icon: IconName;
  iconColor?: string;
  text: string;
  minHeight?: number;
  textStyle?: StyleProp<TextStyle>;
  /** Announces the text as an alert. Only the text carries the role: on web the icon is a glyph that must not join it. */
  alert?: boolean;
  testID?: string;
}) {
  const place = usePlaceTheme();
  return (
    <View style={[styles.notice, place && { backgroundColor: place.surface }, minHeight ? { minHeight } : null]} testID={testID} accessible={!alert} accessibilityLabel={alert ? undefined : text}>
      <Icon name={icon} size={20} color={iconColor} />
      <AppText
        variant="rowDetail"
        tone="textPrimary"
        style={[styles.noticeText, textStyle]}
        accessibilityRole={alert ? "alert" : undefined}
        accessibilityLiveRegion={alert ? "polite" : undefined}
      >
        {text}
      </AppText>
    </View>
  );
}

type LineTone = "textPrimary" | "textSecondary" | "textAccent" | "textSuccess";
const lineColor: Record<LineTone, string> = {
  textPrimary: color.textPrimary,
  textSecondary: color.textSecondary,
  textAccent: color.accent,
  textSuccess: color.success,
};
/**
 * Facts on one line split by thin rules at 52 % (design/journeys 52 "Beta preseason | Round 1 | 59m left",
 * F05 "Preseason | Round 1", F03 "On the map | Preview only"). The rule takes the text's color.
 */
export function MetaLine({ items, variant = "explanation", tone = "textSecondary", ruleHeight = 15, center = false, style, testID }: {
  items: readonly string[];
  variant?: AppTextProps["variant"];
  tone?: LineTone;
  ruleHeight?: number;
  center?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <View style={[styles.meta, center && styles.metaCenter, style]} testID={testID} accessible accessibilityLabel={items.join(", ")}>
      {items.map((item, i) => (
        <View key={i} style={styles.detailPart}>
          {i > 0 && <View style={[styles.metaRule, { height: ruleHeight, backgroundColor: lineColor[tone] }]} />}
          <AppText variant={variant} tone={tone} style={styles.detailText}>
            {item}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/**
 * Headed paragraphs split by rules (design/journeys F11 to F13): an Inter ExtraBold 18 head in a 29 pt line,
 * Medium 15 text in 18 pt lines centred in a 92 pt block 10 pt under it, and a rule 16 pt below that block.
 */
export function TextBlocks({ blocks, testID }: { blocks: readonly { title: string; body: string }[]; testID?: string }) {
  return (
    <View testID={testID}>
      {blocks.map(({ title, body }, i) => (
        <View key={title} style={i ? styles.blockNext : undefined}>
          <AppText variant="blockHeading" accessibilityRole="header" style={styles.blockTitle}>
            {title}
          </AppText>
          {/* The frames centre the text in its 92 pt block. */}
          <View style={styles.blockBody}>
            <AppText variant="explanation" tone="textSecondary" style={styles.blockText}>
              {body}
            </AppText>
          </View>
          {i < blocks.length - 1 && <View style={styles.blockRule} />}
        </View>
      ))}
    </View>
  );
}

export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  const place = usePlaceTheme();
  return <View style={[styles.rule, place && { backgroundColor: place.separator }, style]} />;
}

/** "Daily · 6h 12m left". `action` makes the right side a gold text button. */
export function BlockHead({ title, note, action, onAction, noteTone = "textSecondary", testID, large = false }: {
  title: string;
  note?: string;
  noteTone?: "textSecondary" | "textSuccess" | "textAccent" | "textInfo";
  action?: string;
  onAction?: () => void;
  testID?: string;
  /** The 19 pt head of a feature section: "Guild race", "Colors". */
  large?: boolean;
}) {
  return (
    <View style={styles.head} testID={testID}>
      <AppText variant={large ? "subheading" : "blockHeading"} accessibilityRole="header" style={styles.grow}>
        {title}
      </AppText>
      {note ? (
        <AppText variant="headNote" tone={noteTone}>
          {note}
        </AppText>
      ) : null}
      {action && onAction ? <TextAction compact={!large} label={action} onPress={onAction} testID={testID && `${testID}-action`} /> : null}
    </View>
  );
}

/** A gold text action beside a title or under content: "Find players", "Mark all read". */
export function TextAction({ label, onPress, testID, tone = "textAccent", accessibilityLabel, disabled, large = false, compact = false }: {
  label: string;
  onPress: () => void;
  testID?: string;
  tone?: "textAccent" | "textDanger" | "textPrimary" | "textSecondary" | "textInfo" | "textSuccess";
  accessibilityLabel?: string;
  disabled?: boolean;
  /** The 17 pt action under a primary button: "Not now". */
  large?: boolean;
  /** The 14 pt action of a section head (design/journeys 06 "Sync now"). */
  compact?: boolean;
}) {
  return (
    <Tap
      testID={testID}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      // The text is short; the hit area is still the full touch target.
      hitSlop={14}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={disabled && styles.disabled}
    >
      <AppText variant={large ? "rewardValue" : compact ? "rowStatus" : "textAction"} tone={tone}>
        {label}
      </AppText>
    </Tap>
  );
}

/** A plain fact: "Google · Connected", or a value that opens its editor when `onPress` is set. */
export function PairRow({ label, value, valueTone = "textPrimary", testID, valueTestID, onPress, accessibilityHint }: {
  label: string;
  value: string;
  valueTone?: "textPrimary" | "textSuccess" | "textSecondary";
  testID?: string;
  valueTestID?: string;
  onPress?: () => void;
  accessibilityHint?: string;
}) {
  const content = (
    <>
      <AppText variant="fieldValue" tone="textSecondary" style={styles.grow}>{label}</AppText>
      <AppText variant="pairValue" tone={valueTone} testID={valueTestID}>{value}</AppText>
    </>
  );
  return onPress ? (
    <Tap testID={testID} accessibilityRole="button" accessibilityLabel={`${label}, ${value}`} accessibilityHint={accessibilityHint}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={styles.pair}>
      {content}
    </Tap>
  ) : (
    <View style={styles.pair} testID={testID} accessible accessibilityLabel={`${label}, ${value}`}>{content}</View>
  );
}

/**
 * A fact on a full-width rule (design/journeys 38, 40, 62, K05): "Google | Connected", "From | 22:00",
 * "Leaflet | BSD-2-Clause". `strong` titles a link row ("OpenStreetMap contributors | ODbL ↗").
 */
export function FactRow({ label, value, valueTone = "textPrimary", height = 54, strong = false, trailingIcon, onPress, testID, valueTestID, accessibilityHint, rule = true, role = "link", children }: {
  label: string;
  value?: string;
  valueTone?: "textPrimary" | "textSuccess" | "textSecondary" | "textAccent";
  height?: number;
  strong?: boolean;
  trailingIcon?: IconName;
  onPress?: () => void;
  testID?: string;
  valueTestID?: string;
  accessibilityHint?: string;
  rule?: boolean;
  /** What a pressable row does: opens a page ("link") or acts here ("button", a time picker). */
  role?: "link" | "button";
  /** A control in place of the value (a time field). */
  children?: ReactNode;
}) {
  const content = (
    <>
      <AppText variant={strong ? "rowTitle" : "cutoffLabel"} tone={strong ? "textPrimary" : "textSecondary"} style={styles.grow}>{label}</AppText>
      {value !== undefined ? (
        <AppText variant={strong ? "introNote" : "cutoffValue"} tone={strong ? "textSecondary" : valueTone} testID={valueTestID}>{value}</AppText>
      ) : null}
      {children}
      {trailingIcon ? <View style={styles.factIcon}><Icon name={trailingIcon} size={17} color={color.textSecondary} /></View> : null}
      {rule ? <View style={styles.factRule} /> : null}
    </>
  );
  const style = [styles.fact, { minHeight: height }];
  return onPress ? (
    <Tap testID={testID} accessibilityRole={role} accessibilityLabel={[label, value].filter(Boolean).join(", ")} accessibilityHint={accessibilityHint}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={style}>
      {content}
    </Tap>
  ) : (
    <View style={style} testID={testID} accessible={!children} accessibilityLabel={children ? undefined : [label, value].filter(Boolean).join(", ")}>{content}</View>
  );
}

export type Figure = { value: string; label: string; testID?: string };

/** Three centred figures, e.g. Adventures · Explored · Held now. */
export function Figures({ items, testID }: { items: Figure[]; testID?: string }) {
  const place = usePlaceTheme();
  return (
    <View style={styles.figures} testID={testID}>
      {items.map(({ value, label, testID: id }, i) => (
        <View key={label} style={styles.figure} accessible accessibilityLabel={`${label}: ${value}`} testID={id}>
          {i > 0 && <View style={[styles.figureRule, place && { backgroundColor: place.separator }]} />}
          <AppText variant="figure" align="center" numberOfLines={1} adjustsFontSizeToFit style={styles.figureValue}>
            {value}
          </AppText>
          <AppText variant="figureLabel" tone="textSecondary" align="center" style={styles.figureLabel}>
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 8 },
  icon: { width: 22, marginLeft: 2, alignItems: "center" },
  ruledRow: { gap: 0, paddingVertical: 0 },
  art: { width: 44, height: 44, marginRight: 14 },
  artNote: { alignSelf: "flex-start", marginRight: 8 },
  rowRule: { position: "absolute", right: 1, bottom: 0, height: 1, backgroundColor: color.separator },
  text: { flex: 1, gap: 3 },
  ruledText: { flex: 1, gap: 1 },
  detail: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  // A part longer than the row (an email address) breaks inside it instead of running off the screen.
  detailPart: { flexDirection: "row", alignItems: "center", maxWidth: "100%" },
  detailText: { flexShrink: 1 },
  // design/journeys 29: a 1 × 13 rule at 52 % between metadata parts.
  detailRule: { width: 1, height: 13, marginHorizontal: 10, backgroundColor: color.textSecondary, opacity: 0.52 },
  value: { flexShrink: 1, textAlign: "right" },
  status: { alignSelf: "flex-start", maxWidth: 120, marginLeft: 8, marginRight: 8, textAlign: "right" },
  notice: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: -2, paddingLeft: 15, paddingRight: 8, paddingVertical: 12, borderRadius: 16, backgroundColor: color.surfaceRaised },
  noticeText: { flex: 1, lineHeight: 18 },
  pair: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46 },
  // design/journeys 38: text 2 pt in from the rule's ends; the rule spans the column.
  fact: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 2 },
  factIcon: { marginLeft: -3, marginRight: 1 },
  factRule: { position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: color.separator },
  rule: { height: 1, backgroundColor: color.strokeField, alignSelf: "stretch" },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  metaCenter: { justifyContent: "center" },
  metaRule: { width: 1, marginHorizontal: 10, opacity: 0.52 },
  blockNext: { marginTop: 18 },
  blockTitle: { lineHeight: 29, paddingHorizontal: 2 },
  blockBody: { marginTop: 10, minHeight: 92, justifyContent: "center", paddingHorizontal: 2 },
  blockText: { lineHeight: 18, marginRight: -4 },
  blockRule: { height: 1, marginTop: 16, backgroundColor: color.separator },
  head: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 32 },
  grow: { flex: 1 },
  // Journeys summary: three equal columns split by 1 × 42 rules (design/journeys 01).
  figures: { flexDirection: "row", minHeight: layout.minTouchTarget },
  // design/journeys Summary: the value in a 33 pt line, the label in a 22 pt line from 35.
  figure: { flex: 1, alignItems: "center", gap: 2 },
  figureValue: { lineHeight: 33 },
  figureLabel: { lineHeight: 22 },
  figureRule: { position: "absolute", left: 0, top: 11, width: 1, height: 42, backgroundColor: color.separator },
  disabled: { opacity: 0.45 },
});
