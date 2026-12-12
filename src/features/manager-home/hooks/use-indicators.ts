import { useCallback, useEffect, useState } from "react";

import { HttpError, type HttpRequest } from "@/services/http";

import { type CachedIndicators, indicatorsCache } from "../indicators-cache";
import { sampleIndicators } from "../sample-indicators";
import { indicatorsService } from "../services/indicators-service";
import type { Indicators } from "../types";

export type UseIndicatorsInput = {
  request: HttpRequest;
  /** A verified session with a connection. */
  canRequest: boolean;
  sample: boolean;
};

export function useIndicators({
  request,
  canRequest,
  sample,
}: UseIndicatorsInput) {
  const [fresh, setFresh] = useState<Indicators>();
  const [saved, setSaved] = useState<CachedIndicators | null>(null);
  const [failure, setFailure] = useState<"network" | "other">();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (sample) return;
    void indicatorsCache
      .load()
      .then(setSaved)
      .catch(() => {});
  }, [sample]);

  const load = useCallback(async () => {
    if (sample || !canRequest) return;
    // Captured before requesting, so an ended session cannot save the answer.
    const scope = indicatorsCache.scope();
    let data: Indicators;
    try {
      data = await indicatorsService.getIndicators(request);
    } catch (error) {
      setFailure(
        error instanceof HttpError && error.isNetworkError
          ? "network"
          : "other",
      );
      return;
    }

    const completedAt = new Date();
    setFresh(data);
    setFailure(undefined);
    try {
      await indicatorsCache.save(data, scope);
      setSaved(await indicatorsCache.load());
    } catch {
      // Keep the fresh indicators when local persistence is unavailable.
    }
    return completedAt;
  }, [canRequest, request, sample]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const retry = useCallback(async () => {
    setFailure(undefined);
    await load();
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      return await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  return {
    fresh: sample ? sampleIndicators : fresh,
    saved,
    failure,
    refreshing,
    retry,
    refresh,
  };
}
