import { ChevronDown, ChevronRight, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import {
  fetchLinkedHouseholds,
  subscribeFamilyChanged,
  type HouseholdMemberRow,
  type LinkedHousehold,
} from "@/lib/medman/family";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { PillBadge } from "./Pill";

const EMPTY_MESSAGE = "Live dose history and schedule will appear here once medicine syncing is enabled.";

function MemberDetailSection({ title }: { title: string }) {
  return (
    <section className="rounded-xl border bg-card px-4 py-3" aria-label={title}>
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{EMPTY_MESSAGE}</p>
    </section>
  );
}

function MemberMiniCard({
  member,
  householdName,
}: {
  member: HouseholdMemberRow;
  householdName: string;
}) {
  const label = member.display_name?.trim() || "Family Member";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex shrink-0 items-center gap-2.5 rounded-lg bg-secondary py-2 pr-2 pl-3 text-left"
          aria-label={`${label}: Linked. View details`}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-accent-foreground">
            {label.charAt(0).toUpperCase()}
          </span>
          <span className="text-sm leading-tight">
            <span className="block max-w-[120px] truncate font-bold text-foreground">{label}</span>
            <span className="block text-muted-foreground">Linked</span>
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
          <MemberDetailSection title="Today's Status" />
          <MemberDetailSection title="Next 3 Upcoming Doses" />
          <MemberDetailSection title="Yesterday's Log" />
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
 * - Linked with other members: compact horizontally scrollable mini-cards (excludes signed-in user).
 */
export function HomeFamilyCard({ onOpenFamily }: { onOpenFamily: () => void }) {
  const { user } = useAuth();
  const [households, setHouseholds] = useState<LinkedHousehold[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(true);

  const load = useCallback(async () => {
    if (!user || !supabase) {
      setHouseholds([]);
      setLoaded(false);
      return;
    }

    try {
      const linked = await fetchLinkedHouseholds(supabase, user.id);
      setHouseholds(linked);
    } catch {
      setHouseholds([]);
    } finally {
      setLoaded(true);
    }
  }, [user]);

  useEffect(() => {
    void load();
    return subscribeFamilyChanged(() => {
      void load();
    });
  }, [load]);

  if (!user || !supabase || !loaded) return null;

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
              <MemberMiniCard member={member} householdName={householdName} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
