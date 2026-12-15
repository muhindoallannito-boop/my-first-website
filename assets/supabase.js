// Supabase connection for A Youth's Thoughts

const SUPABASE_URL = "https://bibgwuztgeubpqilecng.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_nj0qMolMM3rawVg-SlLiNQ_EF79JciW";

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);