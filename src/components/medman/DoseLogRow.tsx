import { Check } from "lucide-react";
import type { DoseStatus } from "@/lib/medman/types";
import { PillBadge } from "./Pill";

export function StatusBadge({ status }: { status: DoseStatus }) {
  return status === "taken" ? (
    <PillBadge tone="success">
      Taken <Check className="size-4" aria-hidden />
    </PillBadge>
  ) : (
    <PillBadge tone="warning">Skipped</PillBadge>
  );
}

/** One past dose: name, strength, time and a Taken / Skipped badge. */
export function DoseLogRow({
  name,
  strength,
  time,
  status,
}: {
  name: string;
  strength: string;
  time: string;
  status: DoseStatus;
}) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
      <span className="min-w-0">
        <span className="block text-base leading-tight font-bold">
          {name} <span className="font-normal text-muted-foreground">{strength}</span>
        </span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{time}</span>
      </span>
      <StatusBadge status={status} />
    </li>
  );
}
