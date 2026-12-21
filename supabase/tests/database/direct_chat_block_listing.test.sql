-- Phase 4.1: GET /api/direct-chat/blocks reads public.user_blocks with the caller's own token.
-- Verifies the existing policy and grants (no schema change): a user sees only blocks they made,
-- never blocks made by others (including blocks of themselves), and cannot write the table directly.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000','99400000-0000-4000-8000-000000000001','authenticated','authenticated','block-list-a@example.test','',now(),'{}','{}',now(),now()),
  ('00000000-0000-0000-0000-000000000000','99400000-0000-4000-8000-000000000002','authenticated','authenticated','block-list-b@example.test','',now(),'{}','{}',now(),now()),
  ('00000000-0000-0000-0000-000000000000','99400000-0000-4000-8000-000000000003','authenticated','authenticated','block-list-c@example.test','',now(),'{}','{}',now(),now());

-- Fixture rows as the table owner: A blocks B; C blocks A; C blocks B.
insert into public.user_blocks (blocker_id, blocked_id) values
  ('99400000-0000-4000-8000-000000000001','99400000-0000-4000-8000-000000000002'),
  ('99400000-0000-4000-8000-000000000003','99400000-0000-4000-8000-000000000001'),
  ('99400000-0000-4000-8000-000000000003','99400000-0000-4000-8000-000000000002');

-- As A (the query the API runs, plus an unfiltered read).
set local request.jwt.claim.sub='99400000-0000-4000-8000-000000000001';
set local request.jwt.claim.role='authenticated';
set local role authenticated;
select results_eq(
  $$select blocked_id from public.user_blocks where blocker_id = '99400000-0000-4000-8000-000000000001' order by created_at desc$$,
  $$values ('99400000-0000-4000-8000-000000000002'::uuid)$$,
  'A lists the block A made');
select is((select count(*)::integer from public.user_blocks), 1, 'A sees no other rows without a filter');
select is((select count(*)::integer from public.user_blocks where blocked_id = '99400000-0000-4000-8000-000000000001'), 0,
  'A cannot learn that C blocked A');
select is((select count(*)::integer from public.user_blocks where blocker_id = '99400000-0000-4000-8000-000000000003'), 0,
  'A cannot read C''s blocks by filtering on C');
select throws_ok(
  $$insert into public.user_blocks (blocker_id, blocked_id) values ('99400000-0000-4000-8000-000000000001','99400000-0000-4000-8000-000000000003')$$,
  '42501', null, 'direct inserts are refused (blocking goes through the RPC)');
select throws_ok(
  $$delete from public.user_blocks where blocker_id = '99400000-0000-4000-8000-000000000003'$$,
  '42501', null, 'direct deletes are refused');

-- As B: blocked by A and C, made no blocks.
set local request.jwt.claim.sub='99400000-0000-4000-8000-000000000002';
select is((select count(*)::integer from public.user_blocks), 0, 'B, who blocked nobody, sees an empty list');

-- As anon: nothing.
reset role;
set local role anon;
select throws_ok($$select count(*) from public.user_blocks$$, '42501', null, 'anonymous callers cannot read blocks');

-- Block and unblock through the existing RPCs stay in sync with the list.
reset role;
set local request.jwt.claim.sub='99400000-0000-4000-8000-000000000002';
set local role authenticated;
select public.block_direct_chat_user('99400000-0000-4000-8000-000000000003');
select is((select count(*)::integer from public.user_blocks), 1, 'B sees the block just made');
select public.unblock_direct_chat_user('99400000-0000-4000-8000-000000000003');
select is((select count(*)::integer from public.user_blocks), 0, 'and no longer after unblocking');

select * from finish();
rollback;
