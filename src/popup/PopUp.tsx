import { useEffect, useState } from "react";
import { Coffee, ExternalLink, Phone } from "lucide-react";

import callService from "@/services/callService";
import settingsService from "@/services/settingsService";
import setThemeFromSettings from "@/services/themeService";
import { type Call } from "@/types/Call";
import {
  calculateDailyGoalEta,
  calculateStats,
  type DailyGoalEta,
  type ExtendedCallStats,
  filterCallsInMemory,
} from "@/dashboard/lib/metrics";

import { StatsCard } from "./sections/StatsCard";
import { ProgressCard } from "./sections/ProgressCard";
import { CallsCard } from "./sections/CallsCard";

const emptyStats = calculateStats([]);

export const PopUp = () => {
  const [loading, setLoading] = useState(true);
  const [portalStats, setPortalStats] = useState<ExtendedCallStats>(emptyStats);
  const [companyName, setCompanyName] = useState<string | undefined>(undefined);
  const [todayTotalEarnings, setTodayTotalEarnings] = useState<number>(0);
  const [calls, setCalls] = useState<Call[]>([]);
  const [colorMap, setColorMap] = useState<Record<string, string>>({});
  const [goal, setGoal] = useState<number | null>(null);
  const [dailyEta, setDailyEta] = useState<DailyGoalEta | null>(null);

  useEffect(() => {
    function getActiveTabUrl(): Promise<string | undefined> {
      return new Promise((resolve) => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          resolve(tabs[0]?.url);
        });
      });
    }

    async function loadData() {
      try {
        await setThemeFromSettings("popup");

        const [link, portals, settings, allCalls] = await Promise.all([
          getActiveTabUrl(),
          settingsService.loadPortalsConfig(),
          settingsService.loadSettings(),
          callService.getAllCalls(),
        ]);

        const colors: Record<string, string> = {};
        const rates: Record<string, number> = {};
        for (const p of portals) {
          colors[p.companyName] = p.color;
          rates[p.companyName] = p.payRate;
        }

        const config = portals.find((p) => (link || "").startsWith(p.portalConfig.portalLink));
        const activeCompany = config?.companyName;
        const todayAllCalls = filterCallsInMemory(allCalls, { period: "today" });
        const todayEarningsAll = calculateStats(todayAllCalls).totalEarnings;
        const dailyGoal = settings?.goal ?? null;

        setCompanyName(activeCompany);
        setColorMap(colors);
        setGoal(dailyGoal);
        setDailyEta(
          calculateDailyGoalEta(todayEarningsAll, dailyGoal, allCalls, rates, todayAllCalls)
        );

        const scopedCalls = activeCompany
          ? todayAllCalls.filter((c) => c.company === activeCompany)
          : todayAllCalls;

        const sorted = [...scopedCalls].sort(
          (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
        );

        setCalls(sorted);
        setPortalStats(calculateStats(sorted));
        setTodayTotalEarnings(todayEarningsAll);
      } catch (err) {
        console.error("Failed to load popup data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const openDashboard = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html") });
  };

  const hasOngoing = calls.some((c) => c.status === "onGoing");

  return (
    <div className="w-[360px] max-w-full bg-page p-2.5 text-ink flex flex-col gap-2">
      <header className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="grid size-7 shrink-0 place-items-center rounded-lg bg-soft border border-line text-ink">
            <Phone className="size-3.5" strokeWidth={1.6} />
          </div>
          <span className="text-[14px] font-semibold tracking-[-0.01em] truncate">
            Call Tracker
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasOngoing && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warn/15 px-2 py-0.5 text-[11px] font-medium text-ink ring-1 ring-inset ring-warn/35">
              <span className="size-1.5 rounded-full bg-warn live-dot" />
              Live
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card border border-line px-2 py-0.5 text-[11.5px] font-medium text-ink-2">
            {companyName && (
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ backgroundColor: colorMap[companyName] || "var(--brand)" }}
              />
            )}
            <span className="truncate max-w-[110px]">{companyName ?? "All portals"}</span>
          </span>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-col gap-2.5">
          <div className="h-[118px] rounded-2xl border border-line bg-card" />
          <div className="h-[74px] rounded-2xl border border-line bg-soft" />
          <div className="h-[160px] rounded-2xl border border-line bg-card" />
        </div>
      ) : (
        <>
          <StatsCard
            stats={portalStats}
            todayTotalEarnings={todayTotalEarnings}
            companyName={companyName}
          />

          <ProgressCard
            todayTotalEarnings={todayTotalEarnings}
            goal={goal}
            dailyEta={dailyEta}
            onOpenDashboard={openDashboard}
          />

          <CallsCard calls={calls} companyName={companyName} colorMap={colorMap} />
        </>
      )}

      <footer className="flex items-center gap-2 pt-0.5 shrink-0">
        <button
          type="button"
          onClick={openDashboard}
          className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-ink text-card text-[13px] font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <ExternalLink className="size-3.5" strokeWidth={1.6} />
          Open Dashboard
        </button>
        <a
          href="https://ko-fi.com/S6S31J8RFT"
          target="_blank"
          rel="noreferrer"
          title="Support on Ko-fi"
          aria-label="Support on Ko-fi"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-card text-ink-2 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Coffee className="size-4" strokeWidth={1.5} />
        </a>
      </footer>
    </div>
  );
};
