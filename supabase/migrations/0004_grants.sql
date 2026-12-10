-- Supabase projects created since mid-2026 no longer grant table access to the API roles automatically
-- (error 42501 "permission denied"). Signed-in users get table access here; Row Level Security still
-- limits every row to its owner. The anon role (not signed in) gets nothing.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
