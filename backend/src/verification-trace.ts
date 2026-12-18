import { Logger } from '@nestjs/common';

// Temporary PR 120 investigation. Gate on Render identity, independently of the
// potentially misconfigured mail destination. No request data enters the logger.
const expires = Date.parse('2026-12-20T00:00:00Z');
const events = [
  'target_requested', 'target_found', 'link_generated', 'destination_mismatch', 'smtp_accepted', 'smtp_unconfirmed',
  'callback_received', 'validation_started', 'unknown_or_used', 'expired',
  'token_matched', 'transaction_committed', 'readback_failed', 'readback_confirmed',
  'login_unverified', 'session_issued',
] as const;

export function traceVerification(event: typeof events[number]) {
  if (process.env.RENDER_SERVICE_ID !== 'srv-dbf7a6u7bikc73cevhjg' ||
      process.env.RENDER_EXTERNAL_HOSTNAME !== 'getcyb-staging-api.onrender.com' ||
      Date.now() >= expires || !events.includes(event)) return;
  Logger.log(event, 'StagingVerification');
}

export function matchesVerificationDestination(value: string): boolean {
  try {
    const url = new URL(value);
    const fragment = new URLSearchParams(url.hash.slice(1));
    return url.origin === 'https://getcyb-staging-web.onrender.com' &&
      !url.username && !url.password && !url.search && url.pathname === '/verify-email' &&
      [...fragment.keys()].length === 1 && !!fragment.get('token');
  } catch {
    return false;
  }
}
