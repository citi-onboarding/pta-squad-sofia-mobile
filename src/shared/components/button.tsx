import { ActivityIndicator, Pressable, Text } from "react-native";

import { colors } from "@/styles/tokens";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
};

const backgrounds: Record<ButtonVariant, string> = {
  primary: "bg-accent active:bg-accent-hover",
  secondary: "bg-fill active:bg-fill-subtle",
  ghost: "bg-transparent",
};

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  testID,
}: ButtonProps) {
  const inactive = disabled || loading;
  const background = inactive ? "bg-fill" : backgrounds[variant];

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={{ minHeight: 44, minWidth: 44 }}
      className={`flex-row items-center justify-center rounded-pill px-5 py-2 ${background}`}
    >
      {loading ? (
        <ActivityIndicator
          color={colors.primary}
          testID={testID ? `${testID}-loading` : undefined}
        />
      ) : (
        <Text
          className={`font-semibold text-base ${disabled ? "text-disabled-ink" : "text-primary"}`}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
