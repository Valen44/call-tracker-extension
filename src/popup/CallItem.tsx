import { type Call } from "@/types/Call";
import { formatDuration, formatTime, formatUsd } from "@/dashboard/lib/metrics";
import { StatusBadge } from "@/dashboard/components/primitives";

type CallItemProps = {
  call: Call;
  companyColor?: string;
  showCompany?: boolean;
  isLast?: boolean;
};

export const CallItem = ({ call, companyColor, showCompany, isLast }: CallItemProps) => {
  const isOngoing = call.status === "onGoing";
  const isNotServiced = call.status === "notServiced";

  return (
    <div>
      <div
        className={`flex items-center justify-between gap-3 px-3 py-2 transition-colors hover:bg-soft/70 ${
          !isLast ? "border-b border-line" : ""
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {showCompany && (
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: companyColor || "var(--brand)" }}
              />
            )}
            <span className="tnum text-[13.5px] font-medium text-ink whitespace-nowrap">
              {formatTime(call.startTime)}
              <span className="mx-1 text-muted-ink">–</span>
              {call.endTime && !isOngoing ? formatTime(call.endTime) : "now"}
            </span>
            {(isOngoing || isNotServiced) && <StatusBadge status={call.status} compact />}
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-ink tnum">
            {showCompany && <span className="truncate">{call.company}</span>}
            {showCompany ? <span>·</span> : null}
            {!isOngoing && call.duration ? (
              <span>{formatDuration(call.duration)}</span>
            ) : isOngoing ? (
              <span>In progress</span>
            ) : (
              <span>—</span>
            )}
          </div>
        </div>

        <div className="shrink-0 text-right tnum">
          {isOngoing ? (
            <span className="text-[13px] text-muted-ink">—</span>
          ) : isNotServiced ? (
            <span className="text-[13.5px] font-medium text-muted-ink">$0.00</span>
          ) : (
            <span className="text-[14px] font-semibold text-ink">
              {formatUsd(call.earnings ?? 0)}
            </span>
          )}
        </div>
      </div>

      {call.available && call.available > 0 ? (
        <div
          className={`flex items-center justify-center gap-1.5 bg-soft/45 py-0.5 text-[10.5px] text-muted-ink tnum ${
            !isLast ? "border-b border-line" : ""
          }`}
          title="Available wait time before this call"
        >
          <span>{formatDuration(call.available)} wait</span>
        </div>
      ) : null}
    </div>
  );
};
