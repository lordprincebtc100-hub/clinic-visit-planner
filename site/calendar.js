import { calculate } from "./engine.js";

const minute = 60000;

function partsAt(formatter, instant) {
  const parts = Object.fromEntries(
    formatter.formatToParts(instant).filter(p => p.type !== "literal").map(p => [p.type, Number(p.value)])
  );
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

// Find all instants that represent the stated local wall-clock appointment.
// Sample neighbouring offsets to explicitly detect non-existent and ambiguous
// times when a zone changes offset; never silently choose one occurrence.
function appointmentAt(date, time, zone) {
  if (typeof date !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(date))
    throw Error("Choose an appointment date from 2000 to 2099.");
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, h, min);
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0,10) !== date)
    throw Error("Choose a valid appointment date.");
  if (typeof zone !== "string" || !/^(?:UTC|[A-Za-z][A-Za-z_+-]*(?:\/[A-Za-z0-9_+-]+)+)$/.test(zone))
    throw Error("Enter an IANA time zone such as Europe/London or UTC.");
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, calendar: "gregory", numberingSystem: "latn",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    });
  } catch {
    throw Error("This time zone is not recognised. Check the IANA name.");
  }
  const offsets = new Set();
  for (let hours = -48; hours <= 48; hours += 6) {
    const instant = wall + hours * 60 * minute;
    offsets.add(partsAt(formatter, instant) - instant);
  }
  const matches = [...offsets].map(offset => wall - offset)
    .filter(instant => partsAt(formatter, instant) === wall);
  if (!matches.length) throw Error("That local time does not exist because of a clock change. Check the appointment time.");
  if (matches.length !== 1) throw Error("That local time occurs twice because of a clock change. Verify the appointment with the clinic before exporting.");
  return { instant: matches[0], formatter };
}

function compactUTC(instant) {
  return new Date(instant).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function buildPreparation({ date, time, zone, entries, uid, now = Date.now() }) {
  // Reuse engine validation; no labels, appointment names or medical details.
  calculate([time], entries);
  const normalizedTime = String(time).trim();
  const total = entries.reduce((sum, [duration]) => sum + Number(duration), 0);
  const { instant, formatter } = appointmentAt(date, normalizedTime, zone);
  const start = instant - total * minute;
  // Use elapsed durations across clock changes rather than naive local arithmetic.
  const offsetChanges = (partsAt(formatter, instant) - instant) !== (partsAt(formatter, start) - start)
    || partsAt(formatter, instant) - partsAt(formatter, start) !== total * minute;
  if (typeof uid !== "string" || !/^[A-Za-z0-9.-]{1,64}$/.test(uid) || !Number.isFinite(now))
    throw Error("Cannot create a valid calendar identifier.");
  const file = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Local Planner//Preparation//EN",
    "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:" + uid + "@local-planner.invalid",
    "DTSTAMP:" + compactUTC(now), "DTSTART:" + compactUTC(start),
    "DTEND:" + compactUTC(instant), "SUMMARY:Personal preparation",
    "CLASS:PRIVATE", "TRANSP:OPAQUE", "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  return {
    file, start: formatter.format(start), end: formatter.format(instant),
    durationMinutes: total, offsetChanges,
  };
}
