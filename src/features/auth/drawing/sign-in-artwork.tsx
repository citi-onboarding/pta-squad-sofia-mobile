import { useEffect, useState } from "react";
import { type Animated, Platform } from "react-native";
import Svg, { Circle, G, Path, Polygon, Rect } from "react-native-svg";

import { colors } from "@/styles/tokens";

import {
  FOOT_BARS_PHONE,
  LIGHT_BARS,
  ORANGE_BARS,
} from "./sign-in-artwork-data";
import { accentPath, boltPoints, restingRings } from "./sign-in-geometry";

export function SignInArtwork({
  openingProgress,
}: { openingProgress?: Animated.Value } = {}) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!openingProgress) return;
    const listener = openingProgress.addListener(({ value }) =>
      setStep(Math.round(Math.min(0.84, value) * 48)),
    );
    return () => openingProgress.removeListener(listener);
  }, [openingProgress]);
  return (
    <Svg
      testID={Platform.OS === "web" ? undefined : "sign-in-artwork"}
      aria-hidden
      width="100%"
      height="100%"
      viewBox="-83 34 700 700"
      preserveAspectRatio="xMidYMid slice"
    >
      {restingRings.map(({ d, opacity }, index) => (
        <Path
          strokeDasharray={openingProgress ? [3200, 3200] : undefined}
          strokeDashoffset={
            openingProgress
              ? 3200 *
                (1 -
                  Math.min(
                    1,
                    Math.max(0, (step / 48 - 0.24 - index * 0.008) / 0.44),
                  ))
              : undefined
          }
          key={d}
          d={d}
          fill="none"
          stroke={colors["on-primary-subtle"]}
          strokeOpacity={opacity}
          strokeWidth={1}
        />
      ))}
      <Path
        d={accentPath}
        fill="none"
        stroke={colors.accent}
        strokeOpacity={0.8}
        strokeWidth={1.4}
      />
      <Circle cx={330} cy={420} r={165} fill={colors.primary} />
      <G fill={colors.accent}>
        {ORANGE_BARS.map(([x, y, width, height]) => (
          <Rect key={x} x={x} y={y} width={width} height={height} rx={1.2} />
        ))}
      </G>
      <G fill={colors["on-primary-muted"]}>
        {LIGHT_BARS.map(([x, y, width, height]) => (
          <Rect key={x} x={x} y={y} width={width} height={height} rx={1.2} />
        ))}
      </G>
      <Polygon
        points={boltPoints}
        fill={colors.primary}
        stroke={colors.primary}
        strokeWidth={10.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SignInFooter() {
  return (
    <Svg
      aria-hidden
      width="100%"
      height={36}
      viewBox="0 0 390 36"
      preserveAspectRatio="none"
      fill={colors.primary}
      opacity={0.08}
    >
      {FOOT_BARS_PHONE.map(([x, y, height]) => (
        <Rect key={x} x={x} y={y} width={2.4} height={height} rx={1.2} />
      ))}
    </Svg>
  );
}
