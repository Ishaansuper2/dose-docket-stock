import { Check, Copy, Loader2, LogOut, RefreshCw, Trash2, UserPlus, Users } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import {
  fetchLinkedHouseholds,
  formatSupabaseError,
  notifyFamilyChanged,
  type LinkedHousehold,
} from "@/lib/medman/family";
import { backfillHouseholdId } from "@/lib/medman/sync";
import { supabase } from "@/lib/supabase";

type PendingAction =
  | { kind: "delete"; household: LinkedHousehold }
  | { kind: "leave"; household: LinkedHousehold };

export function FamilyCircleSection() {
  const { user } = useAuth();
  const [households, setHouseholds] = useState<LinkedHousehold[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [familyName, setFamilyName] = useState("");
  const [creating, setCreating] = useState(false);

  const [inviteCode, setInviteCode] = useState("");
  const [joining, setJoining] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [submittingAction, setSubmittingAction] = useState(false);

  const loadHouseholds = useCallback(async () => {
    if (!supabase || !user) {
      setHouseholds([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const linked = await fetchLinkedHouseholds(supabase, user.id);
      setHouseholds(linked);
    } catch (err) {
      setError(formatSupabaseError(err, "Could not load family details."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadHouseholds();
  }, [loadHouseholds]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    const trimmed = familyName.trim();
    if (!trimmed) {
      setError("Please enter a family name first.");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const { data: created, error: rpcError } = await supabase.rpc("create_household", {
        household_name: trimmed,
      });
      if (rpcError) throw rpcError;

      const createdId =
        created && typeof created === "object" && "id" in created && typeof created.id === "string"
          ? created.id
          : null;
      if (createdId && user) {
        await backfillHouseholdId(supabase, user.id, createdId);
      }

      setFamilyName("");
      toast.success("Family Circle created!");
      await loadHouseholds();
      notifyFamilyChanged();
    } catch (err) {
      setError(formatSupabaseError(err, "Could not create family."));
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    const cleanCode = inviteCode.trim().toUpperCase();
    if (cleanCode.length !== 6) {
      setError("Please enter a 6-character family code.");
      return;
    }

    setJoining(true);
    setError(null);

    try {
      const { data: joined, error: rpcError } = await supabase.rpc("join_household_by_code", {
        code: cleanCode,
      });
      if (rpcError) throw rpcError;

      const joinedId =
        joined && typeof joined === "object" && "id" in joined && typeof joined.id === "string"
          ? joined.id
          : null;
      if (joinedId && user) {
        await backfillHouseholdId(supabase, user.id, joinedId);
      }

      setInviteCode("");
      toast.success("Joined Family Circle!");
      await loadHouseholds();
      notifyFamilyChanged();
    } catch (err) {
      setError(formatSupabaseError(err, "Could not join family."));
    } finally {
      setJoining(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!supabase || !pendingAction) return;

    const { kind, household } = pendingAction;
    setSubmittingAction(true);
    setError(null);

    try {
      const rpcName = kind === "delete" ? "delete_household" : "leave_household";
      const { error: rpcError } = await supabase.rpc(rpcName, {
        target_household_id: household.id,
      });
      if (rpcError) throw rpcError;

      setPendingAction(null);
      toast.success(
        kind === "delete"
          ? `Deleted "${household.name}".`
          : `Left "${household.name}".`,
      );
      await loadHouseholds();
      notifyFamilyChanged();
    } catch (err) {
      setPendingAction(null);
      setError(
        formatSupabaseError(
          err,
          kind === "delete" ? "Could not delete family." : "Could not leave family.",
        ),
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      toast.success(`Copied code ${code}`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      toast.info(`Share this code: ${code}`);
    }
  };

  if (!user || !supabase) return null;

  return (
    <section className="space-y-4 rounded-xl border bg-muted/30 p-4" aria-label="Family Circle">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-5 text-primary" aria-hidden />
          <h3 className="text-base font-bold text-foreground">Family Circle</h3>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Refresh family circle"
          onClick={() => void loadHouseholds()}
          disabled={loading}
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          className="break-words rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          <span>Loading family members...</span>
        </div>
      ) : households.length > 0 ? (
        <div className="space-y-3">
          {households.map((household) => {
            const myMembership = household.members.find((m) => m.user_id === user.id);
            const isOwner = myMembership?.role === "owner";
            return (
              <div key={household.id} className="space-y-3 rounded-lg border bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">{household.name}</p>
                    <p className="text-xs text-muted-foreground">Share this code to invite family</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 shrink-0 gap-1.5 font-mono text-sm font-bold tracking-widest"
                    onClick={() => void handleCopy(household.id, household.invite_code)}
                  >
                    {household.invite_code}
                    {copiedId === household.id ? (
                      <Check className="size-3.5 text-success" aria-hidden />
                    ) : (
                      <Copy className="size-3.5" aria-hidden />
                    )}
                  </Button>
                </div>

                <ul className="space-y-1.5 border-t pt-2.5" aria-label={`${household.name} members`}>
                  {household.members.map((member) => {
                    const isYou = member.user_id === user.id;
                    const label = member.display_name?.trim() || "Family Member";
                    return (
                      <li
                        key={`${member.household_id}:${member.user_id}`}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="truncate text-foreground">
                          {label}
                          {isYou ? <span className="ml-1 text-xs text-muted-foreground">(You)</span> : null}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold capitalize ${
                            member.role === "owner"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {member.role}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="border-t pt-2.5">
                  {isOwner ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="h-10 w-full gap-1.5 text-sm font-bold"
                      disabled={submittingAction}
                      onClick={() => setPendingAction({ kind: "delete", household })}
                    >
                      <Trash2 className="size-4" aria-hidden />
                      Delete Family
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-10 w-full gap-1.5 border-destructive/40 text-sm font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={submittingAction}
                      onClick={() => setPendingAction({ kind: "leave", household })}
                    >
                      <LogOut className="size-4" aria-hidden />
                      Leave Family
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          You aren't linked to a family yet. Create one below or enter a 6-character code.
        </p>
      )}

      <form onSubmit={handleCreate} className="space-y-2 border-t pt-3">
        <Label htmlFor="family-name-input" className="text-sm font-bold">
          Create Family
        </Label>
        <div className="flex gap-2">
          <Input
            id="family-name-input"
            type="text"
            placeholder="e.g. Sharma Family"
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
            className="h-11 bg-card text-sm"
            disabled={creating}
          />
          <Button type="submit" className="h-11 shrink-0 px-4 text-sm font-bold" disabled={creating}>
            {creating ? <Loader2 className="size-4 animate-spin" /> : "Create"}
          </Button>
        </div>
      </form>

      <form onSubmit={handleJoin} className="space-y-2 border-t pt-3">
        <Label htmlFor="family-code-input" className="text-sm font-bold">
          Join Family
        </Label>
        <div className="flex gap-2">
          <Input
            id="family-code-input"
            type="text"
            placeholder="6-char code"
            maxLength={6}
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            className="h-11 bg-card font-mono text-sm tracking-widest uppercase"
            disabled={joining}
          />
          <Button
            type="submit"
            variant="secondary"
            className="h-11 shrink-0 gap-1.5 px-4 text-sm font-bold"
            disabled={joining}
          >
            {joining ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" aria-hidden />}
            Join
          </Button>
        </div>
      </form>

      <AlertDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open && !submittingAction) setPendingAction(null);
        }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[360px] rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.kind === "delete"
                ? `Delete "${pendingAction.household.name}"?`
                : `Leave "${pendingAction?.household.name ?? "family"}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.kind === "delete"
                ? "This permanently deletes the family circle and unlinks all members. Nobody's medicines are deleted."
                : "You will be removed from this family circle and your medicines will be unlinked from it. None of your medicines are deleted."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submittingAction}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={submittingAction}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmAction();
              }}
            >
              {submittingAction ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden />
              ) : null}
              {pendingAction?.kind === "delete" ? "Delete Family" : "Leave Family"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
