import { Text, View } from "react-native";

import tokens, { colors, radius } from "@/styles/tokens";

export type FigureCardProps = {
  label: string;
  value: string;
  description: string;
  period?: string;
  testID?: string;
};

export function FigureCard({
  label,
  value,
  description,
  period,
  testID,
}: FigureCardProps) {
  return (
    <View
      testID={testID}
      className="gap-1.5"
      style={{
        backgroundColor: colors.surface,
        borderRadius: parseFloat(radius.xl),
        padding: 18,
      }}
    >
      <View className="flex-row flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <Text className="font-semibold text-xs uppercase tracking-wider text-muted">
          {label}
        </Text>
        {period && (
          <Text className="font-semibold text-xs text-muted">{period}</Text>
        )}
      </View>
      <Text className="text-primary" style={tokens.typography.figure}>
        {value}
      </Text>
      <Text className="font-sans text-sm text-muted">{description}</Text>
    </View>
  );
}
