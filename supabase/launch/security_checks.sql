-- Read-only checks. Safe to run any time. Each block says what you should see.

-- CHECK 1: Row Level Security must be ON for every table (all rows must say true)
select tablename, rowsecurity as rls_on
from pg_tables where schemaname = 'public' order by tablename;

-- CHECK 2: What can a logged-OUT visitor (anon) do directly? Expect ONLY cafes and offers, SELECT only.
select table_name, string_agg(privilege_type, ', ' order by privilege_type) as anon_can
from information_schema.role_table_grants
where grantee = 'anon' and table_schema = 'public'
group by table_name order by table_name;

-- CHECK 3: Which functions can a logged-out visitor run? Expect exactly these 7:
-- delete_my_membership, get_my_card, recover_card, register_member,
-- remove_push_token, save_push_token, set_marketing_consent
select p.proname as anon_can_run
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
order by 1;

-- CHECK 4: Can a logged-in person read the secret key hashes? Expect false.
select has_column_privilege('authenticated', 'public.memberships', 'access_token_hash', 'select') as can_read_secret_hashes;

-- CHECK 5: Tables with NO policies are locked to everyone on the website (expected: these 3)
select c.relname as locked_table
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)
order by 1;
