import { Text, View } from "react-native";

export type BannerProps = {
  message: string;
  tone: "status" | "success" | "error" | "offline";
};

const tones = {
  status: { box: "bg-status-info-soft", text: "text-status-info-alert-ink" },
  success: { box: "bg-status-ok-soft", text: "text-status-ok-alert-ink" },
  error: { box: "bg-status-error-soft", text: "text-status-error-alert-ink" },
  offline: { box: "bg-primary", text: "text-on-primary" },
};

export function Banner({ message, tone }: BannerProps) {
  const error = tone === "error";

  return (
    <View
      accessible
      role={error ? "alert" : "status"}
      accessibilityLabel={message}
      accessibilityLiveRegion={error ? "assertive" : "polite"}
      className={`rounded-lg px-4 ${tone === "success" ? "py-2" : "py-3"} ${tones[tone].box}`}
    >
      <Text
        className={`font-semibold ${tone === "success" ? "text-sm" : "text-base"} ${tones[tone].text}`}
      >
        {message}
      </Text>
    </View>
  );
}
