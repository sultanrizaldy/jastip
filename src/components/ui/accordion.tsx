"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconMinus, IconPlus } from "./icons";

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

/** Aksordion: judul serif, ikon +/− dalam lingkaran. Buka-tutup lewat grid-template-rows. */
export function Accordion({
  items,
  defaultOpen = [],
  multiple = true,
  className,
}: {
  items: AccordionItem[];
  defaultOpen?: string[];
  multiple?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const base = useId();
  const toggle = (id: string) =>
    setOpen((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : multiple ? [...cur, id] : [id],
    );

  return (
    <div className={cn("divide-line border-ink divide-y border-y", className)}>
      {items.map((item) => {
        const isOpen = open.includes(item.id);
        const panelId = `${base}-${item.id}`;
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                id={`${panelId}-btn`}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="font-display flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-[24px] leading-tight font-semibold md:text-[28px]"
              >
                {item.title}
                <span className="border-ink grid size-7 shrink-0 place-items-center rounded-full border">
                  {isOpen ? <IconMinus size={14} /> : <IconPlus size={14} />}
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={`${panelId}-btn`}
              data-open={isOpen}
              className="acc-panel"
              aria-hidden={!isOpen}
            >
              <div>
                <div className="text-ink-soft pb-5 text-[14px] leading-relaxed md:text-[15px]">
                  {item.content}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
