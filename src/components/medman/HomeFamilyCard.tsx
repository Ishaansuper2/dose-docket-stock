import { Check, ChevronDown, ChevronRight, Clock, Users } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { formatQty, formatTime, historyDays, todaysDoses } from "@/lib/medman/calc";
import type { HouseholdMemberRow } from "@/lib/medman/family";
import { useMedStore } from "@/lib/medman/store";
import {
  memberStatusSummary,
  memberTodayStatusDoses,
  memberUpcomingDoses,
  type MemberSyncSnapshot,
} from "@/lib/medman/sync";
import { cn } from "@/lib/utils";
import { DoseLogRow } from "./DoseLogRow";
import { PillBadge } from "./Pill";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card px-4 pt-3 pb-2" aria-label={title}>
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

function MemberMiniCard({
  member,
  householdName,
  snapshot,
  now,
  onRefreshNow,
}: {
  member: HouseholdMemberRow;
  householdName: string;
  snapshot: MemberSyncSnapshot | undefined;
  now: Date;
  onRefreshNow: () => void;
}) {
  const label = member.display_name?.trim() || "Family Member";
  const status = memberStatusSummary(snapshot, now);

  const hasScheduledToday = snapshot ? todaysDoses(snapshot.medicines).length > 0 : false;
  const todayStatusItems = memberTodayStatusDoses(snapshot, now);
  const upcoming = memberUpcomingDoses(snapshot, now);
  const yesterday = snapshot ? historyDays(snapshot.data, now)[0] : undefined;

  return (
    <Dialog
      onOpenChange={(isOpen) => {
        if (isOpen) onRefreshNow();
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex shrink-0 items-center gap-2.5 rounded-lg bg-secondary py-2 pr-2 pl-3 text-left"
          aria-label={`${label}: ${status.text}. View details`}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-accent-foreground">
            {label.charAt(0).toUpperCase()}
          </span>
          <span className="text-sm leading-tight">
            <span className="block max-w-[120px] truncate font-bold text-foreground">{label}</span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <span className="whitespace-nowrap">{status.text}</span>
              {status.allDone ? <Check className="size-4 shrink-0 text-success" aria-hidden /> : null}
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center justify-center gap-2 text-xl sm:justify-start">
            <span>{label}</span>
            <PillBadge tone={member.role === "owner" ? "primary" : "neutral"}>
              {member.role === "owner" ? "Owner" : "Member"}
            </PillBadge>
          </DialogTitle>
          <DialogDescription className="text-sm">Family: {householdName}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Section title="Today's Status">
            {todayStatusItems.length > 0 ? (
              <ul className="mt-1 divide-y">
                {todayStatusItems.map((d) => {
                  if (d.status !== "pending") {
                    return (
                      <DoseLogRow
                        key={d.key}
                        name={d.name}
                        strength={d.strength}
                        time={formatTime(d.time)}
                        status={d.status}
                      />
                    );
                  }
                  return (
                    <li
                      key={d.key}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5"
                    >
                      <span className="min-w-0">
                        <span className="block text-base leading-tight font-bold">
                          {d.name}{" "}
                          <span className="font-normal text-muted-foreground">{d.strength}</span>
                        </span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">{formatTime(d.time)}</span>
                      </span>
                      <PillBadge tone="warning">
                        <Clock className="size-3.5" aria-hidden /> Pending
                      </PillBadge>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-2 text-sm text-muted-foreground">
                {hasScheduledToday
                  ? "No completed or overdue doses yet today."
                  : "No doses scheduled today."}
              </p>
            )}
          </Section>

          <Section title="Next 3 Upcoming Doses">
            {upcoming.length > 0 ? (
              <ul className="mt-1 divide-y">
                {upcoming.map((d) => (
                  <li
                    key={d.key}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5"
                  >
                    <span className="min-w-0">
                      <span className="block text-base leading-tight font-bold">
                        {d.name} <span className="font-normal text-muted-foreground">{d.strength}</span>
                      </span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {d.whenLabel} · {formatQty(d.doseQty, d.unit)}
                      </span>
                    </span>
                    <PillBadge tone="primary">{d.food}</PillBadge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-muted-foreground">No upcoming doses scheduled.</p>
            )}
          </Section>

          <Section title="Yesterday's Log">
            {yesterday && yesterday.entries.length > 0 ? (
              <ul className="mt-1 divide-y">
                {yesterday.entries.map((e) => (
                  <DoseLogRow
                    key={e.key}
                    name={e.name}
                    strength={e.strength}
                    time={formatTime(e.time)}
                    status={e.status}
                  />
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-muted-foreground">No doses recorded yesterday.</p>
            )}
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Real Family strip shown on Home ONLY when signed in:
 * - Demo Mode / signed out: renders nothing (no mock family data).
 * - Not linked yet: compact single-row strip that opens FamilyCircleDialog.
 * - Linked, no other members yet: compact Invite row that opens FamilyCircleDialog.
 * - Linked with other members: compact horizontally scrollable mini-cards (excludes signed-in user)
 *   showing live Supabase dose status and real 3-section member detail sheets.
 */
export function HomeFamilyCard({ onOpenFamily }: { onOpenFamily: () => void }) {
  const { user } = useAuth();
  const { isCloud, syncLoading, households, memberSnapshots } = useMedStore();
  const [open, setOpen] = useState(true);
  const [nowTick, setNowTick] = useState(() => new Date());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const timer = window.setInterval(() => {
      setNowTick(new Date());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!user || !isCloud) return null;
  if (syncLoading && households.length === 0) return null;

  if (households.length === 0) {
    return (
      <button
        type="button"
        onClick={onOpenFamily}
        className="flex h-12 w-full items-center justify-between gap-2 rounded-xl border bg-card px-4 text-left transition-colors hover:bg-muted/40"
        aria-label="No family linked — tap to set up Family Circle"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Users className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="truncate text-sm font-medium text-muted-foreground">
            No family linked — tap to set up Family Circle
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
    );
  }

  const otherMembers = households.flatMap((household) =>
    household.members
      .filter((member) => member.user_id !== user.id)
      .map((member) => ({
        member,
        householdName: household.name,
      })),
  );
  const headingLabel = households.length === 1 ? `Family · ${households[0]!.name}` : "Family";

  if (otherMembers.length === 0) {
    const waitingLabel = `${headingLabel} — Waiting for members to join`;
    return (
      <button
        type="button"
        onClick={onOpenFamily}
        className="flex h-12 w-full items-center justify-between gap-2 rounded-xl border bg-card px-4 text-left transition-colors hover:bg-muted/40"
        aria-label={`${waitingLabel} · Invite`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Users className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="truncate text-sm text-muted-foreground">{waitingLabel}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary">
          Invite
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </button>
    );
  }

  return (
    <section className="rounded-xl border bg-card" aria-label="Family">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-12 w-full items-center justify-between gap-2 px-4 text-base font-bold"
      >
        <span className="truncate">{headingLabel}</span>
        <ChevronDown className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul className="scrollbar-none flex gap-3 overflow-x-auto px-4 pb-4" aria-label="Linked family members">
          {otherMembers.map(({ member, householdName }) => (
            <li key={`${member.household_id}:${member.user_id}`} className="shrink-0">
              <MemberMiniCard
                member={member}
                householdName={householdName}
                snapshot={memberSnapshots[member.user_id]}
                now={nowTick}
                onRefreshNow={() => setNowTick(new Date())}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
