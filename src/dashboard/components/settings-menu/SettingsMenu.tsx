import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ChevronsUpDown, Settings } from "lucide-react";
import { useContext, useEffect, useState } from "react";

import { ThemeSelectorButton } from "./ThemeSelectorButton";
import { SortingSelectorButton } from "./SortingSelectorButton";

import settingsService, {
  type Appearence,
  type ExtensionSettings,
  defaultSettings,
} from "@/services/settingsService";
import setThemeFromSettings from "@/services/themeService";
import { toast } from "sonner";

import { CallContext } from "@/dashboard/context/CallContext";
import callService from "@/services/callService";
import { DeleteDialog } from "../DeleteDialog";
import { CompanyArraySchema, type Company } from "@/types/Company";
import { CallArraySchema } from "@/types/Call";
import { ZodError } from "zod";

export const SettingsMenu = ({
  open: controlledOpen,
  onOpenChange,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) => {
  const [internalOpen, setInternalOpen] = useState<boolean>(false);
  const openSettings = controlledOpen ?? internalOpen;
  const setOpenSettings = (val: boolean) => {
    setInternalOpen(val);
    onOpenChange?.(val);
  };

  const [dashboardTheme, setDashboardTheme] = useState<Appearence>(
    defaultSettings.appearence.dashboard
  );
  const [popupTheme, setPopupTheme] = useState<Appearence>(
    defaultSettings.appearence.popup
  );
  const [callSorting, setCallSorting] = useState<"asc" | "desc">(
    defaultSettings.callSorting
  );
  const [goal, setGoal] = useState<number | undefined>(undefined);
  const [monthlyGoal, setMonthlyGoal] = useState<number | undefined>(undefined);

  const [portalConfig, setPortalConfig] = useState<Company[]>([]);
  const [reloadRateInputs, setReloadRateInputs] = useState<boolean>(true);
  const [openDeleteDialog, setOpenDeleteDialog] = useState<boolean>(false);

  const { reloadTable } = useContext(CallContext);

  useEffect(() => {
    if (!openSettings) return;
    settingsService.loadSettings().then((settings) => {
      setDashboardTheme(settings.appearence.dashboard);
      setPopupTheme(settings.appearence.popup);
      setCallSorting(settings.callSorting);
      setGoal(settings.goal ?? undefined);
      setMonthlyGoal(settings.monthlyGoal ?? undefined);
    });

    settingsService.loadPortalsConfig().then((config) => {
      setPortalConfig(config);
    });
  }, [openSettings]);

  const handleSubmit = async () => {
    const goalValue = !goal || goal <= 0 ? undefined : goal;
    const monthlyGoalValue = !monthlyGoal || monthlyGoal <= 0 ? undefined : monthlyGoal;

    const settings: ExtensionSettings = {
      appearence: {
        dashboard: dashboardTheme,
        popup: popupTheme,
      },
      callSorting,
      goal: goalValue,
      monthlyGoal: monthlyGoalValue,
    };

    try {
      await settingsService.saveSettings(settings);
      await settingsService.savePortalsConfig(portalConfig);
      toast.success("Settings saved");
    } catch (error) {
      toast.error("Couldn't save settings");
      console.error("Error while saving settings", error);
    }

    await setThemeFromSettings("dashboard");
    window.dispatchEvent(new CustomEvent("settingsUpdated"));
    reloadTable();
  };

  const handleBackupCalls = async () => {
    try {
      const callsToBackup = await callService.exportCalls();
      const blob = new Blob([JSON.stringify(callsToBackup, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "call_backup.json";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Calls exported");
    } catch (error) {
      toast.error("Couldn't export calls");
      console.error("Error while backing up calls", error);
    }
  };

  const handleRestoreCalls = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const callsToImport = CallArraySchema.parse(
          JSON.parse(e.target?.result as string)
        );
        const { skippedCount, totalCallsToImport } =
          await callService.importCalls(callsToImport);

        if (skippedCount === totalCallsToImport) {
          toast.warning("No new calls were imported");
        } else if (skippedCount > 0) {
          toast.warning(`Imported with ${skippedCount} skipped`);
        } else {
          toast.success("Calls restored");
        }

        reloadTable();
      } catch (error) {
        if (error instanceof ZodError) {
          toast.error("Invalid backup file format");
          console.warn("Zod validation errors:", error.issues);
        } else {
          toast.error("Couldn't restore calls");
          console.warn(error);
        }
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleImportPortalConfig = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const configToImport = CompanyArraySchema.parse(
          JSON.parse(e.target?.result as string)
        );

        await settingsService.savePortalsConfig(configToImport);
        setPortalConfig(configToImport);
        toast.success("Portal config imported");

        setReloadRateInputs(false);
        setTimeout(() => setReloadRateInputs(true), 1);

        window.dispatchEvent(new CustomEvent("settingsUpdated"));
        reloadTable();
      } catch (error) {
        if (error instanceof ZodError) {
          toast.error("Invalid config file format");
          console.warn("Zod validation errors:", error.issues);
        } else {
          toast.error("Couldn't import portal config");
          console.warn(error);
        }
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteAllCalls = async () => {
    try {
      await callService.deleteAllCalls();
      toast.success("All calls deleted");
      reloadTable();
    } catch (error) {
      toast.error("Couldn't delete calls");
      console.error("Error while deleting calls", error);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenSettings(true)}
        aria-label="Open settings"
        title="Settings"
        className="inline-flex size-8 items-center justify-center rounded-lg border border-line bg-card text-ink-2 shadow-card transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <Settings className="size-4" strokeWidth={1.5} />
      </button>

      <Sheet open={openSettings} onOpenChange={setOpenSettings}>
        <SheetContent className="bg-card border-l border-line p-0 flex flex-col">
          <SheetHeader className="border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <Settings className="size-4 text-muted-ink" strokeWidth={1.6} />
              <SheetTitle className="text-[16px] font-semibold text-ink">
                Settings
              </SheetTitle>
            </div>
            <SheetDescription className="sr-only">
              Appearance, goal, portal rates, and backup options
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            <section className="space-y-3.5">
              <h3 className="text-[11.5px] font-medium uppercase tracking-wider text-muted-ink">
                Preferences
              </h3>

              <div className="flex items-center justify-between gap-4">
                <Label className="text-[13px] text-ink-2">Dashboard theme</Label>
                <ThemeSelectorButton valueState={[dashboardTheme, setDashboardTheme]} />
              </div>

              <div className="flex items-center justify-between gap-4">
                <Label className="text-[13px] text-ink-2">Popup theme</Label>
                <ThemeSelectorButton valueState={[popupTheme, setPopupTheme]} />
              </div>

              <div className="flex items-center justify-between gap-4">
                <Label className="text-[13px] text-ink-2">Call sort order</Label>
                <SortingSelectorButton valueState={[callSorting, setCallSorting]} />
              </div>

              <div className="flex items-center justify-between gap-4">
                <Label className="text-[13px] text-ink-2">Daily goal</Label>
                <div className="w-[150px]">
                  <NumberInput
                    suffix=" USD"
                    prefix="$"
                    min={0}
                    max={5000}
                    stepper={5}
                    decimalScale={0}
                    value={goal}
                    onValueChange={(e) => setGoal(e)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <Label className="text-[13px] text-ink-2">Monthly goal</Label>
                <div className="w-[150px]">
                  <NumberInput
                    suffix=" USD"
                    prefix="$"
                    min={0}
                    max={50000}
                    stepper={50}
                    decimalScale={0}
                    value={monthlyGoal}
                    onValueChange={(e) => setMonthlyGoal(e)}
                  />
                </div>
              </div>
            </section>

            <div className="h-px bg-line" />

            <section>
              <Collapsible defaultOpen>
                <CollapsibleTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between py-1 text-left"
                  >
                    <h3 className="text-[11.5px] font-medium uppercase tracking-wider text-muted-ink">
                      Portal rates
                    </h3>
                    <ChevronsUpDown className="size-3.5 text-muted-ink" />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <Label className="text-[13px] text-ink-2">Import config</Label>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportPortalConfig}
                      className="hidden"
                      id="import-portal-config-input"
                    />
                    <Label
                      htmlFor="import-portal-config-input"
                      className="cursor-pointer inline-flex h-8 items-center rounded-lg border border-line bg-card px-3 text-[12.5px] font-medium text-ink hover:bg-soft transition-colors"
                    >
                      Import JSON
                    </Label>
                  </div>

                  {reloadRateInputs &&
                    portalConfig.map((company, index) => (
                      <div
                        key={company.companyName}
                        className="flex items-center justify-between gap-4"
                      >
                        <Label className="inline-flex items-center gap-2 text-[13px] text-ink-2">
                          <span
                            aria-hidden
                            className="size-2 rounded-full"
                            style={{ backgroundColor: company.color || "var(--brand)" }}
                          />
                          {company.companyName} / min
                        </Label>
                        <div className="w-[150px]">
                          <NumberInput
                            suffix=" USD"
                            prefix="$"
                            min={0.01}
                            max={10}
                            stepper={0.01}
                            decimalScale={2}
                            defaultValue={company.payRate}
                            onValueChange={(e) => {
                              if (!e) return;
                              setPortalConfig((prev) => {
                                const next = [...prev];
                                next[index] = { ...next[index], payRate: e };
                                return next;
                              });
                            }}
                          />
                        </div>
                      </div>
                    ))}
                </CollapsibleContent>
              </Collapsible>
            </section>

            <div className="h-px bg-line" />

            <section>
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between py-1 text-left"
                  >
                    <h3 className="text-[11.5px] font-medium uppercase tracking-wider text-muted-ink">
                      Backup & data
                    </h3>
                    <ChevronsUpDown className="size-3.5 text-muted-ink" />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <Label className="text-[13px] text-ink-2">Export calls</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg border-line"
                      onClick={handleBackupCalls}
                    >
                      Export JSON
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <Label className="text-[13px] text-ink-2">Restore calls</Label>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleRestoreCalls}
                      className="hidden"
                      id="restore-calls-input"
                    />
                    <Label
                      htmlFor="restore-calls-input"
                      className="cursor-pointer inline-flex h-8 items-center rounded-lg border border-line bg-card px-3 text-[12.5px] font-medium text-ink hover:bg-soft transition-colors"
                    >
                      Import JSON
                    </Label>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-1">
                    <Label className="text-[13px] text-down">Delete all calls</Label>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-8 rounded-lg"
                      onClick={() => setOpenDeleteDialog(true)}
                    >
                      Delete all
                    </Button>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </section>
          </div>

          <SheetFooter className="border-t border-line px-5 py-3.5 flex-col gap-2">
            <p className="text-[11.5px] text-muted-ink">
              Rate changes apply to new calls after reloading the portal.
            </p>
            <div className="flex items-center gap-2 w-full">
              <SheetClose asChild>
                <Button variant="outline" className="flex-1 rounded-lg border-line">
                  Cancel
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button
                  type="submit"
                  className="flex-1 rounded-lg bg-ink text-card hover:opacity-90"
                  onClick={handleSubmit}
                >
                  Save changes
                </Button>
              </SheetClose>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <DeleteDialog
        open={openDeleteDialog}
        onOpenChange={setOpenDeleteDialog}
        title="Delete all calls"
        description="This permanently deletes every recorded call. Export a backup first if needed."
        onConfirm={handleDeleteAllCalls}
      />
    </>
  );
};
