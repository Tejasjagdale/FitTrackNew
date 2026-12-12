/* IST utilities – keeps whole app locked to Asia/Kolkata */

const IST_TZ = "Asia/Kolkata";

/* ================= DATE OBJECT IN IST ================= */
export function nowIST(): Date {
  // converts current time into IST-based Date object
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const map: any = {};
  parts.forEach(p => { if (p.type !== "literal") map[p.type] = p.value });

  return new Date(
    `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}:${map.second}`
  );
}

/* ================= YYYY-MM-DD IN IST ================= */
export function todayISTString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

/* ================= ISO STRING IN IST ================= */
export function isoNowIST(): string {
  return nowIST().toISOString();
}

export function routineTime(date: string, time?: string | null) {
  if (!time) return NaN
  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
  if (!match) return NaN
  const hour = Number(match[1])
  const minute = Number(match[2])
  const meridiem = match[3]?.toUpperCase()
  if (minute > 59 || (meridiem ? hour < 1 || hour > 12 : hour > 23)) return NaN
  const hour24 = meridiem ? hour % 12 + (meridiem === 'PM' ? 12 : 0) : hour
  return Date.parse(date + 'T00:00:00+05:30') + (hour24 * 60 + minute) * 60_000
}
