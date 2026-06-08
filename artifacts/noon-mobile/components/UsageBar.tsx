import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useColors } from "@/hooks/useColors";

export function UsageBar({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number;
}) {
  const colors = useColors();
  const progress = useSharedValue(0);
  const pct = limit > 0 ? Math.min(used / limit, 1) : 0;

  React.useEffect(() => {
    progress.value = withTiming(pct, { duration: 600 });
  }, [pct, progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const barColor =
    pct >= 0.9 ? colors.destructive : pct >= 0.7 ? colors.warning : colors.accent;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
        <Text style={[styles.count, { color: colors.mutedForeground }]}>
          {used} / {limit === 999 ? "∞" : limit}
        </Text>
      </View>
      <View
        style={[
          styles.track,
          {
            backgroundColor: colors.secondary,
            borderRadius: colors.radius,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            barStyle,
            { backgroundColor: barColor, borderRadius: colors.radius },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  count: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  track: {
    height: 6,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
  },
});
