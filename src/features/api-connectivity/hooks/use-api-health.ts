import { useCallback, useEffect, useReducer } from "react";

import { apiConnectivityService } from "../services/api-connectivity-service";

export type ApiHealthStatus = "checking" | "online" | "offline";

type Action = { type: ApiHealthStatus };

function reducer(_status: ApiHealthStatus, action: Action): ApiHealthStatus {
  return action.type;
}

export type UseApiHealthResult = {
  status: ApiHealthStatus;
  retry: () => void;
};

export function useApiHealth(): UseApiHealthResult {
  const [status, dispatch] = useReducer(reducer, "checking");
  const [attempt, nextAttempt] = useReducer((n: number) => n + 1, 0);

  const retry = useCallback(() => nextAttempt(), []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function check() {
      dispatch({ type: "checking" });
      try {
        await apiConnectivityService.checkHealth(controller.signal);
        if (active) dispatch({ type: "online" });
      } catch {
        if (active) dispatch({ type: "offline" });
      }
    }

    check();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  return { status, retry };
}
