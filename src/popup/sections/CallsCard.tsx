import { PhoneOff } from "lucide-react";
import { type Call } from "@/types/Call";
import { CallItem } from "../CallItem";

export const CallsCard = ({
  calls,
  companyName,
  colorMap,
}: {
  calls: Call[];
  companyName?: string;
  colorMap: Record<string, string>;
}) => {
  return (
    <div className="rounded-2xl border border-line bg-card shadow-card overflow-hidden shrink-0">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="text-[12px] font-medium text-ink">Today&apos;s calls</span>
        <span className="tnum text-[11.5px] text-muted-ink">{calls.length}</span>
      </div>

      {calls.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-6 text-center">
          <div className="grid size-8 place-items-center rounded-lg bg-soft text-muted-ink">
            <PhoneOff className="size-4" strokeWidth={1.5} />
          </div>
          <p className="text-[13px] font-medium text-ink-2">No calls today</p>
          <p className="text-[11.5px] text-muted-ink">
            {companyName
              ? `Calls on ${companyName} appear here automatically.`
              : "Calls appear here when logged on a portal."}
          </p>
        </div>
      ) : (
        <div className="max-h-[172px] overflow-y-auto">
          {calls.map((call, index) => (
            <CallItem
              key={call.id}
              call={call}
              companyColor={colorMap[call.company]}
              showCompany={!companyName}
              isLast={index === calls.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};
