// Pure helpers for the enquiry form. office.ts does the sending.

export interface Enquiry {
  name: string;
  phone: string;
  email: string;
  area: string;
  work: string;
  message: string;
}

export type EnquiryErrors = Partial<Record<keyof Enquiry, true>>;

const LIMITS: Record<keyof Enquiry, number> = { name: 80, phone: 20, email: 120, area: 80, work: 80, message: 800 };

const DEVANAGARI_ZERO = 0x0966;

/** Accepts 98XXXXXXXX, +977..., numbers abroad starting with +, spaces, dashes and Devanagari digits. */
export function normalisePhone(raw: string): string {
  const latin = raw.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - DEVANAGARI_ZERO));
  const digits = latin.replace(/[^\d]/g, '').replace(/^(00)?977(?=\d{8,10}$)/, '');
  const abroad = /^\s*(\+|00)/.test(latin) && !/^\s*(\+|00)\s*977/.test(latin);
  return abroad ? `+${digits.replace(/^00/, '')}` : digits;
}

export function isValidPhone(raw: string): boolean {
  const n = normalisePhone(raw);
  return /^9[678]\d{8}$/.test(n) || /^0?1\d{7}$/.test(n) || /^0[2-9]\d{7}$/.test(n) || /^\+[1-9]\d{7,14}$/.test(n);
}

/** Optional, so blank is fine. Kept to plain addresses, which the server accepts too. */
export function isValidEmail(raw: string): boolean {
  return raw === '' || /^[\w+-]+(\.[\w+-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(raw);
}

export function clean(value: string, max: number): string {
  return value.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max);
}

export function cleanEnquiry(e: Enquiry): Enquiry {
  return {
    name: clean(e.name, LIMITS.name),
    phone: clean(e.phone, LIMITS.phone),
    email: clean(e.email, LIMITS.email),
    area: clean(e.area, LIMITS.area),
    work: clean(e.work, LIMITS.work),
    message: clean(e.message, LIMITS.message),
  };
}

export function validateEnquiry(e: Enquiry): EnquiryErrors {
  return {
    ...(e.name.length < 2 ? { name: true as const } : {}),
    ...(!isValidPhone(e.phone) ? { phone: true as const } : {}),
    ...(!isValidEmail(e.email) ? { email: true as const } : {}),
    ...(e.area.length < 2 ? { area: true as const } : {}),
  };
}

export function composeMessage(e: Enquiry): string {
  return [
    'Namaste Subhakarya Construction,',
    'I would like a site visit.',
    '',
    `Name: ${e.name}`,
    `Phone: ${normalisePhone(e.phone)}`,
    ...(e.email ? [`Email: ${e.email}`] : []),
    `Area: ${e.area}`,
    `Work: ${e.work}`,
    ...(e.message ? ['', e.message] : []),
  ].join('\n');
}

export function whatsappUrl(phoneIntl: string, text: string): string {
  return `https://wa.me/${phoneIntl.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
