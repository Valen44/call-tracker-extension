import { useContext, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { CallDialog } from "@/dashboard/components/CallForm/CallDialog";
import type { Call } from "@/types/Call";
import callService from "@/services/callService";
import { CallContext } from "@/dashboard/context/CallContext";
import { toast } from "sonner";
import { DeleteDialog } from "../DeleteDialog";

export const ActionsDropDown = ({ call }: { call: Call }) => {
  const [openDeleteDialog, setOpenDeleteDialog] = useState<boolean>(false);
  const [openEditDialog, setOpenEditDialog] = useState<boolean>(false);
  const { reloadTable } = useContext(CallContext);

  const handleDelete = async () => {
    try {
      await callService.deleteCall(call.id);
      reloadTable();
      toast.success("Call deleted");
    } catch (error) {
      toast.error("Couldn't delete call");
      console.error("Error while deleting call", error);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {call.status === "onGoing" && (
        <button
          type="button"
          onClick={() => setOpenEditDialog(true)}
          className="rounded-md bg-warn/15 px-2 py-1 text-[11.5px] font-medium text-ink ring-1 ring-inset ring-warn/30 hover:bg-warn/25 transition-colors whitespace-nowrap"
        >
          Resolve
        </button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="grid size-7 place-items-center rounded-md text-muted-ink hover:bg-soft hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            aria-label="Call actions"
          >
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem onClick={() => setOpenEditDialog(true)}>
            <Pencil className="size-3.5 mr-2 text-muted-ink" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-down focus:text-down"
            onClick={() => setOpenDeleteDialog(true)}
          >
            <Trash2 className="size-3.5 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteDialog
        open={openDeleteDialog}
        onOpenChange={setOpenDeleteDialog}
        title="Delete call"
        description="This removes the call record permanently."
        onConfirm={handleDelete}
      />
      <CallDialog
        open={openEditDialog}
        onOpenChange={setOpenEditDialog}
        call={call}
        type="edit"
      />
    </div>
  );
};
