import { useId } from "react";
import {
  Platform,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { colors } from "@/styles/tokens";

export type TextFieldProps = Omit<
  TextInputProps,
  "accessibilityLabel" | "className" | "placeholderTextColor" | "style"
> & {
  label: string;
  caption?: string;
  trailingSpace?: boolean;
  error?: string;
};

export function TextField({
  label,
  caption,
  trailingSpace,
  error,
  accessibilityHint,
  ...inputProps
}: TextFieldProps) {
  const errorId = useId();
  const border = error ? "border-status-error-ink" : "border-field-border";
  const webErrorProps =
    Platform.OS === "web" && error
      ? { "aria-describedby": errorId, "aria-invalid": true }
      : {};

  return (
    <View className="gap-2">
      <Text className="font-semibold text-sm text-primary">
        {caption ?? label}
      </Text>
      <TextInput
        {...inputProps}
        {...webErrorProps}
        accessibilityLabel={label}
        accessibilityHint={error ?? accessibilityHint}
        placeholderTextColor={colors.muted}
        style={{
          paddingRight: trailingSpace ? 88 : undefined,
          height: 50,
          minHeight: 44,
          minWidth: 44,
        }}
        className={`rounded-md border bg-surface px-4 font-sans text-base text-primary ${border}`}
      />
      {error ? (
        <Text
          nativeID={errorId}
          role="alert"
          accessibilityLiveRegion="polite"
          className="font-sans text-sm text-status-error-ink"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
