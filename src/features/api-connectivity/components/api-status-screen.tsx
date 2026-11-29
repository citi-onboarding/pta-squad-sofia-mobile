import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/shared/components";

import { type ApiHealthStatus, useApiHealth } from "../hooks/use-api-health";

const MESSAGES: Record<ApiHealthStatus, string> = {
  checking: "Verificando API...",
  online: "API online",
  offline: "API fora do ar",
};

export function ApiStatusScreen() {
  const insets = useSafeAreaInsets();
  const { status, retry } = useApiHealth();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="grow justify-center gap-4 p-6"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <Text className="font-medium text-base text-ink-muted">DistriLux</Text>
      <Text className="font-semibold text-2xl text-ink">Portal de pedidos</Text>

      <View
        className="gap-3 rounded-lg bg-surface p-4"
        testID="api-status-card"
      >
        <Text
          accessibilityLiveRegion="polite"
          className={
            status === "offline"
              ? "font-sans text-base text-danger"
              : "font-sans text-base text-ink"
          }
        >
          {MESSAGES[status]}
        </Text>

        {status === "offline" ? (
          <Button
            label="Tentar novamente"
            variant="secondary"
            onPress={retry}
            testID="api-status-retry"
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
