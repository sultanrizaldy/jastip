-- Tiny assertion helpers. Each test file runs in its own session and rolls back.
create schema if not exists t;
create or replace function t.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok  - %', msg;
end $$;

-- Asserts that running the statement raises an error (optionally matching SQLSTATE).
create or replace function t.throws(stmt text, msg text, state text default null) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if state is not null and sqlstate <> state then
      raise exception 'FAIL: % (wrong sqlstate %, wanted %: %)', msg, sqlstate, state, sqlerrm;
    end if;
    raise notice 'ok  - % (%)', msg, sqlstate;
    return;
  end;
  raise exception 'FAIL: % (no error raised)', msg;
end $$;

-- Act as a given role / user. Pass null user for anon.
create or replace function t.as_user(role_name text, uid uuid default null) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false);
  execute format('set role %I', role_name);
end $$;
grant usage on schema t to anon, authenticated, service_role;
grant execute on all functions in schema t to anon, authenticated, service_role;
