import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CallForm } from "./CallForm";
import type { Call } from "@/types/Call";

export const CallDialog = ({
  open,
  onOpenChange,
  call,
  type,
}: {
  open: boolean;
  onOpenChange: React.Dispatch<React.SetStateAction<boolean>>;
  call?: Call;
  type: "create" | "edit";
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[440px] rounded-2xl border border-line bg-card p-0 shadow-pop overflow-hidden gap-0">
        <DialogHeader className="border-b border-line px-5 py-4 text-left">
          <DialogTitle className="text-[16px] font-semibold text-ink">
            {type === "create" ? "Add call" : "Edit call"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {type === "create"
              ? "Log a new call with automatic duration and earnings calculation."
              : "Update call details, status, or times."}
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 py-4">
          <CallForm
            call={call}
            onClose={onOpenChange}
            type={type}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
