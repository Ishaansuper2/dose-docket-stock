import { LogIn, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { FamilyCircleSection } from "./FamilyCircleSection";

export function FamilyCircleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { user, openSignIn } = useAuth();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Users className="size-5 text-primary" aria-hidden />
            Family Circle
          </DialogTitle>
          <DialogDescription className="text-sm">
            Create or join a family using a 6-character code and manage members.
          </DialogDescription>
        </DialogHeader>

        {user ? (
          <FamilyCircleSection />
        ) : (
          <section className="space-y-4 rounded-xl border bg-muted/30 p-4 text-center" aria-label="Account required">
            <Users className="mx-auto size-8 text-primary" aria-hidden />
            <div className="space-y-1">
              <p className="text-base font-bold text-foreground">Sign in to use Family Circle</p>
              <p className="text-sm text-muted-foreground">
                Family Circle requires an account so you can safely link with family members across devices.
              </p>
            </div>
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
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}
