import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatQty, pluralUnit } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import type { Medicine } from "@/lib/medman/types";

/** The "+ Restock" button by default; pass children to open the popup from another button. */
export function RestockDialog({ medicine, children }: { medicine: Medicine; children?: ReactNode }) {
  const { restock } = useMedStore();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("10");
  const amount = Number(qty);
  const valid = qty.trim() !== "" && Number.isFinite(amount) && amount > 0;
  const inputId = `restock-${medicine.id}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ?? (
          <Button variant="outline" className="h-12 bg-card text-base font-bold [&_svg]:size-5">
            <Plus /> Restock
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[390px] rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">
            Restock {medicine.name} {medicine.strength}
          </DialogTitle>
          <DialogDescription className="text-base">
            Currently {formatQty(medicine.stock, medicine.unit)} in stock.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            restock(medicine.id, amount);
            setOpen(false);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor={inputId} className="text-base">
              How many {pluralUnit(medicine.unit)} to add
            </Label>
            <Input
              id={inputId}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="h-12 text-lg md:text-lg"
            />
          </div>
          <Button type="submit" disabled={!valid} className="h-12 w-full text-base font-bold">
            Add to stock
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
