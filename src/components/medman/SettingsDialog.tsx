import { Loader2, LogIn, LogOut, Sparkles, UserCircle2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { useMedStore } from "@/lib/medman/store";

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data, isCloud, resetDemoData, addSampleMedicinesToAccount } = useMedStore();
  const { user, displayName, openSignIn, signOut } = useAuth();
  const [seeding, setSeeding] = useState(false);

  const hasCloudMeds = Boolean(isCloud && data && data.medicines.length > 0);

  const handleAddSampleMeds = async () => {
    setSeeding(true);
    try {
      const result = await addSampleMedicinesToAccount();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (result.skipped) {
        toast.info("Your account already has medicines — sample medicines were skipped.");
        return;
      }
      toast.success(`Added ${result.added} sample medicines to your account.`);
      onOpenChange(false);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Settings</DialogTitle>
          <DialogDescription className="text-sm">
            {user ? "Manage your account or add sample medicines." : "Manage your account or reset local demo data."}
          </DialogDescription>
        </DialogHeader>

        <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Account status">
          <div className="flex items-start gap-3">
            <UserCircle2 className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1">
              {user ? (
                <>
                  <p className="text-base font-bold text-foreground">Signed in as {displayName}</p>
                  {user.email ? (
                    <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                  ) : null}
                </>
              ) : (
                <>
                  <p className="text-base font-bold text-foreground">Demo Mode</p>
                  <p className="text-sm text-muted-foreground">
                    Sample data is stored only on this device.
                  </p>
                </>
              )}
            </div>
          </div>

          {user ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full gap-2 text-sm font-bold"
              onClick={() => {
                onOpenChange(false);
                void signOut();
              }}
            >
              <LogOut className="size-4" aria-hidden />
              Sign Out
            </Button>
          ) : (
            <Button
              type="button"
              className="h-11 w-full gap-2 text-sm font-bold"
              onClick={() => {
                onOpenChange(false);
                openSignIn();
              }}
            >
              <LogIn className="size-4" aria-hidden />
              Sign In / Sign Up
            </Button>
          )}
        </section>

        {user ? (
          <section className="space-y-2 border-t pt-4" aria-label="Sample medicines">
            <p className="text-sm font-bold text-foreground">Sample Medicines</p>
            <p className="text-xs text-muted-foreground">
              {hasCloudMeds
                ? "Your account already has medicines, so sample data will not overwrite or duplicate them."
                : "Insert the 4 starter medicines (Metformin, Telma, Augmentin, Dolo) into your account to test syncing."}
            </p>
            <Button
              type="button"
              variant="secondary"
              className="h-11 w-full gap-2 text-sm font-bold"
              disabled={seeding || hasCloudMeds}
              onClick={() => void handleAddSampleMeds()}
            >
              {seeding ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
              Add Sample Medicines (To My Account)
            </Button>
          </section>
        ) : (
          <section className="space-y-2 border-t pt-4" aria-label="Demo data">
            <p className="text-sm font-bold text-foreground">Local Demo Data</p>
            <p className="text-xs text-muted-foreground">
              Reset Demo Data resets only local sample medicines and history in this browser. It does not affect Supabase accounts or Family Circles.
            </p>
            <Button
              variant="destructive"
              className="h-11 w-full text-sm font-bold"
              onClick={() => {
                resetDemoData();
                onOpenChange(false);
              }}
            >
              Reset Demo Data
            </Button>
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}
