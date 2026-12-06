/**
 * Phone numbers are stored in E.164 form (+2348031234567) and shown in the
 * local form (0803 123 4567). Nigerian mobile numbers start with 7, 8 or 9
 * after the leading 0.
 */
const NIGERIAN_MOBILE = /^[789]\d{9}$/;
const INTERNATIONAL = /^\+[1-9]\d{7,14}$/;

export function normalizePhone(input: string): string | null {
  const compact = input.replace(/[\s\-().]/g, "");
  if (compact === "") return null;

  let national: string | null = null;
  if (/^0\d{10}$/.test(compact)) national = compact.slice(1);
  else if (/^\+?2340?\d{10}$/.test(compact)) national = compact.replace(/^\+?234(0)?/, "");

  if (national !== null) {
    return NIGERIAN_MOBILE.test(national) ? `+234${national}` : null;
  }

  if (compact.startsWith("+234")) return null;
  return INTERNATIONAL.test(compact) ? compact : null;
}

export function formatPhoneForDisplay(e164: string): string {
  const match = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(e164);
  if (!match) return e164;
  return `0${match[1]} ${match[2]} ${match[3]}`;
}

export function whatsappLink(e164: string): string {
  return `https://wa.me/${e164.replace(/^\+/, "")}`;
}

export function telLink(e164: string): string {
  return `tel:${e164}`;
}
