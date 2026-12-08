export function extractRegistrationCode(rawInput) {
  return String(rawInput).trim().match(/^(?:https?:\/\/[^\s?#]+\/confirmation\/)?(SYMP-\d{4}-[A-Z0-9]+)\/?(?:[?#].*)?$/i)?.[1].toUpperCase() || "";
}
