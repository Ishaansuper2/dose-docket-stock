import type { SupabaseClient } from "@supabase/supabase-js";

export type HouseholdRow = {
  id: string;
  name: string;
  invite_code: string;
};

export type HouseholdMemberRow = {
  household_id: string;
  user_id: string;
  display_name: string | null;
  role: "owner" | "member";
};

export type LinkedHousehold = HouseholdRow & {
  members: HouseholdMemberRow[];
};

const FAMILY_CHANGED_EVENT = "medman:family-changed";

export function formatSupabaseError(err: unknown, fallback: string): string {
  if (err && typeof err === "object") {
    const rec = err as {
      message?: unknown;
      code?: unknown;
      details?: unknown;
      hint?: unknown;
    };
    const msg = typeof rec.message === "string" && rec.message.trim() ? rec.message.trim() : "";
    const code = typeof rec.code === "string" && rec.code.trim() ? rec.code.trim() : "";
    const hint = typeof rec.hint === "string" && rec.hint.trim() ? rec.hint.trim() : "";

    if (msg || code) {
      const header = code ? `[${code}] ${msg || fallback}` : msg;
      return hint ? `${header} — ${hint}` : header;
    }
  }
  if (typeof err === "string" && err.trim()) return err.trim();
  return fallback;
}

export async function fetchLinkedHouseholds(
  client: SupabaseClient,
  userId: string,
): Promise<LinkedHousehold[]> {
  const { data: myMemberships, error: membershipError } = await client
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId);

  if (membershipError) throw membershipError;

  const ids = Array.from(
    new Set((myMemberships ?? []).map((row) => String(row["household_id"]))),
  );

  if (ids.length === 0) {
    return [];
  }

  const [householdsRes, membersRes] = await Promise.all([
    client.from("households").select("id, name, invite_code").in("id", ids),
    client
      .from("household_members")
      .select("household_id, user_id, display_name, role")
      .in("household_id", ids)
      .order("joined_at", { ascending: true }),
  ]);

  if (householdsRes.error) throw householdsRes.error;
  if (membersRes.error) throw membersRes.error;

  const membersByHousehold = new Map<string, HouseholdMemberRow[]>();
  for (const m of membersRes.data ?? []) {
    const entry: HouseholdMemberRow = {
      household_id: String(m["household_id"]),
      user_id: String(m["user_id"]),
      display_name: typeof m["display_name"] === "string" ? m["display_name"] : null,
      role: m["role"] === "owner" ? "owner" : "member",
    };
    const existing = membersByHousehold.get(entry.household_id) ?? [];
    existing.push(entry);
    membersByHousehold.set(entry.household_id, existing);
  }

  return (householdsRes.data ?? []).map((h) => {
    const id = String(h["id"]);
    return {
      id,
      name: String(h["name"]),
      invite_code: String(h["invite_code"]),
      members: membersByHousehold.get(id) ?? [],
    };
  });
}

export function notifyFamilyChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(FAMILY_CHANGED_EVENT));
}

export function subscribeFamilyChanged(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(FAMILY_CHANGED_EVENT, listener);
  return () => window.removeEventListener(FAMILY_CHANGED_EVENT, listener);
}
