const headers = [
  "Registration Code", "Event", "Participant Name", "Email", "Phone", "College",
  "Department", "Year of Study", "Team Name", "Team Members", "Checked In", "Status", "Rejection Reason"
];

function csvCell(value) {
  let text = String(value ?? "");
  if (/^\s*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function registrationsToCsv(registrations) {
  const rows = registrations.map(registration => [
    registration.registrationCode, registration.eventId?.title, registration.participantName,
    registration.email, registration.phone, registration.college, registration.department,
    registration.yearOfStudy, registration.teamName,
    registration.teamMembers?.map(member => member.name + " <" + member.email + ">").join("; "),
    registration.checkedIn, registration.status, registration.rejectionReason
  ]);
  return [headers, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
}
