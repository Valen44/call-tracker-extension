import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CallContext } from "./context/CallContext";
import { type filterCallsProps } from "@/services/callService";
import callService from "@/services/callService";
import settingsService from "@/services/settingsService";
import setThemeFromSettings from "@/services/themeService";
import { type Call } from "@/types/Call";
import {
  buildChartSeries,
  calculateDailyGoalEta,
  calculateMonthlyProjection,
  calculateStats,
  type ChartMetric,
  filterCallsInMemory,
  filterCallsInRange,
  getCompanyBreakdown,
  getDateWindow,
  getDaySummaryMap,
  getPeriodLabel,
} from "./lib/metrics";
import { HeaderSection } from "./sections/HeaderSection";
import { KpiStrip } from "./sections/KpiStrip";
import { MainChart } from "./sections/MainChart";
import { GoalOverviewCard } from "./sections/GoalOverviewCard";
import { CompanyBreakdownCard } from "./sections/CompanyBreakdownCard";
import { CallsSection, type StatusFilter } from "./sections/CallsSection";
import { CalendarSection } from "./sections/CalendarSection";
import { SettingsMenu } from "./components/settings-menu/SettingsMenu";
import { TooltipProvider } from "@/components/ui/tooltip";

export const Dashboard: React.FC = () => {
  const [allCalls, setAllCalls] = useState<Call[]>([]);
  const [colorMap, setColorMap] = useState<Record<string, string>>({});
  const [rateMap, setRateMap] = useState<Record<string, number>>({});
  const [companyNames, setCompanyNames] = useState<string[]>([]);
  const [goal, setGoal] = useState<number | null>(null);
  const [monthlyGoal, setMonthlyGoal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [filter, setFilter] = useState<filterCallsProps>({
    period: "today",
    startDateStr: undefined,
    endDateStr: undefined,
    companyName: undefined,
  });
  const [chartMetric, setChartMetric] = useState<ChartMetric>("earnings");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const tableSectionRef = useRef<HTMLElement | null>(null);
  const seqRef = useRef(0);

  const loadAll = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const [calls, portals, settings] = await Promise.all([
        callService.getAllCalls(),
        settingsService.loadPortalsConfig(),
        settingsService.loadSettings(),
      ]);

      if (seq !== seqRef.current) return;

      const colors: Record<string, string> = {};
      const rates: Record<string, number> = {};
      const names: string[] = [];
      for (const p of portals) {
        colors[p.companyName] = p.color;
        rates[p.companyName] = p.payRate;
        names.push(p.companyName);
      }

      setAllCalls(calls);
      setColorMap(colors);
      setRateMap(rates);
      setCompanyNames(names);
      setGoal(settings?.goal ?? null);
      setMonthlyGoal(settings?.monthlyGoal ?? null);
      setError(null);
    } catch (err) {
      if (seq !== seqRef.current) return;
      console.error("Error loading call data:", err);
      setError("Couldn't refresh calls. Showing the last loaded numbers.");
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setThemeFromSettings("dashboard");
    loadAll();

    const handleSettingsUpdated = () => {
      loadAll();
    };
    window.addEventListener("settingsUpdated", handleSettingsUpdated);
    return () => window.removeEventListener("settingsUpdated", handleSettingsUpdated);
  }, [loadAll]);

  const filterCalls = useCallback((nextFilter: filterCallsProps) => {
    setFilter(nextFilter);
  }, []);

  const now = useMemo(() => new Date(), [allCalls.length, filter.period, filter.startDateStr, filter.endDateStr]);

  const filteredCalls = useMemo(
    () => filterCallsInMemory(allCalls, filter, now),
    [allCalls, filter, now]
  );

  // Previous equal-length elapsed window for honest delta comparison
  const activeWindow = useMemo(
    () => getDateWindow(filter.period, filter.startDateStr, filter.endDateStr, now),
    [filter.period, filter.startDateStr, filter.endDateStr, now]
  );

  const prevCalls = useMemo(() => {
    if (!activeWindow) return [];
    return filterCallsInRange(allCalls, activeWindow.prevStart, activeWindow.prevEnd, filter.companyName);
  }, [allCalls, activeWindow, filter.companyName]);

  const stats = useMemo(() => calculateStats(filteredCalls), [filteredCalls]);
  const prevStats = useMemo(() => calculateStats(prevCalls), [prevCalls]);

  // All-portals overview figures for Goal / Month / Year
  const todayAllCalls = useMemo(
    () => filterCallsInMemory(allCalls, { period: "today" }, now),
    [allCalls, now]
  );
  const todayStats = useMemo(() => calculateStats(todayAllCalls), [todayAllCalls]);
  const dailyEta = useMemo(
    () => calculateDailyGoalEta(todayStats.totalEarnings, goal, allCalls, rateMap, todayAllCalls),
    [todayStats.totalEarnings, goal, allCalls, rateMap, todayAllCalls]
  );
  const monthWindow = useMemo(() => getDateWindow("month", undefined, undefined, now)!, [now]);
  const yearWindow = useMemo(() => getDateWindow("year", undefined, undefined, now)!, [now]);

  const monthEarnings = useMemo(
    () => calculateStats(filterCallsInRange(allCalls, monthWindow.start, monthWindow.end)).totalEarnings,
    [allCalls, monthWindow]
  );
  const prevMonthEarnings = useMemo(
    () => calculateStats(filterCallsInRange(allCalls, monthWindow.prevStart, monthWindow.prevEnd)).totalEarnings,
    [allCalls, monthWindow]
  );
  const yearEarnings = useMemo(
    () => calculateStats(filterCallsInRange(allCalls, yearWindow.start, yearWindow.end)).totalEarnings,
    [allCalls, yearWindow]
  );
  const prevYearEarnings = useMemo(
    () => calculateStats(filterCallsInRange(allCalls, yearWindow.prevStart, yearWindow.prevEnd)).totalEarnings,
    [allCalls, yearWindow]
  );

  const monthlyProjection = useMemo(
    () => calculateMonthlyProjection(allCalls, now),
    [allCalls, now]
  );

  // Chart series
  const { points: chartPoints, granularity } = useMemo(
    () => buildChartSeries(filteredCalls, filter, now),
    [filteredCalls, filter, now]
  );

  const chartTotal = useMemo(() => {
    if (chartMetric === "earnings") return stats.totalEarnings;
    if (chartMetric === "calls") return stats.totalCalls;
    if (chartMetric === "duration") return stats.totalTime;
    return stats.avgHourlyRate;
  }, [chartMetric, stats]);

  // Company breakdown uses active date range WITHOUT company filter so user can toggle freely
  const rangeCallsAllPortals = useMemo(
    () => filterCallsInMemory(allCalls, { ...filter, companyName: undefined }, now),
    [allCalls, filter, now]
  );

  const breakdownRows = useMemo(
    () => getCompanyBreakdown(rangeCallsAllPortals, colorMap, companyNames),
    [rangeCallsAllPortals, colorMap, companyNames]
  );

  // Calendar heatmap uses all calls filtered by selected company
  const calendarDayMap = useMemo(() => {
    const scoped = filter.companyName
      ? allCalls.filter((c) => c.company === filter.companyName)
      : allCalls;
    return getDaySummaryMap(scoped);
  }, [allCalls, filter.companyName]);

  const ongoingCount = useMemo(
    () => allCalls.filter((c) => c.status === "onGoing").length,
    [allCalls]
  );

  const selectedDateKey =
    filter.period === "custom" &&
    filter.startDateStr &&
    filter.endDateStr &&
    filter.startDateStr === filter.endDateStr
      ? filter.startDateStr
      : undefined;

  const handleDrillDate = (dateKey: string) => {
    setFilter((prev) => ({
      ...prev,
      period: "custom",
      startDateStr: dateKey,
      endDateStr: dateKey,
    }));
  };

  const handleClickOngoing = () => {
    setFilter((prev) => ({
      ...prev,
      period: "allTime",
      startDateStr: undefined,
      endDateStr: undefined,
      companyName: undefined,
    }));
    setStatusFilter("onGoing");
    tableSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <TooltipProvider delayDuration={200}>
      <CallContext.Provider
        value={{
          reloadTable: loadAll,
          filterCalls,
          filter,
          setFilter,
          colorMap,
          companyNames,
          goal,
          monthlyGoal,
          openSettings: () => setSettingsOpen(true),
        }}
      >
        <div className="min-h-screen bg-page text-ink">
          <main className="mx-auto w-full max-w-[1440px] min-[112.5rem]:max-w-[1640px] px-4 py-5 sm:px-6 lg:px-8">
            <HeaderSection
              ongoingCount={ongoingCount}
              onClickOngoing={handleClickOngoing}
              settingsSlot={
                <SettingsMenu open={settingsOpen} onOpenChange={setSettingsOpen} />
              }
            />

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-down/25 bg-down/10 px-3.5 py-2 text-[13px] text-ink"
              >
                {error}
              </div>
            )}

            {loading ? (
              <div className="space-y-4">
                <div className="h-[104px] rounded-2xl border border-line bg-card" />
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-8 h-[330px] rounded-2xl border border-line bg-card" />
                  <div className="lg:col-span-4 flex flex-col gap-4">
                    <div className="h-[188px] rounded-2xl border border-line bg-soft" />
                    <div className="h-[126px] rounded-2xl border border-line bg-card" />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <KpiStrip
                  stats={stats}
                  prevStats={prevStats}
                  comparisonLabel={activeWindow?.comparisonLabel}
                  selectedMetric={chartMetric}
                  onSelectMetric={setChartMetric}
                  hasComparison={Boolean(activeWindow)}
                />

                {/* Main view: interactive chart + goal & portals breakdown */}
                <section className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
                  <div className="lg:col-span-8 min-w-0">
                    <MainChart
                      points={chartPoints}
                      granularity={granularity}
                      metric={chartMetric}
                      onMetricChange={setChartMetric}
                      totalValue={chartTotal}
                      periodLabel={getPeriodLabel(filter)}
                      colorMap={colorMap}
                      onDrillDate={handleDrillDate}
                    />
                  </div>

                  <div className="lg:col-span-4 flex flex-col gap-4 min-w-0">
                    <GoalOverviewCard
                      todayEarnings={todayStats.totalEarnings}
                      monthEarnings={monthEarnings}
                      prevMonthEarnings={prevMonthEarnings}
                      monthComparisonLabel={monthWindow.comparisonLabel}
                      yearEarnings={yearEarnings}
                      prevYearEarnings={prevYearEarnings}
                      yearComparisonLabel={yearWindow.comparisonLabel}
                      goal={goal}
                      monthlyGoal={monthlyGoal}
                      dailyEta={dailyEta}
                      projection={monthlyProjection}
                      onEditGoals={() => setSettingsOpen(true)}
                    />
                    <CompanyBreakdownCard
                      rows={breakdownRows}
                      selectedCompany={filter.companyName}
                      onSelectCompany={(companyName) =>
                        setFilter((prev) => ({ ...prev, companyName }))
                      }
                    />
                  </div>
                </section>

                {/* Detail row: call log table + monthly heatmap calendar */}
                <section
                  ref={tableSectionRef}
                  className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch"
                >
                  <div className="lg:col-span-8 min-w-0">
                    <CallsSection
                      calls={filteredCalls}
                      statusFilter={statusFilter}
                      onStatusFilterChange={setStatusFilter}
                    />
                  </div>
                  <div className="lg:col-span-4 min-w-0">
                    <CalendarSection
                      dayMap={calendarDayMap}
                      selectedDateKey={selectedDateKey}
                      onSelectDate={handleDrillDate}
                      goal={goal}
                    />
                  </div>
                </section>
              </>
            )}
          </main>
        </div>
      </CallContext.Provider>
    </TooltipProvider>
  );
};
