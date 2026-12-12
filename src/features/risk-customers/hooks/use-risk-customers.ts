import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { HttpError, type HttpRequest } from "@/services/http";

import { riskCustomersService } from "../services/risk-customers-service";
import type { RiskCustomers } from "../types";

export type UseRiskCustomersInput = {
  request: HttpRequest;
  /** A verified session with a connection. */
  canRequest: boolean;
};

type State = { data?: RiskCustomers; failure?: "network" | "other" };

/** Customer data lives only here, in memory, while the list is open. */
export function useRiskCustomers({
  request,
  canRequest,
}: UseRiskCustomersInput) {
  const [state, setState] = useState<State>({});
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!canRequest) return;
      let current = true;
      riskCustomersService.getRiskCustomers(request).then(
        (data) => current && setState({ data }),
        (error: unknown) =>
          current &&
          setState({
            failure:
              error instanceof HttpError && error.isNetworkError
                ? "network"
                : "other",
          }),
      );
      // Leaving, losing the connection or retrying discards the list.
      return () => {
        current = false;
        setState({});
      };
      // `attempt` restarts the request on retry.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt, canRequest, request]),
  );

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { ...state, retry };
}
