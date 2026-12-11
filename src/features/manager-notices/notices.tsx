import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { HttpError, type HttpRequest } from "@/services/http";
import {
  loadManagerNotices,
  type NoticeSnapshot,
} from "@/services/manager-notices";
import { Button } from "@/shared/components";
import { colors } from "@/styles/tokens";
type State =
  | { kind: "ready"; snapshot: NoticeSnapshot }
  | { kind: "loading" | "offline" | "error" | "unavailable" };
const Context = createContext<State>({ kind: "unavailable" });
const Retry = createContext(() => {});
export function NoticesProvider({
  online,
  request,
  children,
}: {
  online: boolean;
  request?: HttpRequest;
  children: ReactNode;
}) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [previousOnline, setPreviousOnline] = useState(online);
  if (previousOnline !== online) {
    setPreviousOnline(online);
    setState({ kind: online ? "loading" : "offline" });
  }
  useEffect(() => {
    let active = true;
    if (online) {
      void Promise.resolve()
        .then(() => loadManagerNotices(request))
        .then(
          (snapshot) => {
            if (active)
              setState(
                snapshot
                  ? { kind: "ready", snapshot }
                  : { kind: "unavailable" },
              );
          },
          (error) => {
            if (active)
              setState({
                kind:
                  error instanceof TypeError ||
                  (error instanceof HttpError && error.status === 0)
                    ? "offline"
                    : "error",
              });
          },
        );
    }
    return () => {
      active = false;
    };
  }, [online, attempt, request]);
  return (
    <Retry.Provider
      value={() => {
        if (!online) return;
        setState({ kind: "loading" });
        setAttempt((n) => n + 1);
      }}
    >
      <Context.Provider value={online ? state : { kind: "offline" }}>
        {children}
      </Context.Provider>
    </Retry.Provider>
  );
}
export function useNoticeCount() {
  const state = useContext(Context);
  return state.kind === "ready" ? state.snapshot.items.length : undefined;
}
const messages = {
  loading: "Carregando avisos…",
  error: "Não foi possível carregar os avisos.",
  offline: "Sem conexão. Os avisos precisam de internet.",
  unavailable: "Integração de avisos indisponível.",
};
export function NoticeSummary({ onPress }: { onPress: () => void }) {
  const state = useContext(Context);
  const data = state.kind === "ready" ? state.snapshot : null;
  const label = data?.newCount !== undefined ? "Avisos novos" : "Avisos ativos";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}${data ? `: ${data.items.length}` : ""}`}
      onPress={onPress}
      className="gap-1 rounded-xl bg-surface p-4"
      style={
        data?.items.length
          ? { borderLeftWidth: 2, borderLeftColor: colors.accent }
          : undefined
      }
    >
      <View className="flex-row justify-between">
        <Text className="font-semibold text-xs uppercase tracking-wider text-muted">
          {label}
        </Text>
        <Text aria-hidden>›</Text>
      </View>
      {data && (
        <Text className="font-display text-3xl text-primary">
          {data.items.length}
        </Text>
      )}
      <Text className="font-sans text-sm text-muted">
        {state.kind === "ready"
          ? state.snapshot.items.length
            ? state.snapshot.summary
            : state.snapshot.newCount !== undefined
              ? "Sem avisos novos"
              : "Sem avisos ativos"
          : messages[state.kind]}
      </Text>
      {data?.demo && (
        <Text className="text-xs text-muted">Dados de demonstração</Text>
      )}
    </Pressable>
  );
}
export function NoticesScreen({ header }: { header: ReactNode }) {
  const state = useContext(Context);
  const retry = useContext(Retry);
  return (
    <ScrollView className="flex-1 bg-background">
      {header}
      <View className="gap-3 px-5 py-4">
        {state.kind === "ready" ? (
          <>
            {state.snapshot.demo && <Text>Dados de demonstração</Text>}
            {!state.snapshot.items.length && (
              <Text>Nenhum aviso disponível.</Text>
            )}
            {state.snapshot.items.map((item) => (
              <View
                key={item.id}
                className="gap-2 rounded-xl bg-surface p-4"
                style={
                  item.unread || item.tone
                    ? { borderLeftWidth: 2, borderLeftColor: colors.accent }
                    : undefined
                }
              >
                {item.unread && (
                  <Text className="font-semibold text-xs text-primary">
                    Não lido
                  </Text>
                )}
                <Text
                  className={
                    item.tone === "error"
                      ? "font-semibold text-status-error-ink"
                      : "font-semibold text-status-attention-ink"
                  }
                >
                  ● <Text>{item.severityLabel}</Text>
                </Text>
                <Text className="font-semibold text-primary">{item.title}</Text>
                <Text className="font-semibold text-primary">
                  {item.customer}
                </Text>
                <Text className="font-sans text-sm text-muted">
                  {item.detail}
                </Text>
              </View>
            ))}
          </>
        ) : (
          <Text accessibilityLiveRegion="polite">{messages[state.kind]}</Text>
        )}
        {(state.kind === "offline" || state.kind === "error") && (
          <Button label="Tentar novamente" onPress={retry} />
        )}
        {state.kind === "ready" && (
          <Button label="Atualizar avisos" onPress={retry} />
        )}
      </View>
    </ScrollView>
  );
}
