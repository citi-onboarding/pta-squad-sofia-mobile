import type { HttpRequest } from "@/services/http";

export type NoticeItem = {
  id: string;
  title: string;
  customer: string;
  detail: string;
  severityLabel: string;
  tone?: "attention" | "error";
  unread?: boolean;
};
export type NoticeSnapshot = {
  items: NoticeItem[];
  newCount?: number; // Only the development preview models unread notices.
  summary?: string;
  demo?: boolean;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function calendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
  );
}

const situations = [
  "NOTICE_DUE",
  "NOTICE_OVERDUE",
  "ON_TRACK",
  "EXPIRED",
  "AUTO_RENEWED",
];

function contractNotice(value: unknown): NoticeItem[] {
  if (
    !record(value) ||
    typeof value.id !== "string" ||
    !value.id ||
    typeof value.number !== "string" ||
    !value.number ||
    typeof value.customerCode !== "string" ||
    !value.customerCode ||
    !(value.customerName === null || typeof value.customerName === "string") ||
    !calendarDate(value.startDate) ||
    !calendarDate(value.endDate) ||
    !calendarDate(value.noticeDeadline) ||
    typeof value.noticeDays !== "number" ||
    !Number.isInteger(value.noticeDays) ||
    value.noticeDays <= 0 ||
    typeof value.autoRenewal !== "boolean" ||
    !record(value.situation) ||
    typeof value.situation.label !== "string" ||
    typeof value.situation.code !== "string" ||
    !situations.includes(value.situation.code)
  )
    throw new Error("Invalid contract response.");
  const code = value.situation.code;
  if (code !== "NOTICE_DUE" && code !== "NOTICE_OVERDUE") return [];
  const displayDate = (date: string) => date.split("-").reverse().join("/");
  return [
    {
      id: value.id,
      title: `Contrato ${value.number}`,
      customer: value.customerName ?? value.customerCode,
      detail: `Data limite de aviso ${displayDate(value.noticeDeadline)} · fim da vigência ${displayDate(value.endDate)}.`,
      severityLabel: value.situation.label,
      tone: code === "NOTICE_OVERDUE" ? "error" : "attention",
    },
  ];
}

const preview =
  __DEV__ && typeof window !== "undefined" && window.location
    ? new URLSearchParams(window.location.search).get("noticeDemo")
    : null;
export async function loadManagerNotices(
  request?: HttpRequest,
): Promise<NoticeSnapshot | null> {
  if (__DEV__ && preview === "empty")
    return { items: [], newCount: 0, demo: true };
  if (__DEV__ && preview === "new") {
    const items: NoticeItem[] = [
      {
        id: "demo-1",
        title: "Contrato DEMO-031",
        customer: "Distribuidora Exemplo",
        detail: "Data limite de aviso 02/12 · fim da vigência 31/01.",
        severityLabel: "Avisar até 02/12",
        unread: true,
      },
      {
        id: "demo-2",
        title: "Contrato DEMO-027",
        customer: "Construtora Exemplo",
        detail: "Data limite de aviso 09/11.",
        severityLabel: "Prazo de aviso vencido",
        tone: "error",
        unread: true,
      },
      {
        id: "demo-3",
        title: "Pedido DEMO-1036",
        customer: "Instaladora Exemplo",
        detail: "A decisão ocorre pelo portal.",
        severityLabel: "Com o financeiro há mais de 1 dia útil",
        unread: true,
      },
    ];
    return { items, newCount: 3, summary: items[0].title, demo: true };
  }
  if (!request) return null;
  const body = await request<unknown>("/api/v1/contracts");
  if (!record(body) || !Array.isArray(body.items))
    throw new Error("Invalid contracts response.");
  const items = body.items.flatMap(contractNotice);
  return { items, summary: items[0]?.title };
}
