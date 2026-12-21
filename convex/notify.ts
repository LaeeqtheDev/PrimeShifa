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

async function sendTelegram(opts: { token: string; chatId: string; text: string; buttonUrl: string }): Promise<SendResult> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${opts.token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: opts.chatId,
        text: opts.text,
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [[{ text: 'Confirm to patient on WhatsApp', url: opts.buttonUrl }]],
        },
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
    if (!res.ok || !body.ok) return { ok: false, error: `telegram: ${body.description ?? `HTTP ${res.status}`}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'network error' };
  }
}

/**
 * Notifications for a new booking. Two independent channels, use either or both:
 *  A. Telegram alert to the clinic (free, no Meta account). It carries a one-tap button that opens
 *     WhatsApp to the patient with the confirmation text already written.
 *  B. Meta WhatsApp Cloud API (automatic messages to patient and clinic), only when its keys are set.
 * A failed message never undoes the booking; the result is stored on the booking.
 *
 * Configure with `npx convex env set NAME value`, see README.
 */
export const sendConfirmations = internalAction({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, { bookingId }) => {
    const b = await ctx.runQuery(internal.bookings.getInternal, { id: bookingId });
    if (!b || b.status !== 'confirmed') return;

    const dateLabel = formatDateLabel(b.date);
    const errors: string[] = [];
    let clinicSent = false;
    let patientSent = false;
    let patientTried = false;
    let configured = false;

    // A. Telegram alert to the clinic
    const tgToken = process.env.TELEGRAM_BOT_TOKEN;
    const tgChat = process.env.TELEGRAM_CHAT_ID;
    if (tgToken && tgChat) {
      configured = true;
      const confirmText = `Hello ${b.name}, your Prime Shifa home care visit is confirmed. Service: ${b.service}. Date: ${dateLabel}. Time: ${b.time}. Please keep your phone nearby. To change or cancel, reply to this message.`;
      const text = [
        'NEW BOOKING',
        `Name: ${b.name}`,
        `Phone: +${b.phone}`,
        `Service: ${b.service}`,
        `Date: ${dateLabel}`,
        `Time: ${b.time}`,
        `Address: ${b.address ?? 'Not given'}`,
        `Notes: ${b.notes ?? 'None'}`,
      ].join('\n');
      const r = await sendTelegram({
        token: tgToken,
        chatId: tgChat,
        text,
        buttonUrl: `https://wa.me/${b.phone}?text=${encodeURIComponent(confirmText)}`,
      });
      if (r.ok) clinicSent = true;
      else errors.push(r.error);
    }

    // B. Meta WhatsApp Cloud API
    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (token && phoneNumberId) {
      configured = true;
      const language = process.env.WHATSAPP_TEMPLATE_LANG ?? 'en';
      const clinicNumber = (process.env.CLINIC_WHATSAPP ?? '923454071872').replace(/\D/g, '');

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
      patientTried = true;
      patientSent = patientSent || patient.ok;
      clinicSent = clinicSent || clinic.ok;
      if (!patient.ok) errors.push(`patient: ${patient.error}`);
      if (!clinic.ok) errors.push(`clinic: ${clinic.error}`);
    }

    if (!configured) errors.push('No notification channel set (TELEGRAM_* or WHATSAPP_TOKEN/PHONE_NUMBER_ID)');

    await ctx.runMutation(internal.bookings.setNotifyResult, {
      id: bookingId,
      patientMessage: patientSent ? 'sent' : patientTried ? 'failed' : 'skipped',
      clinicMessage: clinicSent ? 'sent' : configured ? 'failed' : 'skipped',
      messageError: errors.length ? errors.join(' | ').slice(0, 500) : undefined,
    });
  },
});
