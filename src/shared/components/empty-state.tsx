import { Text, View } from "react-native";

import { Button } from "./button";

export type EmptyStateProps = {
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <View className="items-start gap-2 border-t border-rule py-6">
      <Text
        accessibilityRole="header"
        className="font-semibold text-base text-primary"
      >
        {title}
      </Text>
      <Text className="font-sans text-base text-muted">{message}</Text>
      {action ? <Button {...action} variant="secondary" /> : null}
    </View>
  );
}
