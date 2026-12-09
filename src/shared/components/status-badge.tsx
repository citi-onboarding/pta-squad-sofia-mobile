import { Text, View } from "react-native";

export type StatusBadgeProps = {
  label: string;
  tone: "error" | "attention";
};

const styles = {
  error: { dot: "bg-status-error-dot", label: "text-status-error-ink" },
  attention: {
    dot: "bg-status-attention-dot",
    label: "text-status-attention-ink",
  },
};

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  const style = styles[tone];

  return (
    <View className="flex-row items-center gap-2">
      <View className={`h-[8px] w-[8px] rounded-pill ${style.dot}`} />
      <Text className={`font-semibold text-sm ${style.label}`}>{label}</Text>
    </View>
  );
}
