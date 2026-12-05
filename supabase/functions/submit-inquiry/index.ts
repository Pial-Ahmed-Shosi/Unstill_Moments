// =============================================================================
// UNSTILL MOMENTS — Supabase Edge Function: submit-inquiry
// Handles server-side validation, honeypot check, IP rate limiting, optional
// Cloudflare Turnstile CAPTCHA verification, database insertion, and email
// notification via Resend to unstillmoments@gmail.com.
//
// Required Edge Function Secrets (configure via `supabase secrets set`):
//   RESEND_API_KEY=re_...
//   INQUIRY_NOTIFY_EMAIL=unstillmoments@gmail.com   (optional, defaults below)
//   RESEND_FROM_EMAIL=Unstill Moments <onboarding@resend.dev> (optional)
//   TURNSTILE_SECRET_KEY=...                        (optional)
// =============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEFAULT_NOTIFY_EMAIL = 'unstillmoments@gmail.com';
const ALLOWED_SERVICES = new Set([
  'Wedding Photography',
  'Portrait Photography',
  'Fashion Photography',
  'Event Photography',
  'Drone & Aerial Photography',
  'Videography',
  'Other',
]);

// Sliding-window in-memory rate limit per IP (5 requests per 10 minutes)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const ipHits = new Map<string, number[]>();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipHits.get(ip) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS,
  );
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const clientIp =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';

  if (isRateLimited(clientIp)) {
    return jsonResponse(
      { error: 'Too many inquiries sent recently. Please wait a few minutes.' },
      429,
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  // Honeypot spam trap
  const honeypot = String(payload.website_url || '').trim();
  if (honeypot.length > 0) {
    return jsonResponse({ error: 'Submission rejected.' }, 400);
  }

  // Optional Cloudflare Turnstile verification
  const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY') || '';
  if (turnstileSecret) {
    const token = String(payload.turnstile_token || '').trim();
    if (!token) {
      return jsonResponse({ error: 'Please complete the CAPTCHA verification.' }, 400);
    }

    const verifyRes = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: turnstileSecret,
          response: token,
          remoteip: clientIp,
        }),
      },
    );
    const verifyJson = await verifyRes.json();
    if (!verifyJson.success) {
      return jsonResponse({ error: 'CAPTCHA verification failed. Please retry.' }, 400);
    }
  }

  // Server-side field validation
  const client_name = String(payload.client_name || '').trim().slice(0, 120);
  const email = String(payload.email || '').trim().slice(0, 160);
  const phone = String(payload.phone || '').trim().slice(0, 50);
  const service_type = String(payload.service_type || '').trim();
  const event_date_raw = String(payload.event_date || '').trim();
  const location = String(payload.location || '').trim().slice(0, 160);
  const budget = String(payload.budget || '').trim().slice(0, 100);
  const message = String(payload.message || '').trim().slice(0, 4000);

  if (client_name.length < 2) {
    return jsonResponse({ error: 'Please provide your full name.' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
  }
  if (!ALLOWED_SERVICES.has(service_type)) {
    return jsonResponse({ error: 'Please choose a valid service type.' }, 400);
  }
  if (message.length < 10) {
    return jsonResponse(
      { error: 'Please provide project details (at least 10 characters).' },
      400,
    );
  }

  let event_date: string | null = null;
  if (event_date_raw) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event_date_raw)) {
      return jsonResponse({ error: 'Invalid event date format.' }, 400);
    }
    event_date = event_date_raw;
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Server database configuration missing.' }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  // Server-side duplicate submission check (same email + message within 2 minutes)
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const { data: recentDup } = await adminClient
    .from('inquiries')
    .select('id')
    .eq('email', email)
    .eq('message', message)
    .gte('created_at', twoMinutesAgo)
    .limit(1);

  if (recentDup && recentDup.length > 0) {
    return jsonResponse(
      { error: 'This inquiry was already received moments ago.' },
      409,
    );
  }

  const { error: insertError } = await adminClient.from('inquiries').insert({
    client_name,
    email,
    phone,
    service_type,
    event_date,
    location,
    budget,
    message,
    status: 'New',
  });

  if (insertError) {
    console.error('Inquiry insert failed:', insertError);
    return jsonResponse({ error: 'Could not save inquiry.' }, 500);
  }

  // Send email notification via Resend (server-side secret only)
  const resendKey = Deno.env.get('RESEND_API_KEY') || '';
  let emailSent = false;

  if (resendKey) {
    try {
      const envNotifyRaw = (Deno.env.get('INQUIRY_NOTIFY_EMAIL') || '').trim();
      let notifyRecipients = envNotifyRaw
        .split(',')
        .map((addr) => addr.trim())
        .filter((addr) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr));

      if (!notifyRecipients.length) {
        const { data: settingsRow } = await adminClient
          .from('site_settings')
          .select('contact_email')
          .eq('id', 1)
          .maybeSingle();

        const dbEmail = String(settingsRow?.contact_email || '').trim();
        notifyRecipients = [dbEmail || DEFAULT_NOTIFY_EMAIL];
      }

      const fromEmail =
        Deno.env.get('RESEND_FROM_EMAIL') ||
        'Unstill Moments <onboarding@resend.dev>';

      const safeSubject = `New ${service_type} Inquiry from ${client_name}`
        .replace(/[\r\n]+/g, ' ')
        .slice(0, 180);

      const htmlBody = `
        <div style="font-family: Georgia, serif; color: #111; max-width: 600px; line-height: 1.6;">
          <h2 style="margin-bottom: 4px;">New Client Inquiry — Unstill Moments</h2>
          <p style="color: #666; margin-top: 0;">Submitted via unstillmoments portfolio</p>
          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 16px 0;" />
          <p><strong>Client Name:</strong> ${escapeHtml(client_name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p>
          <p><strong>Service Type:</strong> ${escapeHtml(service_type)}</p>
          <p><strong>Event Date:</strong> ${escapeHtml(event_date || 'Flexible')}</p>
          <p><strong>Location:</strong> ${escapeHtml(location || 'Not provided')}</p>
          <p><strong>Budget:</strong> ${escapeHtml(budget || 'To be discussed in message/call')}</p>
          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 16px 0;" />
          <p><strong>Message:</strong></p>
          <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>
      `;

      const mailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: notifyRecipients,
          reply_to: email,
          subject: safeSubject,
          html: htmlBody,
        }),
      });

      if (mailRes.ok) {
        emailSent = true;
      } else {
        const errText = await mailRes.text();
        console.error('Resend API error:', mailRes.status, errText);
      }
    } catch (mailErr) {
      console.error('Email notification exception:', mailErr);
    }
  }

  return jsonResponse({ ok: true, emailSent }, 200);
});
