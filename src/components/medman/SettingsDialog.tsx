import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMedStore } from "@/lib/medman/store";

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { resetDemoData } = useMedStore();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[390px] rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Settings</DialogTitle>
          <DialogDescription className="text-base">
            Restore the sample medicines and sample history, and clear today's progress.
          </DialogDescription>
        </DialogHeader>
        <Button
          variant="destructive"
          className="h-12 text-base font-bold"
          onClick={() => {
            resetDemoData();
            onOpenChange(false);
          }}
        >
          Reset Demo Data
        </Button>
      </DialogContent>
    </Dialog>
  );
}
