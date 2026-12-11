import { RiskListScreen } from "@/features/risk-customers";
import { useOnline } from "@/shared/hooks/use-online";

import { ManagerHeader } from "./manager-header";
import { useSession } from "./session-provider";

export function RiskCustomersEntry() {
  const { status, request } = useSession();
  const online = useOnline() && status !== "offline";

  return (
    <RiskListScreen
      header={<ManagerHeader />}
      request={request}
      online={online}
      canRequest={online && status === "authenticated"}
    />
  );
}
