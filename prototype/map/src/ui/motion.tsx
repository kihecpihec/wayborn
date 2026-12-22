// Interface motion (DESIGN_GUIDELINES §2 "Motion"): small, quick and tied to something that changed.
// Every component here rests exactly where the approved frame draws it, and with Reduce Motion it is
// there at once. Game motion (showcases, reward bursts, the map) has its own timing and is not here.
import { useEffect, useMemo, useState, type ComponentRef, type ReactNode, type Ref } from "react";
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  View,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { countStep, dismisses, motionMs } from "./motionTiming";
import { useReduceMotion } from "./reduceMotion";

/** Opacity and transforms run off the JavaScript thread on phones; the browser has no such driver. */
const nativeDriver = Platform.OS !== "web";
const out = Easing.out(Easing.cubic);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const pressScale = {
  /** Full-width rows and text actions: they only dim. */
  row: 1,
  /** Cards and full-width buttons. */
  card: 0.98,
  /** Tiles, swatches, chips and icon buttons. */
  control: 0.93,
} as const;

export type TapProps = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  /** How much it gives under the finger: `row` only dims, `card` barely, `control` clearly. */
  press?: keyof typeof pressScale;
  /** false: no dimming. Required around a GlassView, which must not sit under an opacity below 1. */
  dim?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
};

/** The app's Pressable: it dims (and gives a little) under the finger and eases back when let go. */
export function Tap({ press = "row", dim = true, style, disabled, onPressIn, onPressOut, ...rest }: TapProps) {
  const reduce = useReduceMotion();
  const [down] = useState(() => new Animated.Value(0));
  const move = (toValue: number) => {
    if (reduce) down.setValue(toValue);
    else
      Animated.timing(down, {
        toValue,
        duration: toValue ? motionMs.press : motionMs.release,
        easing: out,
        useNativeDriver: nativeDriver,
      }).start();
  };
  const scale = pressScale[press];
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        move(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        move(0);
        onPressOut?.(event);
      }}
      style={[
        style,
        // A disabled control keeps the opacity its own style gives it.
        dim && !disabled && { opacity: down.interpolate({ inputRange: [0, 1], outputRange: [1, 0.72] }) },
        scale !== 1 && !reduce && { transform: [{ scale: down.interpolate({ inputRange: [0, 1], outputRange: [1, scale] }) }] },
      ]}
    />
  );
}

/**
 * Content arriving: a short fade while it settles into place. Give it a `key` to play it again when the
 * content is replaced (a segment, a loaded page). It can be used in place of the View it wraps.
 */
export function Appear({ rise = 8, delay = 0, style, children, ...rest }: Omit<ViewProps, "style"> & {
  /** Points it travels: positive comes up from below, negative down from above. */
  rise?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduce = useReduceMotion();
  const [shown] = useState(() => new Animated.Value(reduce ? 1 : 0));
  useEffect(() => {
    if (reduce) {
      shown.setValue(1);
      return;
    }
    const motion = Animated.timing(shown, { toValue: 1, delay, duration: motionMs.enter, easing: out, useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [shown, reduce, delay]);
  return (
    <Animated.View
      {...rest}
      style={[
        style,
        { opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** A mark that appears when something is chosen: it grows in on the change, never on a screen's first drawing. */
export function Pop({ show = true, wide = false, style, children }: {
  show?: boolean;
  /** Grows sideways only: the line under a chosen tab. */
  wide?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const reduce = useReduceMotion();
  const [size] = useState(() => new Animated.Value(show ? 1 : 0));
  useEffect(() => {
    if (!show || reduce) {
      size.setValue(show ? 1 : 0);
      return;
    }
    const motion = Animated.timing(size, { toValue: 1, duration: motionMs.quick, easing: wide ? out : Easing.out(Easing.back(1.6)), useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [size, show, wide, reduce]);
  if (!show) return null;
  const grown = size.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return (
    <Animated.View style={[style, { transform: [wide ? { scaleX: grown } : { scale: grown }] }]}>
      {children}
    </Animated.View>
  );
}

/** A disclosure chevron that turns instead of flipping. */
export function Turn({ on, degrees = 90, children }: { on: boolean; degrees?: number; children: ReactNode }) {
  const reduce = useReduceMotion();
  const [turned] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    if (reduce) {
      turned.setValue(on ? 1 : 0);
      return;
    }
    const motion = Animated.timing(turned, { toValue: on ? 1 : 0, duration: motionMs.quick, easing: out, useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [turned, on, reduce]);
  return (
    <Animated.View style={{ transform: [{ rotate: turned.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${degrees}deg`] }) }] }}>
      {children}
    </Animated.View>
  );
}

/** A reward piece landing in its scene once, when the screen opens. */
export function Land({ from, delay = 0, style, children }: { from: number; delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduce = useReduceMotion();
  const [landed] = useState(() => new Animated.Value(reduce ? 1 : 0));
  useEffect(() => {
    if (reduce) {
      landed.setValue(1);
      return;
    }
    const motion = Animated.timing(landed, { toValue: 1, delay, duration: motionMs.land, easing: Easing.out(Easing.back(1.7)), useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [landed, reduce, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: landed.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: "clamp" }),
          transform: [{ scale: landed.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** A slow breath for something still being waited for (the GPS search, a loading list). Still with Reduce Motion. */
export function Breathe({ low = 0.4, style, children }: { low?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduce = useReduceMotion();
  const [level] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduce) {
      level.setValue(1);
      return;
    }
    const to = (toValue: number) =>
      Animated.timing(level, { toValue, duration: 850, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver });
    const loop = Animated.loop(Animated.sequence([to(low), to(1)]));
    loop.start();
    return () => loop.stop();
  }, [level, low, reduce]);
  return <Animated.View style={[style, { opacity: level }]}>{children}</Animated.View>;
}

/**
 * The filled part of a progress track. It fills from the start when it first appears and moves to each new
 * value. The track itself carries the accessible value, which is exact from the first frame.
 */
export function Fill({ share, style }: { share: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const target = Math.min(1, Math.max(0, Number.isFinite(share) ? share : 0));
  const [width] = useState(() => new Animated.Value(reduce ? target : 0));
  useEffect(() => {
    if (reduce) {
      width.setValue(target);
      return;
    }
    const motion = Animated.timing(width, { toValue: target, duration: motionMs.fill, easing: out, useNativeDriver: false });
    motion.start();
    return () => motion.stop();
  }, [width, target, reduce]);
  return <Animated.View style={[style, { width: width.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />;
}

/** The pill under the chosen one of equal segments; it slides to the next choice. `width` is one segment's. */
export function SlidingPill({ index, count, width, style }: { index: number; count: number; width: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const [at] = useState(() => new Animated.Value(index));
  useEffect(() => {
    if (reduce) {
      at.setValue(index);
      return;
    }
    const motion = Animated.timing(at, { toValue: index, duration: motionMs.enter, easing: out, useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [at, index, reduce]);
  // Positions are in segments, so a rotated or resized screen moves the pill without a new motion.
  const last = Math.max(1, count - 1);
  return (
    <Animated.View
      pointerEvents="none"
      style={[style, { width, transform: [{ translateX: at.interpolate({ inputRange: [0, last], outputRange: [0, last * width] }) }] }]}
    />
  );
}

/** A confirmed number moving to its next confirmed value. The first value, and any after "unknown", shows at once. */
export function useCountTo(value: number | null) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(value);
  const [target, setTarget] = useState({ from: value, to: value });
  if (target.to !== value) {
    setTarget({ from: shown, to: value });
    if (value === null || shown === null || reduce) setShown(value);
  }
  const { from, to } = target;
  useEffect(() => {
    if (from === null || to === null || from === to || reduce) return;
    const progress = new Animated.Value(0);
    const id = progress.addListener((step) => setShown(countStep(from, to, step.value)));
    const motion = Animated.timing(progress, { toValue: 1, duration: motionMs.fill, easing: out, useNativeDriver: false });
    motion.start(({ finished }) => finished && setShown(to));
    return () => {
      progress.removeListener(id);
      motion.stop();
    };
  }, [from, to, reduce]);
  return reduce ? value : shown;
}

/**
 * A sheet that rises from below and follows a drag on its handle. `dismiss` slides it out before `onDismiss`
 * runs; without `onDismiss` the sheet cannot be dragged. It waits below until `ready`. `up` goes from 0 to 1 with it.
 */
export function useSheet({ from, onDismiss, ready = true }: { from: number; onDismiss?: () => void; ready?: boolean }) {
  const reduce = useReduceMotion();
  const [y] = useState(() => new Animated.Value(reduce ? 0 : from));
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (reduce) {
      y.setValue(0);
      return;
    }
    if (!ready) return;
    const motion = Animated.timing(y, { toValue: 0, duration: motionMs.sheet, easing: out, useNativeDriver: nativeDriver });
    motion.start();
    return () => motion.stop();
  }, [y, reduce, ready]);
  // Leaving is a state, so a sheet replaced on its way out never reports a dismissal afterwards.
  useEffect(() => {
    if (!leaving) return;
    const motion = Animated.timing(y, { toValue: Math.max(from, 320), duration: motionMs.quick, easing: Easing.in(Easing.quad), useNativeDriver: nativeDriver });
    motion.start(({ finished }) => {
      if (finished) onDismiss?.();
    });
    return () => motion.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new callback must not restart the exit
  }, [leaving, y]);
  const drag = useMemo(() => {
    const back = () => Animated.timing(y, { toValue: 0, duration: motionMs.quick, easing: out, useNativeDriver: nativeDriver }).start();
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      // A list under the finger must not take over a drag that began on the handle.
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, { dy }) => y.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy, vy }) => {
        if (!dismisses(dy, vy)) back();
        else if (reduce) onDismiss?.();
        else setLeaving(true);
      },
      onPanResponderTerminate: back,
    });
  }, [y, reduce, onDismiss]);
  return {
    style: { transform: [{ translateY: y }] },
    up: y.interpolate({ inputRange: [0, from], outputRange: [1, 0], extrapolate: "clamp" }),
    handlers: onDismiss && !leaving ? drag.panHandlers : {},
    leaving,
    dismiss: () => (reduce ? onDismiss?.() : setLeaving(true)),
  };
}
