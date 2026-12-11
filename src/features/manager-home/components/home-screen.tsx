import { useEffect, useState, type ReactNode } from "react";
import Svg, { Path } from "react-native-svg";
import { colors } from "@/styles/tokens";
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
  header?: ReactNode;
  notices?: ReactNode;
  onOpenRisk(): void;
};

export function HomeScreen({
  online,
  onOpenRisk,
  header,
  notices,
  ...input
}: HomeScreenProps) {
  const { fresh, saved, failure, refreshing, retry, refresh } =
    useIndicators(input);
  const offline = !input.sample && (!online || failure === "network");
  const [updatedAt, setUpdatedAt] = useState<Date>();
  useEffect(() => {
    if (!updatedAt) return;
    const timeout = setTimeout(() => setUpdatedAt(undefined), 4000);
    return () => clearTimeout(timeout);
  }, [updatedAt]);

  async function update() {
    if (refreshing) return;
    setUpdatedAt(undefined);
    setUpdatedAt(await refresh());
  }

  const pending = !offline && !fresh && !failure;
  const data = offline
    ? (saved?.indicators ?? fresh)
    : (fresh ?? (failure ? saved?.indicators : undefined));

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["left", "right"]}>
      <ScrollView
        testID="manager-home-scroll"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={update} />
        }
      >
        {header}
        <View className="gap-3 px-5 py-4">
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
          {!data && notices}
          {data && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Arraste para baixo para atualizar"
                disabled={!input.canRequest || input.sample || refreshing}
                onPress={() => void update()}
                className="min-h-[44px] flex-row items-center gap-2"
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" aria-hidden>
                  <Path
                    d="M20 7v5h-5M20 12a8 8 0 1 0-2 5"
                    stroke={colors.muted}
                    strokeWidth={1.5}
                    fill="none"
                  />
                </Svg>
                <View className="min-w-0 flex-1">
                  <Text className="font-sans text-xs text-muted">
                    Arraste para baixo para atualizar
                  </Text>
                  <Text className="font-sans text-xs text-muted">{`Atualizado em ${
                    data.lastSuccessfulSyncAt
                      ? formatInstantDateTime(data.lastSuccessfulSyncAt)
                      : "—"
                  }`}</Text>
                </View>
              </Pressable>
              {updatedAt && !offline && !failure && (
                <Banner
                  tone="success"
                  message={`Números atualizados às ${updatedAt.toLocaleTimeString("pt-BR", { timeZone: "America/Recife", hour: "2-digit", minute: "2-digit" })}`}
                />
              )}
              {notices}
              <Figures data={data} onOpenRisk={onOpenRisk} />
              {data.lastSuccessfulSyncAt && (
                <Text className="text-center font-sans text-xs text-muted">{`Sincronização do ERP: ${formatInstantDateTime(data.lastSuccessfulSyncAt)}`}</Text>
              )}
            </>
          )}
        </View>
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
      <View testID="figure-sales">
        <FigureCard
          testID="weekly-sales-card"
          compact
          label="Vendas da semana"
          period={`Semana de ${formatCalendarDay(data.week.start)} a ${formatCalendarDay(data.week.end)}`}
          value={formatCents(data.salesCents)}
          description={`${percentChange(data.salesCents, data.previousSalesCents)} sobre a semana anterior`}
        />
      </View>
      <View
        testID="customer-figures-row"
        style={{ flexDirection: "row" }}
        className="gap-3"
      >
        <View
          testID="figure-overdue"
          className="min-w-0 flex-1 rounded-xl bg-surface"
        >
          <FigureCard
            compact
            label="Clientes em atraso"
            value={String(data.overdueCustomers)}
            description="Com pagamento em atraso"
          />
        </View>
        <Pressable
          testID="figure-risk"
          className="min-w-0 flex-1 rounded-xl bg-surface"
          accessibilityRole="button"
          accessibilityLabel={`Clientes em risco: ${risk}`}
          onPress={onOpenRisk}
          style={{ minHeight: 44, minWidth: 44 }}
        >
          <FigureCard
            compact
            label="Clientes em risco"
            value={calculated ? risk : "—"}
            description={calculated ? "Toque para ver a lista" : risk}
          />
        </Pressable>
      </View>
    </>
  );
}
