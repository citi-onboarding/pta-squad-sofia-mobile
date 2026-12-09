import { Text, View } from "react-native";

import tokens from "@/styles/tokens";

export type FigureCardProps = {
  label: string;
  value: string;
  description: string;
};

export function FigureCard({ label, value, description }: FigureCardProps) {
  return (
    <View className="gap-2 border-t-2 border-primary pt-4">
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
