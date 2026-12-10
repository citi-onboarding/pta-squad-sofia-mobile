import { RiskListScreen } from "@/features/risk-customers";
import { useOnline } from "@/shared/hooks/use-online";

import { useSession } from "./session-provider";

export function RiskCustomersEntry() {
  const { status, request } = useSession();
  const online = useOnline() && status !== "offline";

  return (
    <RiskListScreen
      request={request}
      online={online}
      canRequest={online && status === "authenticated"}
    />
  );
}
