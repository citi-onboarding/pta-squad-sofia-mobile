import { useRouter } from "expo-router";

import { env } from "@/config/env";
import { HomeScreen } from "@/features/manager-home";
import { useOnline } from "@/shared/hooks/use-online";

import { useSession } from "./session-provider";

export function ManagerHomeEntry() {
  const session = useSession();
  const { status, request } = session;
  const connected = useOnline();
  const router = useRouter();
  const online = connected && status !== "offline";

  return (
    <HomeScreen
      managerFirstName={
        status === "authenticated"
          ? session.user.name.trim().split(/\s+/)[0]
          : undefined
      }
      request={request}
      online={online}
      canRequest={online && status === "authenticated"}
      sample={env.useSampleIndicators}
      onOpenRisk={() => router.navigate("/clientes-em-risco")}
    />
  );
}
