import { cn } from "@/lib/cn";
import {
  ITEM_LABEL,
  PAYMENT_LABEL,
  STATUS_LABEL,
  type ItemState,
  type OrderStatus,
  type PaymentState,
} from "@/lib/orders/status";

const base =
  "inline-flex h-7 items-center rounded-pill px-3 text-[11px] font-bold tracking-[0.1em] uppercase whitespace-nowrap";

const STATUS: Record<OrderStatus, string> = {
  submitted: "bg-butter text-ink",
  stock_checked: "bg-lav text-ink",
  partially_confirmed: "bg-butter text-ink",
  awaiting_payment: "bg-blush text-ink",
  paid: "bg-ink text-white",
  purchased: "bg-ink text-white",
  packed: "bg-ink text-white",
  ready: "bg-rasp text-white",
  delivered: "bg-ink text-white",
  completed: "bg-bone text-ink border border-line-strong",
  cancelled: "bg-bone text-muted",
  rejected: "bg-bone text-muted",
};

const ITEM: Record<ItemState, string> = {
  pending: "bg-butter text-ink",
  confirmed: "bg-lav text-ink",
  price_changed: "bg-blush text-ink",
  unavailable: "bg-bone text-muted",
  purchased: "bg-ink text-white",
  cancelled: "bg-bone text-muted",
};

export const OrderStatusChip = ({ status }: { status: OrderStatus }) => (
  <span className={cn(base, STATUS[status])}>{STATUS_LABEL[status]}</span>
);
export const ItemStateChip = ({ state }: { state: ItemState }) => (
  <span className={cn(base, ITEM[state])}>{ITEM_LABEL[state]}</span>
);
export const PaymentStateChip = ({ state }: { state: PaymentState }) => (
  <span className={cn(base, "border-line-strong text-ink border bg-white")}>
    {PAYMENT_LABEL[state]}
  </span>
);
