import { httpClient } from "@/services/http";

import { type ApiHealth, isApiHealth } from "../types";

export const API_HEALTH_PATH = "/health/live";

export const apiConnectivityService = {
  checkHealth: async (signal?: AbortSignal): Promise<ApiHealth> => {
    const payload = await httpClient.get<unknown>(API_HEALTH_PATH, { signal });

    if (!isApiHealth(payload)) {
      throw new Error("Unexpected health payload.");
    }

    return payload;
  },
};
