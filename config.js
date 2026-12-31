// Multiplayer settings. Fill these in from your Supabase project:
// Supabase dashboard -> Project Settings -> API (or "Connect").
//   supabaseUrl: the Project URL, like https://abcdefghijkl.supabase.co
//   supabaseKey: the "anon public" key (or the "publishable" key, starting sb_publishable_).
// Both are meant to be public in a web page. NEVER put the service_role / secret key here.
// The game stays in guest (solo) mode until both are filled in.
window.LOCKEDIN_CONFIG = {
  supabaseUrl: 'https://zjiqqipdbbgsyyctvhmu.supabase.co',
  supabaseKey: 'sb_publishable_0V276ukL02ivGO0iskG2Gw_9z11Qn-4',
  // fish packs through Stripe (needs the create-checkout and stripe-webhook Edge Functions)
  payments: true,
  playBilling: false // Google Play payments inside the Android app. true only after GOOGLE_PLAY_KEY, the play-purchase function and the 7 products are set up
};
