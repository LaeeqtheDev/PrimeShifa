import { v } from 'convex/values';
import { internal } from './_generated/api';
import { internalAction } from './_generated/server';
import { formatDateLabel } from './shared';

type SendResult = { ok: true } | { ok: false; error: string };

/** WhatsApp template parameters can't contain newlines, tabs or runs of spaces. */
function clean(text: string, max = 100): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max) || '-';
}

async function sendTemplate(opts: {
  token: string;
  phoneNumberId: string;
  to: string;
  template: string;
  language: string;
  params: string[];
}): Promise<SendResult> {
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${opts.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${opts.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: opts.to,
        type: 'template',
        template: {
          name: opts.template,
          language: { code: opts.language },
          components: [
            { type: 'body', parameters: opts.params.map((text) => ({ type: 'text', text })) },
          ],
        },
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number } };
    if (!res.ok) {
      return { ok: false, error: `${body.error?.message ?? `HTTP ${res.status}`} (code ${body.error?.code ?? res.status})` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'network error' };
  }
}

/**
 * Sends two WhatsApp messages through the Meta Cloud API:
 *  1. a confirmation to the patient
 *  2. a "new booking" alert to the clinic
 * A failed message never undoes the booking; the result is stored on the booking.
 *
 * Configure with `npx convex env set NAME value`, see README.
 */
export const sendConfirmations = internalAction({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, { bookingId }) => {
    const b = await ctx.runQuery(internal.bookings.getInternal, { id: bookingId });
    if (!b || b.status !== 'confirmed') return;

    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!token || !phoneNumberId) {
      await ctx.runMutation(internal.bookings.setNotifyResult, {
        id: bookingId,
        patientMessage: 'skipped',
        clinicMessage: 'skipped',
        messageError: 'WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID not set',
      });
      return;
    }

    const language = process.env.WHATSAPP_TEMPLATE_LANG ?? 'en';
    const clinicNumber = (process.env.CLINIC_WHATSAPP ?? '923454071872').replace(/\D/g, '');
    const dateLabel = formatDateLabel(b.date);

    const patient = await sendTemplate({
      token,
      phoneNumberId,
      to: b.phone,
      language,
      template: process.env.WHATSAPP_PATIENT_TEMPLATE ?? 'booking_confirmation',
      params: [clean(b.name, 60), clean(b.service), clean(dateLabel), clean(b.time)],
    });

    const clinic = await sendTemplate({
      token,
      phoneNumberId,
      to: clinicNumber,
      language,
      template: process.env.WHATSAPP_CLINIC_TEMPLATE ?? 'new_booking_alert',
      params: [
        clean(b.name, 60),
        `+${b.phone}`,
        clean(b.service),
        clean(dateLabel),
        clean(b.time),
        clean(b.address ?? 'Not given', 250),
        clean(b.notes ?? 'None', 300),
      ],
    });

    const errors = [
      !patient.ok && `patient: ${patient.error}`,
      !clinic.ok && `clinic: ${clinic.error}`,
    ].filter(Boolean) as string[];

    await ctx.runMutation(internal.bookings.setNotifyResult, {
      id: bookingId,
      patientMessage: patient.ok ? 'sent' : 'failed',
      clinicMessage: clinic.ok ? 'sent' : 'failed',
      messageError: errors.length ? errors.join(' | ').slice(0, 500) : undefined,
    });
  },
});
