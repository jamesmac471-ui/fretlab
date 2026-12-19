// Supabase project for cloud sync.
// The anon key is meant to be public: it can only do what the database's Row Level Security allows
// (each signed-in user can read and write only their own row; see supabase/schema.sql).
// Never put the service_role key here.

export const SUPABASE_URL = 'https://qxfkmegghhesuyuunblq.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_FhOKeIjfSpEi0I0pa3fb5g_NIjl8JXg';
