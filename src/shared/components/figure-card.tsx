import { Text, View } from "react-native";

import tokens, { colors, radius } from "@/styles/tokens";

export type FigureCardProps = {
  label: string;
  value: string;
  description: string;
  testID?: string;
};

export function FigureCard({
  label,
  value,
  description,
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
      <Text className="font-semibold text-sm uppercase text-muted">
        {label}
      </Text>
      <Text className="text-primary" style={tokens.typography.figure}>
        {value}
      </Text>
      <Text className="font-sans text-sm text-muted">{description}</Text>
    </View>
  );
}
