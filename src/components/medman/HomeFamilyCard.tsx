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
  isYou,
}: {
  member: HouseholdMemberRow;
  householdName: string;
  isYou: boolean;
}) {
  const label = member.display_name?.trim() || "Family Member";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex shrink-0 items-center gap-2.5 rounded-lg bg-secondary py-2 pr-2 pl-3 text-left"
          aria-label={`${label}${isYou ? " (You)" : ""}: Linked. View details`}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-accent-foreground">
            {label.charAt(0).toUpperCase()}
          </span>
          <span className="text-sm leading-tight">
            <span className="flex items-center gap-1 font-bold text-foreground">
              <span className="max-w-[110px] truncate">{label}</span>
              {isYou ? <span className="text-xs font-normal text-muted-foreground">(You)</span> : null}
            </span>
            <span className="block text-muted-foreground">Linked</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center justify-center gap-2 text-xl sm:justify-start">
            <span>{label}</span>
            {isYou ? <span className="text-sm font-normal text-muted-foreground">(You)</span> : null}
            <PillBadge tone={member.role === "owner" ? "primary" : "neutral"}>
              {member.role === "owner" ? "Owner" : "Member"}
            </PillBadge>
          </DialogTitle>
          <DialogDescription className="text-sm">{householdName}</DialogDescription>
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
 * - Linked to a Family Circle: compact, horizontally scrollable mini-cards.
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

  const allMembers = households.flatMap((household) =>
    household.members.map((member) => ({
      member,
      householdName: household.name,
    })),
  );
  const headingLabel = households.length === 1 ? `Family · ${households[0]!.name}` : "Family";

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
          {allMembers.map(({ member, householdName }) => (
            <li key={`${member.household_id}:${member.user_id}`} className="shrink-0">
              <MemberMiniCard
                member={member}
                householdName={householdName}
                isYou={member.user_id === user.id}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
