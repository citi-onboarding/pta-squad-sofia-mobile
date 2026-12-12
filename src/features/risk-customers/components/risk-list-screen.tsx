import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Banner, EmptyState, StatusBadge } from "@/shared/components";
import { formatInstantDay } from "@/shared/utils";
import { colors, radius } from "@/styles/tokens";

import {
  useRiskCustomers,
  type UseRiskCustomersInput,
} from "../hooks/use-risk-customers";
import type { RiskCustomer } from "../types";

export type RiskListScreenProps = UseRiskCustomersInput & {
  online: boolean;
  header?: ReactNode;
};

export function RiskListScreen({
  online,
  header,
  ...input
}: RiskListScreenProps) {
  const { data, failure, retry } = useRiskCustomers(input);
  const offline = !online || failure === "network";

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <ScrollView testID="risk-list">
        {header}
        <View className="gap-3 px-5 py-4">
          {offline ? (
            <Banner
              tone="offline"
              message="Sem conexão. A lista de clientes em risco precisa de internet."
            />
          ) : failure ? (
            <EmptyState
              title="Clientes em risco"
              message="Não foi possível carregar os clientes em risco."
              action={{ label: "Tentar de novo", onPress: retry }}
            />
          ) : !data ? (
            <Skeleton />
          ) : data.calculatedAt === null ? (
            <EmptyState
              title="Clientes em risco"
              message="Risco ainda não calculado"
            />
          ) : (
            <>
              <Text className="font-sans text-sm text-muted">
                {`Risco calculado em ${formatInstantDay(data.calculatedAt)}`}
              </Text>
              {data.items.length === 0 ? (
                <EmptyState
                  title="Clientes em risco"
                  message="Nenhum cliente em risco agora."
                />
              ) : (
                data.items.map((item) => (
                  <Customer key={item.customerCode} item={item} />
                ))
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Customer({ item }: { item: RiskCustomer }) {
  const high = item.band === "HIGH";
  return (
    <View
      testID={`risk-item-${item.customerCode}`}
      className="gap-1.5"
      style={{
        backgroundColor: colors.surface,
        borderRadius: parseFloat(radius.xl),
        padding: 18,
      }}
    >
      <View className="flex-row items-start justify-between gap-2">
        <Text className="min-w-0 flex-1 font-semibold text-sm text-primary">
          {item.customerName}
        </Text>
        <StatusBadge
          label={high ? "Alto" : "Médio"}
          tone={high ? "error" : "attention"}
        />
      </View>
      <Text className="font-sans text-sm text-ink">{item.reason}</Text>
      <Text className="font-sans text-xs text-muted">
        {item.sellerName ?? "Sem vendedor"}
      </Text>
    </View>
  );
}

function Skeleton() {
  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel="Carregando clientes em risco"
      className="gap-4"
    >
      {[0, 1, 2].map((block) => (
        <View key={block} className="h-[96px] rounded-lg bg-fill" />
      ))}
    </View>
  );
}
