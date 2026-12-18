import { Settings } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useMedStore } from "@/lib/medman/store";

export function SettingsDialog() {
  const { resetDemoData } = useMedStore();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="size-12 [&_svg]:size-6" aria-label="Settings">
          <Settings />
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[390px] rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Settings</DialogTitle>
          <DialogDescription className="text-base">
            Restore the sample medicines and clear today's progress.
          </DialogDescription>
        </DialogHeader>
        <Button
          variant="destructive"
          className="h-12 text-base font-bold"
          onClick={() => {
            resetDemoData();
            setOpen(false);
          }}
        >
          Reset Demo Data
        </Button>
      </DialogContent>
    </Dialog>
  );
}
