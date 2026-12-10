import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Banner, EmptyState, StatusBadge } from "@/shared/components";
import { formatInstantDateTime, formatInstantDay } from "@/shared/utils";
import { colors, radius } from "@/styles/tokens";

import {
  useRiskCustomers,
  type UseRiskCustomersInput,
} from "../hooks/use-risk-customers";
import type { RiskCustomer } from "../types";

export type RiskListScreenProps = UseRiskCustomersInput & {
  online: boolean;
};

export function RiskListScreen({ online, ...input }: RiskListScreenProps) {
  const { data, failure, retry } = useRiskCustomers(input);
  const offline = !online || failure === "network";

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <ScrollView
        testID="risk-list"
        contentContainerClassName="gap-4 px-[22px] py-5"
      >
        <View className="gap-1">
          {!offline && data?.calculatedAt && (
            <Text className="font-sans text-sm text-muted">
              {`Atualizado em ${formatInstantDateTime(data.calculatedAt)}`}
            </Text>
          )}
          <Text
            accessibilityRole="header"
            className="font-display text-[34px] leading-[38px]"
            style={{ color: colors.primary }}
          >
            Clientes em risco
          </Text>
          <Text className="font-sans text-sm text-muted">
            Acompanhe os clientes com risco alto ou médio.
          </Text>
        </View>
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
            <Text className="font-semibold text-base text-primary">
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
      </ScrollView>
    </SafeAreaView>
  );
}

function Customer({ item }: { item: RiskCustomer }) {
  const high = item.band === "HIGH";
  const initials = item.customerName
    .trim()
    .split(/\s+/, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toLocaleUpperCase("pt-BR");
  return (
    <View
      testID={`risk-item-${item.customerCode}`}
      className="flex-row items-start gap-2"
      style={{
        backgroundColor: colors.surface,
        borderRadius: parseFloat(radius.xl),
        padding: 18,
      }}
    >
      <View
        aria-hidden
        className="h-9 w-9 items-center justify-center rounded-pill bg-fill-subtle"
      >
        <Text className="font-semibold text-xs text-primary">{initials}</Text>
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-semibold text-base text-primary">
          {item.customerName}
        </Text>
        <Text className="font-sans text-sm text-muted">{item.reason}</Text>
        <Text className="font-sans text-xs text-muted">
          {item.sellerName ?? "Sem vendedor"}
        </Text>
      </View>
      <StatusBadge
        label={high ? "Alto" : "Médio"}
        tone={high ? "error" : "attention"}
      />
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
