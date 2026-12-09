import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/shared/components";

export function ManagerHomeScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <ScrollView testID="manager-home-empty" contentContainerClassName="p-6">
        <EmptyState
          title="Indicadores"
          message="Nenhum indicador disponível."
        />
      </ScrollView>
    </SafeAreaView>
  );
}

export function RiskClientsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <ScrollView testID="risk-clients-empty" contentContainerClassName="p-6">
        <EmptyState
          title="Clientes em risco"
          message="Nenhum cliente em risco disponível."
        />
      </ScrollView>
    </SafeAreaView>
  );
}
