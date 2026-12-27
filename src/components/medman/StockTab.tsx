import { Link } from "@tanstack/react-router";
import { Loader2, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { daysLeft, expiryStatus, formatExpiry, formatQty, stockLevel, type StockLevel } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import type { Medicine } from "@/lib/medman/types";
import { cn } from "@/lib/utils";
import { MedicineFormDialog } from "./MedicineFormDialog";
import { PillBadge } from "./Pill";
import { RestockDialog } from "./RestockDialog";

export type StockView = "active" | "cabinet";

const BAR_TONE: Record<StockLevel, string> = {
  danger: "bg-destructive",
  warning: "bg-warning",
  ok: "bg-primary",
};
const TEXT_TONE: Record<StockLevel, string> = {
  danger: "text-destructive",
  warning: "text-warning",
  ok: "text-primary",
};

/** The status bar is full at two weeks of stock. */
const FULL_BAR_DAYS = 14;

function SegmentedToggle({ view }: { view: StockView }) {
  const base = "flex h-12 items-center justify-center rounded-lg text-base font-bold";
  const on = "bg-card text-primary shadow-xs";
  const off = "text-muted-foreground";
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1" role="tablist" aria-label="Stock view">
      <Link
        to="/stock"
        search={{}}
        replace
        role="tab"
        aria-selected={view === "active"}
        className={cn(base, view === "active" ? on : off)}
      >
        Active Meds
      </Link>
      <Link
        to="/stock"
        search={{ view: "cabinet" }}
        replace
        role="tab"
        aria-selected={view === "cabinet"}
        className={cn(base, view === "cabinet" ? on : off)}
      >
        Home Cabinet
      </Link>
    </div>
  );
}

function CardHead({ m }: { m: Medicine }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <h2 className="min-w-0 text-lg leading-tight font-bold">
        {m.name} <span className="font-normal text-muted-foreground">{m.strength}</span>
      </h2>
      <span className="shrink-0 text-base font-bold">{formatQty(m.stock, m.unit)}</span>
    </div>
  );
}

function ExpiryLine({ m, className }: { m: Medicine; className?: string }) {
  const status = expiryStatus(m.expiry);
  return (
    <p className={cn("flex flex-wrap items-center gap-2 text-base text-muted-foreground", className)}>
      Expires {formatExpiry(m.expiry)}
      {status === "expired" && <PillBadge tone="danger">Expired</PillBadge>}
      {status === "soon" && <PillBadge tone="warning">Expiring Soon</PillBadge>}
    </p>
  );
}

function ActiveStockCard({ m }: { m: Medicine }) {
  const days = daysLeft(m);
  const level = stockLevel(days);
  const width = days === null ? 0 : Math.min(100, (days / FULL_BAR_DAYS) * 100);

  return (
    <article className="rounded-xl border bg-card p-4 shadow-xs" data-testid={`stock-${m.id}`}>
      <CardHead m={m} />
      {days !== null && (
        <>
          <p className={cn("mt-2 text-base font-bold", TEXT_TONE[level])}>
            Lasts {days} {days === 1 ? "day" : "days"}
          </p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-secondary" data-level={level}>
            <div className={cn("h-full rounded-full", BAR_TONE[level])} style={{ width: `${width}%` }} />
          </div>
        </>
      )}
      <ExpiryLine m={m} className="mt-3" />
      <div className="mt-4 grid">
        <RestockDialog medicine={m} />
      </div>
    </article>
  );
}

function CabinetCard({ m }: { m: Medicine }) {
  const { takeOne } = useMedStore();
  return (
    <article className="rounded-xl border bg-card p-4 shadow-xs" data-testid={`stock-${m.id}`}>
      <CardHead m={m} />
      <ExpiryLine m={m} className="mt-2" />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button
          className="h-12 text-base font-bold"
          disabled={m.stock <= 0}
          onClick={() => takeOne(m.id)}
        >
          Take 1
        </Button>
        <RestockDialog medicine={m} />
        <MedicineFormDialog medicine={m} defaultCategory="cabinet">
          <Button variant="outline" className="col-span-2 h-12 bg-card text-base font-bold [&_svg]:size-5">
            <Pencil /> Edit
          </Button>
        </MedicineFormDialog>
      </div>
    </article>
  );
}

export function StockTab({ view }: { view: StockView }) {
  const { data, isCloud, syncLoading, syncError } = useMedStore();
  const items = data ? data.medicines.filter((m) => m.category === view) : [];

  return (
    <div className="space-y-5">
      <h1 className="text-3xl leading-tight font-bold">Stock</h1>
      <SegmentedToggle view={view} />
      {view === "cabinet" && (
        <MedicineFormDialog defaultCategory="cabinet">
          <Button className="h-12 w-full text-base font-bold [&_svg]:size-5">
            <Plus /> Add to Cabinet
          </Button>
        </MedicineFormDialog>
      )}

      {isCloud && syncError && (
        <p role="alert" className="break-words rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {syncError}
        </p>
      )}

      {isCloud && syncLoading && !data ? (
        <section className="flex items-center justify-center gap-2 rounded-xl border bg-card p-8 text-base text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" aria-hidden />
          <span>Loading stock...</span>
        </section>
      ) : data && items.length === 0 ? (
        <section className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
          {view === "active"
            ? "No active medicine stock yet. Add a routine in Schedule or Home."
            : "Your Home Cabinet is empty. Tap Add to Cabinet to track as-needed medicines."}
        </section>
      ) : data ? (
        <div className="space-y-3">
          {items.map((m) =>
            view === "active" ? <ActiveStockCard key={m.id} m={m} /> : <CabinetCard key={m.id} m={m} />,
          )}
        </div>
      ) : null}
    </div>
  );
}
