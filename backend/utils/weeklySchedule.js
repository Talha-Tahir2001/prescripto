export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const DEFAULT_WEEKLY_SCHEDULE = WEEKDAYS.reduce((schedule, day) => {
  schedule[day] = {
    enabled: day !== "sunday",
    start: "10:00",
    end: "21:00",
  };
  return schedule;
}, {});

export const normalizeWeeklySchedule = (schedule = {}) => {
  const normalized = {};

  for (const day of WEEKDAYS) {
    const value = schedule[day] || {};
    const start = typeof value.start === "string" ? value.start : "10:00";
    const end = typeof value.end === "string" ? value.end : "21:00";

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)) {
      throw new Error(`Invalid time for ${day}`);
    }

    if (value.enabled !== false && start >= end) {
      throw new Error(`Start time must be before end time for ${day}`);
    }

    normalized[day] = { enabled: value.enabled !== false, start, end };
  }

  return normalized;
};
