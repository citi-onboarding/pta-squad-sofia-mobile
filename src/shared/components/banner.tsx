import { Text, View } from "react-native";

export type BannerProps = {
  message: string;
  tone: "status" | "error";
};

export function Banner({ message, tone }: BannerProps) {
  const error = tone === "error";

  return (
    <View
      accessible
      role={error ? "alert" : "status"}
      accessibilityLabel={message}
      accessibilityLiveRegion={error ? "assertive" : "polite"}
      className={`rounded-lg px-4 py-3 ${error ? "bg-status-error-soft" : "bg-status-info-soft"}`}
    >
      <Text
        className={`font-semibold text-base ${error ? "text-status-error-alert-ink" : "text-status-info-alert-ink"}`}
      >
        {message}
      </Text>
    </View>
  );
}
