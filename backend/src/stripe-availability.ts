// Launch policy. Neither stored merchant credentials nor platform keys grant activation.
// Only isolated Jest suites replace this module, with provider traffic mocked.
export const STRIPE_ENABLED: boolean = false;
