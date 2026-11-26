/** Response of GET /health/live in the portal API. */
export type ApiHealth = { status: "ok" };

export function isApiHealth(payload: unknown): payload is ApiHealth {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "status" in payload &&
    payload.status === "ok"
  );
}
