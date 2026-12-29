export const settings = [["Appointment time", "time", 0, 1439]];
export const columns = [["Minutes needed", "0", 1, 1440]];
export const example = [["00:30"], [[45], [15]], ["Travel", "Check-in"]];
const decimal = (n) =>
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const money = decimal;

// Parse fixed precision fields from text to avoid floating point input rounding.
function parse(value, [label, precision, min, max]) {
  if (typeof value !== "string" && typeof value !== "number")
    throw Error(label + " is required.");
  const text = String(value).trim();
  if (precision === "time") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text))
      throw Error("Enter an appointment time.");
    return Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
  }
  const [whole, fraction = ""] = text.split(".");
  if (
    text.length > 30 ||
    !/^\d+(?:\.\d+)?$/.test(text) ||
    fraction.length > Number(precision) ||
    Number(text) < min ||
    Number(text) > max
  )
    throw Error(
      label +
        " must be " +
        min +
        " to " +
        max +
        " with up to " +
        precision +
        " decimal places.",
    );
  return Number(whole + fraction.padEnd(Number(precision), "0"));
}
export function calculate(inputs, entries) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 50)
    throw Error("Include 1 to 50 rows.");
  if (!Array.isArray(inputs) || inputs.length !== settings.length)
    throw Error("Check the plan settings.");
  const [goal, second] = settings.map((field, i) => parse(inputs[i], field));
  const rows = Array.from(entries, (row, i) => {
    if (!Array.isArray(row) || row.length !== columns.length)
      throw Error("Check fields in row " + (i + 1));
    try {
      return columns.map((field, j) => parse(row[j], field));
    } catch (e) {
      throw Error("Row " + (i + 1) + ": " + e.message);
    }
  });
  let left = rows.reduce((s, [duration]) => s + duration, 0);
  const clock = (minutes) => {
    const days = Math.floor(minutes / 1440),
      local = minutes - days * 1440;
    const pad = (v) => String(v).padStart(2, "0");
    return (
      (days === 0
        ? ""
        : days === -1
          ? "Previous day · "
          : Math.abs(days) + " days earlier · ") +
      pad(Math.floor(local / 60)) +
      ":" +
      pad(local % 60)
    );
  };
  const start = clock(goal - left),
    total = left;
  const steps = rows.map(([duration]) => {
    const begin = clock(goal - left);
    left -= duration;
    return [
      "Start at " + begin,
      duration + " min",
      "Until " + clock(goal - left),
    ];
  });
  return [
    start,
    "Start the first step",
    steps,
    total + " minutes in all · Appointment at " + clock(goal),
  ];
}
