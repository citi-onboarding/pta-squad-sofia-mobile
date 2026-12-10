import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Banner, EmptyState, FigureCard } from "@/shared/components";
import {
  formatCalendarDay,
  formatCents,
  formatInstantDateTime,
} from "@/shared/utils";

import {
  useIndicators,
  type UseIndicatorsInput,
} from "../hooks/use-indicators";
import { percentChange } from "../percent-change";
import type { Indicators } from "../types";

export type HomeScreenProps = UseIndicatorsInput & {
  /** False while the device or the session is offline. */
  online: boolean;
  managerFirstName?: string;
  onOpenRisk(): void;
};

export function HomeScreen({
  online,
  onOpenRisk,
  managerFirstName,
  ...input
}: HomeScreenProps) {
  const { fresh, saved, failure, refreshing, retry, refresh } =
    useIndicators(input);
  const offline = !input.sample && (!online || failure === "network");
  const pending = !offline && !fresh && !failure;
  const data = offline
    ? (saved?.indicators ?? fresh)
    : (fresh ?? (failure ? saved?.indicators : undefined));

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <ScrollView
        testID="manager-home-scroll"
        contentContainerClassName="gap-4 px-[22px] py-5"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <View className="gap-1">
          {data && (
            <Text className="font-sans text-sm text-muted">{`Atualizado em ${
              data.lastSuccessfulSyncAt
                ? formatInstantDateTime(data.lastSuccessfulSyncAt)
                : "—"
            }`}</Text>
          )}
          <Text
            accessibilityRole="header"
            className="font-display text-[34px] leading-[38px] text-primary"
          >
            Esta semana
          </Text>
          {managerFirstName && (
            <Text className="font-sans text-sm text-muted">{`Olá, ${managerFirstName}`}</Text>
          )}
        </View>
        {input.sample && <Banner tone="status" message="Dados de exemplo" />}
        {offline && (
          <Banner
            tone="offline"
            message={
              saved
                ? `Sem conexão · mostrando dados de ${formatInstantDateTime(saved.savedAt)}`
                : "Sem conexão e sem dados salvos neste aparelho."
            }
          />
        )}
        {!offline && failure && data && (
          <Banner
            tone="error"
            message="Não foi possível atualizar os indicadores."
          />
        )}
        {pending && <Skeleton />}
        {!offline && failure && !data && (
          <EmptyState
            title="Indicadores"
            message="Não foi possível carregar os indicadores."
            action={{ label: "Tentar de novo", onPress: () => void retry() }}
          />
        )}
        {data && <Figures data={data} onOpenRisk={onOpenRisk} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function Skeleton() {
  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel="Carregando indicadores"
      className="gap-6"
    >
      {[0, 1, 2].map((block) => (
        <View key={block} className="h-[96px] rounded-lg bg-fill" />
      ))}
    </View>
  );
}

function Figures({
  data,
  onOpenRisk,
}: {
  data: Indicators;
  onOpenRisk(): void;
}) {
  const calculated = data.riskCalculatedAt !== null;
  const risk = calculated
    ? String(data.atRiskCustomers)
    : "Risco ainda não calculado";

  return (
    <>
      <Text
        accessibilityRole="header"
        className="font-semibold text-base text-primary"
      >
        {`Semana de ${formatCalendarDay(data.week.start)} a ${formatCalendarDay(data.week.end)}`}
      </Text>
      <View testID="figure-sales">
        <FigureCard
          testID="weekly-sales-card"
          label="Vendas da semana"
          value={formatCents(data.salesCents)}
          description={`${percentChange(data.salesCents, data.previousSalesCents)} sobre a semana anterior`}
        />
      </View>
      <View testID="figure-overdue">
        <FigureCard
          label="Clientes em atraso"
          value={String(data.overdueCustomers)}
          description="Com pagamento em atraso"
        />
      </View>
      <Pressable
        testID="figure-risk"
        accessibilityRole="button"
        accessibilityLabel={`Clientes em risco: ${risk}`}
        onPress={onOpenRisk}
        style={{ minHeight: 44, minWidth: 44 }}
      >
        <FigureCard
          label="Clientes em risco"
          value={calculated ? risk : "—"}
          description={calculated ? "Toque para ver a lista" : risk}
        />
      </Pressable>
    </>
  );
}
