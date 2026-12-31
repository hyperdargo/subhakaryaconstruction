import type { Enquiry } from './enquiry';

const PATIENCE_MS = 20_000;

/** Files the enquiry in the office CRM. True only when the office really has it. */
export async function sendToOffice(enquiry: Enquiry, trap: string): Promise<boolean> {
  const body = new URLSearchParams({ ...enquiry, website: trap, consent: 'yes' });
  try {
    // keepalive lets the request finish even if the visitor moves to WhatsApp or another page.
    const reply = await fetch('/crm/enquiry.php', { method: 'POST', body, keepalive: true, signal: AbortSignal.timeout(PATIENCE_MS) });
    return reply.ok && ((await reply.json()) as { ok?: boolean }).ok === true;
  } catch {
    return false; // The form tells the visitor and offers the phone and WhatsApp.
  }
}
