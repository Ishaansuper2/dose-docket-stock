import { History, Menu, Settings } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HistoryDialog } from "./HistoryDialog";
import { SettingsDialog } from "./SettingsDialog";

const ITEM = "min-h-14 cursor-pointer gap-3 rounded-none px-4 py-3 [&>svg]:size-5";

/** The "≡" menu in the Home header: Dose History and Settings. */
export function HomeMenu() {
  const [view, setView] = useState<"history" | "settings" | null>(null);
  const close = (open: boolean) => {
    if (!open) setView(null);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-12 shrink-0 [&_svg]:size-6" aria-label="Menu">
            <Menu />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 rounded-xl p-0 shadow-lg">
          <DropdownMenuItem className={ITEM} onSelect={() => setView("history")}>
            <History className="text-primary" aria-hidden />
            <span>
              <span className="block text-base font-bold text-foreground">Dose History</span>
              <span className="block text-sm text-muted-foreground">Past 3 days</span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="m-0" />
          <DropdownMenuItem className={ITEM} onSelect={() => setView("settings")}>
            <Settings className="text-muted-foreground" aria-hidden />
            <span>
              <span className="block text-base font-bold text-foreground">Settings</span>
              <span className="block text-sm text-muted-foreground">Reset demo data</span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <HistoryDialog open={view === "history"} onOpenChange={close} />
      <SettingsDialog open={view === "settings"} onOpenChange={close} />
    </>
  );
}
