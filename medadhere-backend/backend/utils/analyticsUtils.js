/**
 * Analytics utilities for adherence reporting
 * Generates trends, daily summaries, and insights
 */

/**
 * Calculate adherence rate for a given period
 */
const calculateAdherenceRate = (logs) => {
  if (logs.length === 0) return 0;
  const taken = logs.filter(l => l.status === "taken").length;
  return ((taken / logs.length) * 100).toFixed(1);
};

/**
 * Group logs by date and calculate daily trends
 */
const generateDailyTrends = (logs) => {
  const dailyMap = {};

  logs.forEach(log => {
    const dateOnly = log.loggedAt.split('T')[0]; // YYYY-MM-DD
    if (!dailyMap[dateOnly]) {
      dailyMap[dateOnly] = { taken: 0, delayed: 0, missed: 0, skipped: 0, total: 0 };
    }
    dailyMap[dateOnly][log.status]++;
    dailyMap[dateOnly].total++;
  });

  // Convert to array and add adherence rate
  const trends = Object.entries(dailyMap)
    .map(([date, counts]) => ({
      date,
      ...counts,
      adherenceRate: counts.total > 0 ? ((counts.taken / counts.total) * 100).toFixed(1) : 0,
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return trends;
};

/**
 * Generate weekly adherence summary
 */
const generateWeeklySummary = (logs) => {
  const weeklyMap = {};

  logs.forEach(log => {
    const date = new Date(log.loggedAt);
    // Get week number (ISO week)
    const firstDay = new Date(date.getFullYear(), 0, 1);
    const lastDay = new Date(date.getFullYear(), 11, 31);
    const dayCounts = (lastDay - firstDay) / (24 * 60 * 60 * 1000);
    const weekNumber = Math.ceil((((date - firstDay) / (24 * 60 * 60 * 1000)) + firstDay.getDay() + 1) / 7);
    const yearWeek = `${date.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;

    if (!weeklyMap[yearWeek]) {
      weeklyMap[yearWeek] = { taken: 0, delayed: 0, missed: 0, skipped: 0, total: 0 };
    }
    weeklyMap[yearWeek][log.status]++;
    weeklyMap[yearWeek].total++;
  });

  const weekly = Object.entries(weeklyMap)
    .map(([week, counts]) => ({
      week,
      ...counts,
      adherenceRate: counts.total > 0 ? ((counts.taken / counts.total) * 100).toFixed(1) : 0,
    }))
    .sort((a, b) => a.week.localeCompare(b.week));

  return weekly;
};

/**
 * Generate monthly adherence summary
 */
const generateMonthlySummary = (logs) => {
  const monthlyMap = {};

  logs.forEach(log => {
    const dateOnly = log.loggedAt.split('T')[0]; // YYYY-MM-DD
    const yearMonth = dateOnly.substring(0, 7); // YYYY-MM

    if (!monthlyMap[yearMonth]) {
      monthlyMap[yearMonth] = { taken: 0, delayed: 0, missed: 0, skipped: 0, total: 0 };
    }
    monthlyMap[yearMonth][log.status]++;
    monthlyMap[yearMonth].total++;
  });

  const monthly = Object.entries(monthlyMap)
    .map(([month, counts]) => ({
      month,
      ...counts,
      adherenceRate: counts.total > 0 ? ((counts.taken / counts.total) * 100).toFixed(1) : 0,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return monthly;
};

/**
 * Calculate adherence trend (increasing, decreasing, stable)
 */
const calculateAdherenceTrend = (dailyTrends) => {
  if (dailyTrends.length < 2) return "insufficient_data";

  const recent = dailyTrends.slice(-7); // Last 7 days
  const previous = dailyTrends.slice(-14, -7); // Previous 7 days

  const recentRate = previous.length > 0 
    ? recent.reduce((sum, d) => sum + parseFloat(d.adherenceRate), 0) / recent.length
    : parseFloat(recent[recent.length - 1]?.adherenceRate || 0);

  const previousRate = previous.length > 0
    ? previous.reduce((sum, d) => sum + parseFloat(d.adherenceRate), 0) / previous.length
    : previousRate;

  const diff = recentRate - previousRate;
  if (Math.abs(diff) < 5) return "stable";
  return diff > 0 ? "improving" : "declining";
};

/**
 * Identify high-risk periods (days with low adherence)
 */
const identifyHighRiskPeriods = (logs, threshold = 50) => {
  const dailyTrends = generateDailyTrends(logs);
  return dailyTrends.filter(day => parseFloat(day.adherenceRate) < threshold);
};

/**
 * Get medication-specific adherence (if dose logs include medicine name)
 */
const getMedicationAdherence = (logs) => {
  const medMap = {};

  logs.forEach(log => {
    const med = log.medicineName || "Unknown";
    if (!medMap[med]) {
      medMap[med] = { taken: 0, delayed: 0, missed: 0, skipped: 0, total: 0 };
    }
    medMap[med][log.status]++;
    medMap[med].total++;
  });

  return Object.entries(medMap)
    .map(([med, counts]) => ({
      medicineName: med,
      ...counts,
      adherenceRate: counts.total > 0 ? ((counts.taken / counts.total) * 100).toFixed(1) : 0,
    }))
    .sort((a, b) => parseFloat(b.adherenceRate) - parseFloat(a.adherenceRate));
};

/**
 * Generate comprehensive analytics dashboard data
 */
const generateAnalyticsDashboard = (logs) => {
  const total = logs.length;
  const taken = logs.filter(l => l.status === "taken").length;
  const delayed = logs.filter(l => l.status === "delayed").length;
  const missed = logs.filter(l => l.status === "missed").length;
  const skipped = logs.filter(l => l.status === "skipped").length;

  const dailyTrends = generateDailyTrends(logs);
  const weeklyTrends = generateWeeklySummary(logs);
  const monthlyTrends = generateMonthlySummary(logs);
  const adherenceTrend = calculateAdherenceTrend(dailyTrends);
  const highRiskDays = identifyHighRiskPeriods(logs);
  const medicationAdherence = getMedicationAdherence(logs);

  return {
    summary: {
      total,
      taken,
      delayed,
      missed,
      skipped,
      adherenceRate: total > 0 ? ((taken / total) * 100).toFixed(1) : "N/A",
      trend: adherenceTrend,
    },
    trends: {
      daily: dailyTrends,
      weekly: weeklyTrends,
      monthly: monthlyTrends,
    },
    insights: {
      highRiskDays: highRiskDays.length > 0 ? highRiskDays : null,
      bestCompliance: {
        dayOfWeek: findBestDayOfWeek(logs),
        time: findBestTimeOfDay(logs),
      },
      medicationAdherence,
    },
  };
};

/**
 * Find which day of week has best adherence
 */
const findBestDayOfWeek = (logs) => {
  const days = { 0: "Sunday", 1: "Monday", 2: "Tuesday", 3: "Wednesday", 4: "Thursday", 5: "Friday", 6: "Saturday" };
  const dayMap = {};

  logs.forEach(log => {
    const date = new Date(log.loggedAt);
    const dayName = days[date.getDay()];
    if (!dayMap[dayName]) dayMap[dayName] = { taken: 0, total: 0 };
    if (log.status === "taken") dayMap[dayName].taken++;
    dayMap[dayName].total++;
  });

  let bestDay = null;
  let bestRate = -1;
  Object.entries(dayMap).forEach(([day, counts]) => {
    const rate = counts.total > 0 ? counts.taken / counts.total : 0;
    if (rate > bestRate) {
      bestRate = rate;
      bestDay = day;
    }
  });

  return bestDay ? { day: bestDay, adherence: (bestRate * 100).toFixed(1) + "%" } : null;
};

/**
 * Find which time of day has best adherence
 */
const findBestTimeOfDay = (logs) => {
  const timeMap = { morning: { taken: 0, total: 0 }, afternoon: { taken: 0, total: 0 }, evening: { taken: 0, total: 0 }, night: { taken: 0, total: 0 } };

  logs.forEach(log => {
    const date = new Date(log.loggedAt);
    const hour = date.getHours();
    let period;
    if (hour >= 6 && hour < 12) period = "morning";
    else if (hour >= 12 && hour < 18) period = "afternoon";
    else if (hour >= 18 && hour < 21) period = "evening";
    else period = "night";

    if (log.status === "taken") timeMap[period].taken++;
    timeMap[period].total++;
  });

  let bestTime = null;
  let bestRate = -1;
  Object.entries(timeMap).forEach(([time, counts]) => {
    const rate = counts.total > 0 ? counts.taken / counts.total : 0;
    if (rate > bestRate) {
      bestRate = rate;
      bestTime = time;
    }
  });

  return bestTime ? { period: bestTime, adherence: (bestRate * 100).toFixed(1) + "%" } : null;
};

module.exports = {
  generateAnalyticsDashboard,
  generateDailyTrends,
  generateWeeklySummary,
  generateMonthlySummary,
  calculateAdherenceRate,
  calculateAdherenceTrend,
  identifyHighRiskPeriods,
  getMedicationAdherence,
  findBestDayOfWeek,
  findBestTimeOfDay,
};
