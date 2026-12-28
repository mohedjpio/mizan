// Supabase project — the publishable (anon) key is public by design; RLS protects the data.
window.MIZAN = {
  SUPABASE_URL: 'https://qnisitvzwaebmcqjjqfc.supabase.co',
  SUPABASE_KEY: 'sb_publishable_sPtvpwx-PceowqGlKw5OCg_KS3FGxyv',
  EMAIL_DOMAIN: 'mizan.app',
  // flip to true to show the manager sign-up page again
  SIGNUP_ENABLED: true,
  // العهدة: لو true الدفعة اللي أكبر من الباقي بتتمنع. دلوقتي بتتحفظ مع تحذير.
  BLOCK_OVERDRAFT: false,
  // المشاريع: لو true الدفعة اللي أكبر من باقي ميزانية المشروع بتتمنع. دلوقتي بتتحفظ مع تحذير.
  BLOCK_PROJECT_OVERDRAFT: false,
  FUNCTIONS_URL: 'https://qnisitvzwaebmcqjjqfc.supabase.co/functions/v1',
  // Web Push public key (public by design; the private key lives only in a Supabase secret)
  VAPID_PUBLIC_KEY: 'BDec1vYv3j4DVNALB0R3zLaAcqt3aTQFduNDSZSd4-lRZbT4HuLBzRV7OC1hELTPAHOvnW1xosoyFeDSxn8zgic',
};
