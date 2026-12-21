import { type ExtendedCallStats, formatDuration, formatUsd } from "@/dashboard/lib/metrics";

export const StatsCard = ({
  stats,
  todayTotalEarnings,
  companyName,
}: {
  stats: ExtendedCallStats;
  todayTotalEarnings: number;
  companyName?: string;
}) => {
  const showAllPortalsHint =
    Boolean(companyName) && Math.abs(todayTotalEarnings - stats.totalEarnings) >= 0.005;

  const secondaryStats = [
    {
      label: "Calls",
      value: stats.totalCalls > 0 ? String(stats.totalCalls) : "—",
      title: `${stats.servicedCalls} serviced · ${stats.notServicedCalls} N-S · ${stats.onGoingCalls} live`,
    },
    {
      label: "In-call",
      value: formatDuration(stats.totalTime),
      title: "Total billable/active call duration today",
    },
    {
      label: "Avg $/h",
      value: stats.avgHourlyRate > 0 ? formatUsd(stats.avgHourlyRate) : "—",
      title: "Earnings divided by in-call + available wait time",
    },
    {
      label: "Avg avail",
      value: formatDuration(stats.avgAvailableTime),
      title: "Average wait time between calls today",
    },
  ];

  return (
    <div className="rounded-2xl border border-line bg-card shadow-card overflow-hidden shrink-0">
      <div className="flex items-end justify-between gap-2 px-3.5 pt-2.5 pb-2">
        <div>
          <p className="text-[11.5px] text-muted-ink">
            {companyName ? `${companyName} today` : "Today"}
          </p>
          <p
            className="tnum text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-money mt-0.5"
            title={`Exact: ${formatUsd(stats.totalEarnings)}`}
          >
            {formatUsd(stats.totalEarnings)}
          </p>
        </div>

        {showAllPortalsHint && (
          <div className="text-right pb-0.5">
            <p className="text-[11px] text-muted-ink">All portals</p>
            <p className="tnum text-[12.5px] font-medium text-ink-2">
              {formatUsd(todayTotalEarnings)}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 border-t border-line">
        {secondaryStats.map((item, idx) => (
          <div
            key={item.label}
            title={item.title}
            className={`px-1.5 py-2 text-center ${idx > 0 ? "border-l border-line" : ""}`}
          >
            <p className="tnum text-[12.5px] font-medium text-ink leading-tight truncate">
              {item.value}
            </p>
            <p className="text-[10.5px] text-muted-ink mt-0.5 truncate">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
