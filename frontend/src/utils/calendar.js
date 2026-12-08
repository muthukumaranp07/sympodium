const stamp = date => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const escapeText = value => String(value ?? "").replace(/\\/g, "\\\\")
  .replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, "\\$&");

function fold(line) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = "";
  for (const char of line) {
    const width = encoder.encode(char).length;
    if (bytes + width > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += char;
    bytes += width;
  }
  return result;
}

export function createCalendar(event, registrationCode) {
  const start = new Date(event.eventDate);
  const description = [event.description, registrationCode && "Registration code: " + registrationCode].filter(Boolean).join("\n\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sympodium//Events//EN", "BEGIN:VEVENT",
    "UID:" + escapeText(event._id || event.slug) + "@sympodium", "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(start), "DTEND:" + stamp(new Date(start.getTime() + 7200000)),
    "SUMMARY:" + escapeText(event.title), "LOCATION:" + escapeText(event.venue),
    "DESCRIPTION:" + escapeText(description), "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
}

export function downloadCalendar(event, registrationCode) {
  const blob = new Blob([createCalendar(event, registrationCode)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = (event.slug || "sympodium-event") + ".ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
