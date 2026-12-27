import { History, Menu, Settings, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FamilyCircleDialog } from "./FamilyCircleDialog";
import { HistoryDialog } from "./HistoryDialog";
import { SettingsDialog } from "./SettingsDialog";

const ITEM = "min-h-14 cursor-pointer gap-3 rounded-none px-4 py-3 [&>svg]:size-5";

type HomeMenuProps = {
  familyOpen?: boolean;
  onFamilyOpenChange?: (open: boolean) => void;
};

/** The "≡" menu in the Home header: Dose History, Family Circle, and Settings. */
export function HomeMenu({ familyOpen, onFamilyOpenChange }: HomeMenuProps = {}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [internalFamilyOpen, setInternalFamilyOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isFamilyOpen = familyOpen ?? internalFamilyOpen;
  const setFamilyOpen = onFamilyOpenChange ?? setInternalFamilyOpen;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-12 shrink-0 [&_svg]:size-6" aria-label="Menu">
            <Menu />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 rounded-xl p-0 shadow-lg">
          <DropdownMenuItem className={ITEM} onSelect={() => setHistoryOpen(true)}>
            <History className="text-primary" aria-hidden />
            <span>
              <span className="block text-base font-bold text-foreground">Dose History</span>
              <span className="block text-sm text-muted-foreground">Today &amp; past 2 days</span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="m-0" />
          <DropdownMenuItem className={ITEM} onSelect={() => setFamilyOpen(true)}>
            <Users className="text-primary" aria-hidden />
            <span>
              <span className="block text-base font-bold text-foreground">Family Circle</span>
              <span className="block text-sm text-muted-foreground">Link & manage family</span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="m-0" />
          <DropdownMenuItem className={ITEM} onSelect={() => setSettingsOpen(true)}>
            <Settings className="text-muted-foreground" aria-hidden />
            <span>
              <span className="block text-base font-bold text-foreground">Settings</span>
              <span className="block text-sm text-muted-foreground">Account & demo data</span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} />
      <FamilyCircleDialog open={isFamilyOpen} onOpenChange={setFamilyOpen} />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </>
  );
}
