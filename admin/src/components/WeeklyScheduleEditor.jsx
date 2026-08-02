/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";

const days = [
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
  ["sunday", "Sunday"],
];

const defaultSchedule = days.reduce((schedule, [day]) => {
  schedule[day] = { enabled: day !== "sunday", start: "10:00", end: "21:00" };
  return schedule;
}, {});

const WeeklyScheduleEditor = ({ schedule, onSave, saving }) => {
  const [draft, setDraft] = useState({ ...defaultSchedule, ...schedule });

  useEffect(() => {
    setDraft({ ...defaultSchedule, ...schedule });
  }, [schedule]);

  const updateDay = (day, field, value) => {
    setDraft((current) => ({
      ...current,
      [day]: { ...current[day], [field]: value },
    }));
  };

  return (
    <div className="mt-4 border-t pt-4">
      <p className="font-medium text-gray-700 mb-3">Weekly availability</p>
      <div className="space-y-2">
        {days.map(([day, label]) => (
          <div className="grid grid-cols-[1fr_1fr_1fr] items-center gap-2 text-sm" key={day}>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft[day]?.enabled !== false}
                onChange={(event) => updateDay(day, "enabled", event.target.checked)}
              />
              {label}
            </label>
            <input
              className="border rounded px-2 py-1"
              type="time"
              value={draft[day]?.start || "10:00"}
              disabled={draft[day]?.enabled === false}
              onChange={(event) => updateDay(day, "start", event.target.value)}
            />
            <input
              className="border rounded px-2 py-1"
              type="time"
              value={draft[day]?.end || "21:00"}
              disabled={draft[day]?.enabled === false}
              onChange={(event) => updateDay(day, "end", event.target.value)}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={saving}
        onClick={() => onSave(draft)}
        className="mt-4 rounded-full border border-primary px-4 py-1 text-sm hover:bg-primary hover:text-white disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save schedule"}
      </button>
    </div>
  );
};

export default WeeklyScheduleEditor;
