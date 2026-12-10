import type { HttpRequest } from "@/services/http";

import { parseIndicators } from "../indicators-validation";
import type { Indicators } from "../types";

const indicatorsPath = "/api/v1/app/indicators";

export const indicatorsService = {
  async getIndicators(request: HttpRequest): Promise<Indicators> {
    return parseIndicators(await request<unknown>(indicatorsPath));
  },
};
