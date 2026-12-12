import { indicatorsStorage, type KeyValueStorage } from "./indicators-storage";
import { parseIndicators } from "./indicators-validation";
import type { Indicators } from "./types";

export type CachedIndicators = { indicators: Indicators; savedAt: string };

const cacheKey = "distrilux.indicators";
const savedInstant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function parseCached(raw: string): CachedIndicators {
  const data = JSON.parse(raw) as { indicators?: unknown; savedAt?: unknown };
  const { savedAt } = data;
  if (
    typeof savedAt !== "string" ||
    !savedInstant.test(savedAt) ||
    Number.isNaN(Date.parse(savedAt))
  ) {
    throw new Error("Invalid saved indicators.");
  }
  return { indicators: parseIndicators(data.indicators), savedAt };
}

/**
 * The only thing the app keeps about the business: the aggregate indicators.
 * Operations run one at a time, and clearing starts a new generation, so a
 * response of an ended session can never be written back.
 */
export function createIndicatorsCache(storage: KeyValueStorage) {
  let generation = 0;
  let queue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = queue.then(task);
    queue = result.catch(() => {});
    return result;
  }

  return {
    /** Capture before requesting; `save` ignores a scope that was cleared. */
    scope(): number {
      return generation;
    },
    load(): Promise<CachedIndicators | null> {
      return enqueue(async () => {
        const raw = await storage.getItem(cacheKey);
        if (raw === null) return null;
        try {
          return parseCached(raw);
        } catch {
          await storage.removeItem(cacheKey);
          return null;
        }
      });
    },
    save(indicators: Indicators, scope: number): Promise<void> {
      return enqueue(async () => {
        if (scope !== generation) return;
        const record: CachedIndicators = {
          indicators: parseIndicators(indicators),
          savedAt: new Date().toISOString(),
        };
        await storage.setItem(cacheKey, JSON.stringify(record));
      });
    },
    clear(): Promise<void> {
      generation += 1;
      return enqueue(() => storage.removeItem(cacheKey));
    },
  };
}

export const indicatorsCache = createIndicatorsCache(indicatorsStorage);
