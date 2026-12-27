import { LogIn, LogOut, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { useMedStore } from "@/lib/medman/store";

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { resetDemoData } = useMedStore();
  const { user, displayName, openSignIn, signOut } = useAuth();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Settings</DialogTitle>
          <DialogDescription className="text-sm">
            Manage your account or reset local demo data.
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
      </DialogContent>
    </Dialog>
  );
}
