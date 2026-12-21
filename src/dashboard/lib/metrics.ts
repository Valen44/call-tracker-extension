import { type Call, type CallStats } from "@/types/Call";
import type { filterCallsProps, Period } from "@/services/callService";

const compactFmt = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
  roundingMode: "trunc",
});

const compactUsdFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
  roundingMode: "trunc",
});

const usdFmt2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usdFmt0 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatInt = (n: number): string =>
  Math.round(n).toLocaleString("en-US");

export const formatCompact = (n: number): string => compactFmt.format(n);

export const formatUsd = (n: number, digits: 0 | 2 = 2): string => {
  const clean = Math.abs(n) < 0.005 ? 0 : n;
  return digits === 0 ? usdFmt0.format(clean) : usdFmt2.format(clean);
};

export const formatCompactUsd = (n: number): string => {
  const clean = Math.abs(n) < 0.005 ? 0 : n;
  if (Math.abs(clean) < 1000) return formatUsd(clean, clean % 1 === 0 ? 0 : 2);
  return compactUsdFmt.format(clean);
};

/** Share of a total: never "0.0%" for a real tiny share, never "1.0%". */
export const formatShare = (pct: number): string => {
  if (!Number.isFinite(pct) || pct <= 0) return "0%";
  if (pct < 0.1) return "<0.1%";
  if (pct < 0.95) return `${pct.toFixed(1)}%`;
  return `${Math.round(pct)}%`;
};

/** Seconds as a duration; rounds first so 119.6 is "2m", never "1m 60s". */
export const formatDuration = (seconds: number | undefined | null, showDash = true): string => {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds)) {
    return showDash ? "—" : "";
  }
  const total = Math.round(seconds);
  if (total <= 0) return showDash ? "—" : "0s";
  if (total < 60) return `${total}s`;
  if (total < 3600) {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return s > 0 ? `${m}m ${s}s` : `${m}m`;
  }
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

/** Local YYYY-MM-DD key (avoids UTC shift from toISOString()). */
export const toLocalDateKey = (date: Date | string): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const parseLocalDateKey = (key: string): Date => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};

export const formatShortDate = (dateOrKey: Date | string): string => {
  const d =
    typeof dateOrKey === "string"
      ? /^\d{4}-\d{2}-\d{2}$/.test(dateOrKey)
        ? parseLocalDateKey(dateOrKey)
        : new Date(dateOrKey)
      : dateOrKey;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export const formatTime = (iso: string): string => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const niceTicks = (max: number, count = 4): number[] => {
  if (!(max > 0)) return [0];
  const raw = max / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? pow * 10;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => +(i * step).toFixed(10));
};

export const calculateStats = (calls: Call[]): CallStats & {
  totalAvailable: number;
  servicedCalls: number;
  notServicedCalls: number;
  onGoingCalls: number;
  callsWithAvailable: number;
} => {
  const totalCalls = calls.length;
  let totalEarnings = 0;
  let totalDuration = 0;
  let totalAvailable = 0;
  let callsWithAvailable = 0;
  let servicedCalls = 0;
  let notServicedCalls = 0;
  let onGoingCalls = 0;

  for (const call of calls) {
    totalEarnings += call.earnings || 0;
    totalDuration += call.duration || 0;
    if (call.available && call.available > 0) {
      totalAvailable += call.available;
      callsWithAvailable += 1;
    }
    if (call.status === "serviced") servicedCalls += 1;
    else if (call.status === "notServiced") notServicedCalls += 1;
    else if (call.status === "onGoing") onGoingCalls += 1;
  }

  const totalHours = (totalDuration + totalAvailable) / 3600;
  const avgHourlyRate = totalHours > 0 ? totalEarnings / totalHours : 0;
  const avgCallTime = totalCalls > 0 ? Math.round(totalDuration / totalCalls) : 0;
  const avgAvailableTime = callsWithAvailable > 0 ? Math.round(totalAvailable / callsWithAvailable) : 0;

  return {
    totalCalls,
    totalEarnings,
    totalTime: totalDuration,
    avgHourlyRate,
    avgCallTime,
    avgAvailableTime,
    totalAvailable,
    servicedCalls,
    notServicedCalls,
    onGoingCalls,
    callsWithAvailable,
  };
};

export type ExtendedCallStats = ReturnType<typeof calculateStats>;

export const getDateWindow = (
  period: Period,
  startDateStr?: string,
  endDateStr?: string,
  now: Date = new Date()
): { start: Date; end: Date; prevStart: Date; prevEnd: Date; comparisonLabel: string } | null => {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  if (period === "allTime") return null;

  if (period === "today") {
    const start = new Date(y, m, d, 0, 0, 0, 0);
    const end = new Date(y, m, d, 23, 59, 59, 999);
    const elapsedMs = now.getTime() - start.getTime();
    const prevStart = new Date(y, m, d - 1, 0, 0, 0, 0);
    const prevEnd = new Date(prevStart.getTime() + elapsedMs);
    return { start, end, prevStart, prevEnd, comparisonLabel: "yesterday" };
  }

  if (period === "week") {
    const dow = now.getDay(); // 0 = Sun
    const start = new Date(y, m, d - dow, 0, 0, 0, 0);
    const end = new Date(y, m, d + (6 - dow), 23, 59, 59, 999);
    const elapsedMs = Math.min(now.getTime() - start.getTime(), end.getTime() - start.getTime());
    const prevStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7, 0, 0, 0, 0);
    const prevEnd = new Date(prevStart.getTime() + elapsedMs);
    return { start, end, prevStart, prevEnd, comparisonLabel: "vs last wk" };
  }

  if (period === "month") {
    const start = new Date(y, m, 1, 0, 0, 0, 0);
    const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
    const prevStart = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const prevMonthEnd = new Date(y, m, 0, 23, 59, 59, 999);
    const elapsedMs = Math.min(now.getTime() - start.getTime(), prevMonthEnd.getTime() - prevStart.getTime());
    const prevEnd = new Date(prevStart.getTime() + elapsedMs);
    const prevLabel = prevStart.toLocaleDateString("en-US", { month: "short" });
    return { start, end, prevStart, prevEnd, comparisonLabel: `vs ${prevLabel}` };
  }

  if (period === "year") {
    const start = new Date(y, 0, 1, 0, 0, 0, 0);
    const end = new Date(y, 11, 31, 23, 59, 59, 999);
    const prevStart = new Date(y - 1, 0, 1, 0, 0, 0, 0);
    const prevYearEnd = new Date(y - 1, 11, 31, 23, 59, 59, 999);
    const elapsedMs = Math.min(now.getTime() - start.getTime(), prevYearEnd.getTime() - prevStart.getTime());
    const prevEnd = new Date(prevStart.getTime() + elapsedMs);
    return { start, end, prevStart, prevEnd, comparisonLabel: `vs ${y - 1}` };
  }

  if (period === "custom" && startDateStr && endDateStr) {
    const start = parseLocalDateKey(startDateStr);
    const endRaw = parseLocalDateKey(endDateStr);
    const end = new Date(endRaw.getFullYear(), endRaw.getMonth(), endRaw.getDate(), 23, 59, 59, 999);
    const days = Math.max(1, Math.round((endRaw.getTime() - start.getTime()) / 86400000) + 1);
    const prevEndRaw = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1, 23, 59, 59, 999);
    const prevStart = new Date(prevEndRaw.getFullYear(), prevEndRaw.getMonth(), prevEndRaw.getDate() - (days - 1), 0, 0, 0, 0);
    return {
      start,
      end,
      prevStart,
      prevEnd: prevEndRaw,
      comparisonLabel: days === 1 ? "vs prev day" : `vs prev ${days}d`,
    };
  }

  return null;
};

export const filterCallsInMemory = (
  allCalls: Call[],
  filter: filterCallsProps,
  now: Date = new Date()
): Call[] => {
  const window = getDateWindow(filter.period, filter.startDateStr, filter.endDateStr, now);
  return allCalls.filter((call) => {
    if (filter.companyName && call.company !== filter.companyName) return false;
    if (!window) return true;
    const t = new Date(call.startTime).getTime();
    return t >= window.start.getTime() && t <= window.end.getTime();
  });
};

export const filterCallsInRange = (
  allCalls: Call[],
  start: Date,
  end: Date,
  companyName?: string
): Call[] => {
  const s = start.getTime();
  const e = end.getTime();
  return allCalls.filter((call) => {
    if (companyName && call.company !== companyName) return false;
    const t = new Date(call.startTime).getTime();
    return t >= s && t <= e;
  });
};

export type ChartMetric = "earnings" | "calls" | "duration" | "hourly";

export type ChartPoint = {
  key: string;
  label: string;
  fullLabel: string;
  earnings: number;
  calls: number;
  duration: number;
  available: number;
  hourly: number;
  notServiced: number;
  onGoing: number;
  isPartial: boolean;
  isToday?: boolean;
  byCompany: Record<string, { earnings: number; calls: number; duration: number }>;
  dateKey?: string; // Set when bucket represents a single calendar day (drill-through!)
};

const addPointCall = (pt: ChartPoint, call: Call) => {
  const e = call.earnings || 0;
  const dur = call.duration || 0;
  const av = call.available || 0;
  pt.earnings += e;
  pt.calls += 1;
  pt.duration += dur;
  pt.available += av;
  if (call.status === "notServiced") pt.notServiced += 1;
  if (call.status === "onGoing") pt.onGoing += 1;

  if (!pt.byCompany[call.company]) {
    pt.byCompany[call.company] = { earnings: 0, calls: 0, duration: 0 };
  }
  pt.byCompany[call.company].earnings += e;
  pt.byCompany[call.company].calls += 1;
  pt.byCompany[call.company].duration += dur;
};

const finalizeHourly = (pt: ChartPoint) => {
  const hrs = (pt.duration + pt.available) / 3600;
  pt.hourly = hrs > 0 ? pt.earnings / hrs : 0;
};

export const buildChartSeries = (
  calls: Call[],
  filter: filterCallsProps,
  now: Date = new Date()
): { points: ChartPoint[]; granularity: "hour" | "day" | "month" } => {
  const todayKey = toLocalDateKey(now);
  const currentHour = now.getHours();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const window = getDateWindow(filter.period, filter.startDateStr, filter.endDateStr, now);

  const isSingleDay =
    filter.period === "today" ||
    (filter.period === "custom" &&
      filter.startDateStr &&
      filter.endDateStr &&
      filter.startDateStr === filter.endDateStr);

  if (isSingleDay) {
    const dayKey = filter.period === "today" ? todayKey : filter.startDateStr!;
    const isViewingToday = dayKey === todayKey;
    const hours = new Map<number, ChartPoint>();
    for (let h = 0; h < 24; h++) {
      hours.set(h, {
        key: `${dayKey}-${String(h).padStart(2, "0")}`,
        label: `${String(h).padStart(2, "0")}`,
        fullLabel: `${formatShortDate(dayKey)} · ${String(h).padStart(2, "0")}:00–${String(h).padStart(2, "0")}:59`,
        earnings: 0,
        calls: 0,
        duration: 0,
        available: 0,
        hourly: 0,
        notServiced: 0,
        onGoing: 0,
        isPartial: isViewingToday && h === currentHour,
        byCompany: {},
      });
    }
    for (const c of calls) {
      const h = new Date(c.startTime).getHours();
      addPointCall(hours.get(h)!, c);
    }
    let minH = 8;
    let maxH = 18;
    const activeHours = [...hours.entries()].filter(([, pt]) => pt.calls > 0).map(([h]) => h);
    if (activeHours.length > 0) {
      minH = Math.max(0, Math.min(...activeHours) - 1);
      maxH = Math.min(23, Math.max(...activeHours, isViewingToday ? currentHour : 0) + 1);
      if (maxH - minH < 6) {
        minH = Math.max(0, maxH - 6);
      }
    } else if (isViewingToday) {
      minH = Math.max(0, currentHour - 6);
      maxH = Math.min(23, Math.max(minH + 6, currentHour));
    }

    const points: ChartPoint[] = [];
    for (let h = minH; h <= maxH; h++) {
      const pt = hours.get(h)!;
      finalizeHourly(pt);
      points.push(pt);
    }
    return { points, granularity: "hour" };
  }

  // Determine span for day vs month
  const isMonthGranularity =
    filter.period === "year" ||
    filter.period === "allTime" ||
    (window !== null &&
      Math.round((window.end.getTime() - window.start.getTime()) / 86400000) > 65);

  if (isMonthGranularity) {
    const months = new Map<string, ChartPoint>();

    if (filter.period === "year") {
      const y = now.getFullYear();
      for (let m = 0; m < 12; m++) {
        const key = `${y}-${String(m + 1).padStart(2, "0")}`;
        const d = new Date(y, m, 1);
        months.set(key, {
          key,
          label: d.toLocaleDateString("en-US", { month: "short" }),
          fullLabel: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
          earnings: 0,
          calls: 0,
          duration: 0,
          available: 0,
          hourly: 0,
          notServiced: 0,
          onGoing: 0,
          isPartial: key === currentMonthKey,
          byCompany: {},
        });
      }
    } else {
      // Build continuous month range from earliest call to latest call (or current month)
      let startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      let endDate = new Date(now.getFullYear(), now.getMonth(), 1);
      if (window) {
        startDate = new Date(window.start.getFullYear(), window.start.getMonth(), 1);
        endDate = new Date(window.end.getFullYear(), window.end.getMonth(), 1);
      } else if (calls.length > 0) {
        const times = calls.map((c) => new Date(c.startTime).getTime());
        const minD = new Date(Math.min(...times));
        const maxD = new Date(Math.max(...times));
        startDate = new Date(minD.getFullYear(), minD.getMonth(), 1);
        endDate = new Date(maxD.getFullYear(), maxD.getMonth(), 1);
      }
      const cursor = new Date(startDate);
      while (cursor <= endDate) {
        const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
        months.set(key, {
          key,
          label: cursor.toLocaleDateString("en-US", { month: "short" }),
          fullLabel: cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
          earnings: 0,
          calls: 0,
          duration: 0,
          available: 0,
          hourly: 0,
          notServiced: 0,
          onGoing: 0,
          isPartial: key === currentMonthKey,
          byCompany: {},
        });
        cursor.setMonth(cursor.getMonth() + 1);
      }
    }

    for (const c of calls) {
      const d = new Date(c.startTime);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (months.has(key)) addPointCall(months.get(key)!, c);
    }
    const points = [...months.values()].map((pt) => {
      finalizeHourly(pt);
      return pt;
    });
    return { points, granularity: "month" };
  }

  // Daily granularity (week, month, custom <= 65 days)
  const startDay = window ? new Date(window.start.getFullYear(), window.start.getMonth(), window.start.getDate()) : now;
  const endDay = window ? new Date(window.end.getFullYear(), window.end.getMonth(), window.end.getDate()) : now;
  const days = new Map<string, ChartPoint>();
  const cursor = new Date(startDay);
  while (cursor <= endDay) {
    const key = toLocalDateKey(cursor);
    const label =
      filter.period === "week"
        ? cursor.toLocaleDateString("en-US", { weekday: "short" })
        : String(cursor.getDate());
    days.set(key, {
      key,
      dateKey: key,
      label,
      fullLabel: cursor.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
      earnings: 0,
      calls: 0,
      duration: 0,
      available: 0,
      hourly: 0,
      notServiced: 0,
      onGoing: 0,
      isPartial: key === todayKey,
      isToday: key === todayKey,
      byCompany: {},
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  for (const c of calls) {
    const key = toLocalDateKey(c.startTime);
    if (days.has(key)) addPointCall(days.get(key)!, c);
  }
  const points = [...days.values()].map((pt) => {
    finalizeHourly(pt);
    return pt;
  });
  return { points, granularity: "day" };
};

export const getMetricValue = (pt: ChartPoint, metric: ChartMetric): number => {
  if (metric === "earnings") return pt.earnings;
  if (metric === "calls") return pt.calls;
  if (metric === "duration") return pt.duration;
  return pt.hourly;
};

export const formatMetricValue = (value: number, metric: ChartMetric): string => {
  if (metric === "earnings") return formatUsd(value);
  if (metric === "hourly") return value > 0 ? `${formatUsd(value)}/h` : "—";
  if (metric === "calls") return formatInt(value);
  return formatDuration(value);
};

export type CompanyBreakdownRow = {
  name: string;
  color: string;
  earnings: number;
  calls: number;
  duration: number;
  hourly: number;
  shareEarnings: number;
  shareCalls: number;
};

export const getCompanyBreakdown = (
  calls: Call[],
  colorMap: Record<string, string>,
  knownCompanies: string[]
): CompanyBreakdownRow[] => {
  const map = new Map<string, { earnings: number; calls: number; duration: number; available: number }>();
  for (const name of knownCompanies) {
    map.set(name, { earnings: 0, calls: 0, duration: 0, available: 0 });
  }
  for (const call of calls) {
    const cur = map.get(call.company) ?? { earnings: 0, calls: 0, duration: 0, available: 0 };
    cur.earnings += call.earnings || 0;
    cur.calls += 1;
    cur.duration += call.duration || 0;
    cur.available += call.available || 0;
    map.set(call.company, cur);
  }
  const totalEarnings = [...map.values()].reduce((s, v) => s + v.earnings, 0);
  const totalCalls = [...map.values()].reduce((s, v) => s + v.calls, 0);

  return [...map.entries()]
    .map(([name, v]) => {
      const hrs = (v.duration + v.available) / 3600;
      return {
        name,
        color: colorMap[name] || "var(--brand)",
        earnings: v.earnings,
        calls: v.calls,
        duration: v.duration,
        hourly: hrs > 0 ? v.earnings / hrs : 0,
        shareEarnings: totalEarnings > 0 ? (v.earnings / totalEarnings) * 100 : 0,
        shareCalls: totalCalls > 0 ? (v.calls / totalCalls) * 100 : 0,
      };
    })
    .sort((a, b) => b.earnings - a.earnings || b.calls - a.calls || a.name.localeCompare(b.name));
};

export type DaySummary = {
  earnings: number;
  calls: number;
  duration: number;
  notServiced: number;
  onGoing: number;
};

export const getDaySummaryMap = (calls: Call[]): Record<string, DaySummary> => {
  const map: Record<string, DaySummary> = {};
  for (const call of calls) {
    const key = toLocalDateKey(call.startTime);
    if (!map[key]) {
      map[key] = { earnings: 0, calls: 0, duration: 0, notServiced: 0, onGoing: 0 };
    }
    map[key].earnings += call.earnings || 0;
    map[key].calls += 1;
    map[key].duration += call.duration || 0;
    if (call.status === "notServiced") map[key].notServiced += 1;
    if (call.status === "onGoing") map[key].onGoing += 1;
  }
  return map;
};

export const getPeriodLabel = (filter: filterCallsProps): string => {
  if (filter.period === "today") return "Today";
  if (filter.period === "week") return "This week";
  if (filter.period === "month") return "This month";
  if (filter.period === "year") return "This year";
  if (filter.period === "allTime") return "All time";
  if (filter.period === "custom" && filter.startDateStr && filter.endDateStr) {
    if (filter.startDateStr === filter.endDateStr) {
      return formatShortDate(filter.startDateStr);
    }
    const start = parseLocalDateKey(filter.startDateStr);
    const end = parseLocalDateKey(filter.endDateStr);
    const sameYear = start.getFullYear() === end.getFullYear();
    const sLabel = start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      ...(sameYear ? {} : { year: "numeric" }),
    });
    const eLabel = end.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${sLabel} – ${eLabel}`;
  }
  return "Custom";
};

export const getDaysCount = (startStr: string, endStr: string): number => {
  const s = parseLocalDateKey(startStr);
  const e = parseLocalDateKey(endStr);
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000) + 1);
};

export type MonthlyProjection = {
  projected: number;
  dailyAvg: number;
  daysInMonth: number;
  elapsedDays: number;
  daysLeft: number;
  source: "current" | "lastMonth" | "none";
  sourceLabel: string;
  formulaTooltip: string;
};

/**
 * Projects end-of-month earnings:
 * - If current month has recorded calls, uses current month's average per elapsed calendar day.
 * - Otherwise, falls back to last month's average per calendar day applied to this month's length.
 */
export const calculateMonthlyProjection = (
  allCalls: Call[],
  now: Date = new Date()
): MonthlyProjection => {
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const elapsedDays = Math.min(now.getDate(), daysInMonth);
  const daysLeft = Math.max(0, daysInMonth - elapsedDays);
  const monthName = now.toLocaleDateString("en-US", { month: "short" });

  const curStart = new Date(year, month, 1, 0, 0, 0, 0).getTime();
  const curEnd = new Date(year, month + 1, 0, 23, 59, 59, 999).getTime();
  const curCalls = allCalls.filter((c) => {
    const t = new Date(c.startTime).getTime();
    return t >= curStart && t <= curEnd;
  });

  if (curCalls.length > 0) {
    const curEarnings = curCalls.reduce((s, c) => s + (c.earnings || 0), 0);
    const dailyAvg = curEarnings / elapsedDays;
    const projected = curEarnings + dailyAvg * daysLeft;
    return {
      projected,
      dailyAvg,
      daysInMonth,
      elapsedDays,
      daysLeft,
      source: "current",
      sourceLabel: `${monthName} pace`,
      formulaTooltip: `${formatUsd(curEarnings)} ÷ ${elapsedDays} elapsed ${elapsedDays === 1 ? "day" : "days"} = ${formatUsd(dailyAvg)}/day × ${daysInMonth} days`,
    };
  }

  const prevMonthDate = new Date(year, month - 1, 1);
  const prevMonthName = prevMonthDate.toLocaleDateString("en-US", { month: "short" });
  const prevDays = new Date(year, month, 0).getDate();
  const prevStart = new Date(year, month - 1, 1, 0, 0, 0, 0).getTime();
  const prevEnd = new Date(year, month, 0, 23, 59, 59, 999).getTime();
  const prevCalls = allCalls.filter((c) => {
    const t = new Date(c.startTime).getTime();
    return t >= prevStart && t <= prevEnd;
  });

  if (prevCalls.length > 0) {
    const prevEarnings = prevCalls.reduce((s, c) => s + (c.earnings || 0), 0);
    const dailyAvg = prevEarnings / prevDays;
    const projected = dailyAvg * daysInMonth;
    return {
      projected,
      dailyAvg,
      daysInMonth,
      elapsedDays,
      daysLeft,
      source: "lastMonth",
      sourceLabel: `${prevMonthName} avg`,
      formulaTooltip: `No ${monthName} calls yet · ${formatUsd(prevEarnings)} ÷ ${prevDays} ${prevMonthName} days = ${formatUsd(dailyAvg)}/day × ${daysInMonth} days`,
    };
  }

  return {
    projected: 0,
    dailyAvg: 0,
    daysInMonth,
    elapsedDays,
    daysLeft,
    source: "none",
    sourceLabel: "no data",
    formulaTooltip: `No calls in ${monthName} or ${prevMonthName}`,
  };
};

export type DailyGoalEta = {
  remaining: number;
  portalName: string;
  ratePerMinute: number;
  secondsNeeded: number;
  label: string;
  tooltip: string;
};

/**
 * Estimates in-call time remaining to reach the daily goal
 * using the configured per-minute pay rate of the most recent call's portal.
 */
export const calculateDailyGoalEta = (
  todayEarnings: number,
  dailyGoal: number | null,
  allCalls: Call[],
  rateMap: Record<string, number>,
  todayCalls?: Call[]
): DailyGoalEta | null => {
  if (!dailyGoal || dailyGoal <= 0) return null;
  const remaining = dailyGoal - todayEarnings;
  if (remaining <= 0) return null;

  const pool = todayCalls && todayCalls.length > 0 ? todayCalls : allCalls;
  if (pool.length === 0) return null;

  let lastCall = pool[0];
  let lastTime = new Date(lastCall.startTime).getTime();
  for (let i = 1; i < pool.length; i++) {
    const t = new Date(pool[i].startTime).getTime();
    if (t > lastTime) {
      lastCall = pool[i];
      lastTime = t;
    }
  }

  const ratePerMinute = rateMap[lastCall.company] ?? 0;
  if (!(ratePerMinute > 0)) return null;

  const minutesExact = remaining / ratePerMinute;
  const secondsNeeded = Math.round(minutesExact * 60);

  let durationLabel: string;
  if (secondsNeeded < 60) {
    durationLabel = "<1m";
  } else {
    const totalMins = Math.round(secondsNeeded / 60);
    if (totalMins < 60) {
      durationLabel = `~${totalMins}m`;
    } else {
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      durationLabel = m > 0 ? `~${h}h ${m}m` : `~${h}h`;
    }
  }

  const fromToday = todayCalls && todayCalls.length > 0;
  return {
    remaining,
    portalName: lastCall.company,
    ratePerMinute,
    secondsNeeded,
    label: durationLabel,
    tooltip: `${formatUsd(remaining)} to go ÷ ${formatUsd(ratePerMinute)}/min (${lastCall.company} ${fromToday ? "last call" : "most recent call"} rate) ≈ ${formatDuration(secondsNeeded)} in-call`,
  };
};
