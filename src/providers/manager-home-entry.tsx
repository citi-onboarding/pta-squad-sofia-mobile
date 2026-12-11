import { useRouter } from "expo-router";

import { env } from "@/config/env";
import { NoticeSummary } from "@/features/manager-notices";
import { HomeScreen } from "@/features/manager-home";
import { useOnline } from "@/shared/hooks/use-online";

import { ManagerHeader } from "./manager-header";
import { useSession } from "./session-provider";

export function ManagerHomeEntry() {
  const { status, request } = useSession();
  const connected = useOnline();
  const router = useRouter();
  const online = connected && status !== "offline";

  return (
    <HomeScreen
      notices={<NoticeSummary onPress={() => router.navigate("/avisos")} />}
      header={<ManagerHeader home />}
      request={request}
      online={online}
      canRequest={online && status === "authenticated"}
      sample={env.useSampleIndicators}
      onOpenRisk={() => router.navigate("/clientes-em-risco")}
    />
  );
}
