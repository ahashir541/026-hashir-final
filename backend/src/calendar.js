import dns from "node:dns";
import https from "node:https";
import net from "node:net";

/** A problem the student can fix. Its message is shown to them. */
export class SyncError extends Error {}

const blocked = new net.BlockList();
for (const [ip, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]]) blocked.addSubnet(ip, bits, "ipv4");

// The student chooses this address, so it may only lead to a public server. The check runs on the address really used.
const publicOnly = (host, options, done) => dns.lookup(host, { family: 4, all: true }, (error, found) => {
  if (error) return done(error);
  if (!found.length || found.some((a) => blocked.check(a.address))) return done(new SyncError("That link does not lead to a public calendar."));
  return options.all ? done(null, found) : done(null, found[0].address, 4);
});

/** Turns a pasted link into a safe https address, or throws. */
export function calendarAddress(text) {
  let url;
  try {
    url = new URL(text.replace(/^webcal:/i, "https:"));
  } catch {
    throw new SyncError("That is not a link. Copy the whole calendar link.");
  }
  const host = url.hostname;
  if (url.protocol !== "https:" || url.username || url.port || net.isIP(host) || host.startsWith("[") || !host.includes(".")) throw new SyncError("Use a calendar link that starts with https:// or webcal://");
  return url;
}

export function download(address, hops = 3) {
  const url = calendarAddress(String(address));
  return new Promise((resolve, reject) => {
    const fail = (error) => reject(error instanceof SyncError ? error : new SyncError("The calendar link did not answer. Check it and try again."));
    const request = https.get(url, { lookup: publicOnly, headers: { Accept: "text/calendar", "User-Agent": "StudentTaskTracker" }, signal: AbortSignal.timeout(15_000) }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops) {
        res.resume();
        try { return resolve(download(new URL(res.headers.location, url), hops - 1)); } catch (error) { return fail(error); }
      }
      if (res.statusCode !== 200) { res.resume(); return fail(); }
      const parts = [];
      let size = 0;
      res.on("data", (part) => { size += part.length; if (size > 3_000_000) request.destroy(new SyncError("That calendar is too large.")); else parts.push(part); });
      res.on("end", () => resolve(Buffer.concat(parts).toString("utf8")));
      res.on("error", fail);
    });
    request.on("error", fail);
  });
}

export const dayIn = (zone, date) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(date);
export const kindOf = (title) => (/\b(exam|paper|mid ?-?term|final ?-?term|finals?|viva)\b/i.test(title) ? "Paper" : /\b(quiz|test)\b/i.test(title) ? "Quiz" : /\bproject\b/i.test(title) ? "Project" : "Assignment");
const plain = (text) => text.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();

/** Reads the events of an .ics calendar: Canvas, Moodle, Blackboard, Google Calendar, Outlook. */
export function readCalendar(text, zone) {
  if (!/BEGIN:VCALENDAR/.test(text)) throw new SyncError("That link is not a calendar. Copy the calendar feed (iCal) link.");
  const items = [];
  for (const block of text.replace(/\r?\n[ \t]/g, "").split(/BEGIN:V(?:EVENT|TODO)\r?\n/).slice(1)) {
    const field = {};
    for (const line of block.split(/\r?\nEND:V(?:EVENT|TODO)/)[0].split(/\r?\n/)) {
      const match = /^([A-Z-]+)((?:;[^:;=]+=(?:"[^"]*"|[^;:]*))*):(.*)$/.exec(line);
      if (match) field[match[1]] ??= match[3];
    }
    const when = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?/.exec(field.DUE ?? field.DTSTART ?? "");
    if (!when || !field.SUMMARY || !field.UID || field.STATUS === "CANCELLED") continue;
    const [, y, m, d, h, min, s, utc] = when;
    const dueDate = utc ? dayIn(zone, new Date(Date.UTC(y, m - 1, d, h, min, s))) : `${y}-${m}-${d}`;
    // Canvas writes the course in square brackets at the end; Moodle writes it in CATEGORIES.
    const named = /^(.*\S)\s*\[([^\]]+)\]$/s.exec(plain(field.SUMMARY));
    const title = named?.[1] ?? plain(field.SUMMARY), course = named?.[2] ?? plain(field.CATEGORIES ?? "");
    items.push({ externalId: `calendar:${field["RECURRENCE-ID"] ?? ""}${plain(field.UID)}`, title, description: plain(field.DESCRIPTION ?? "").replace(/<[^>]+>/g, " "), dueDate, kind: kindOf(title), link: field.URL ?? "", course, courseKey: course && `calendar:${course}` });
  }
  return items;
}
