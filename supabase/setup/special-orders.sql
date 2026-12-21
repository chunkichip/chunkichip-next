-- Run only in a test Supabase project first. This is additive and does not
-- alter production inventory, catering, checkout, employee or CMS tables.
begin;
create table public.special_orders (
 id uuid primary key,
 version integer not null check(version>0),
 location text not null check(location in ('milford','nashua')),
 kind text not null check(kind in ('custom','catering','holiday')),
 name text not null,email text not null,phone text not null,
 due_at timestamptz not null,quantity integer not null check(quantity between 1 and 100000),
 details text not null,internal_note text not null default '',assigned_to text not null default '',
 total_cents integer check(total_cents between 1 and 10000000),
 status text not null check(status in ('inquiry','quoted','confirmed','production','ready','fulfilled','cancelled')),
 source text not null check(source in ('website','employee')),
 payment_status text not null default 'unpaid' check(payment_status in ('unpaid','creating','pending','paid','review')),
 payment_key text,payment_url text,square_order_id text unique,square_location_id text,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index special_orders_calendar on public.special_orders(location,due_at,id);
create table public.special_order_events (
 id bigint generated always as identity primary key,
 order_id uuid not null references public.special_orders(id),
 request_id uuid not null unique,actor uuid,action text not null,
 input_hash text not null,snapshot jsonb not null,created_at timestamptz not null default now()
);
create index special_order_history on public.special_order_events(order_id,created_at,id);
alter table public.special_orders enable row level security;
alter table public.special_order_events enable row level security;
revoke all on public.special_orders,public.special_order_events from anon,authenticated;
grant select on public.special_orders,public.special_order_events to service_role;
-- A single transaction writes both the revision and audit event. A stale employee
-- screen cannot overwrite another employee's changes. Retried requests replay
-- the saved response; request IDs cannot be reused for different payloads.
create function public.save_special_order(p_order jsonb,p_version integer,p_actor uuid,p_action text,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare old public.special_orders; saved public.special_orders; prior public.special_order_events; digest text;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
 perform pg_advisory_xact_lock(hashtextextended(p_order->>'id',1));
 digest:=md5(jsonb_build_object('order',p_order,'version',p_version,'actor',p_actor,'action',p_action)::text);
 select * into prior from public.special_order_events where request_id=p_request_id;
 if found then
  if prior.input_hash<>digest then raise unique_violation using message='Request ID already used'; end if;
  return prior.snapshot;
 end if;
 select * into old from public.special_orders where id=(p_order->>'id')::uuid for update;
 if (found and old.version<>p_version) or (not found and p_version<>0) then
  raise unique_violation using message='Order revision conflict';
 end if;
 saved:=jsonb_populate_record(null::public.special_orders,
  jsonb_build_object('payment_status','unpaid','internal_note','','assigned_to','') || p_order ||
  jsonb_build_object('version',p_version+1,'created_at',coalesce(old.created_at,now()),'updated_at',now()));
 if p_version=0 then insert into public.special_orders select saved.*;
 else
  update public.special_orders set
   version=saved.version,location=saved.location,kind=saved.kind,name=saved.name,email=saved.email,phone=saved.phone,
   due_at=saved.due_at,quantity=saved.quantity,details=saved.details,internal_note=saved.internal_note,
   assigned_to=saved.assigned_to,total_cents=saved.total_cents,status=saved.status,
   payment_status=saved.payment_status,payment_key=saved.payment_key,payment_url=saved.payment_url,
   square_order_id=saved.square_order_id,square_location_id=saved.square_location_id,updated_at=saved.updated_at
  where id=saved.id;
 end if;
 insert into public.special_order_events(order_id,request_id,actor,action,input_hash,snapshot)
 values(saved.id,p_request_id,p_actor,p_action,digest,to_jsonb(saved));
 return to_jsonb(saved);
end $$;
revoke all on function public.save_special_order(jsonb,integer,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.save_special_order(jsonb,integer,uuid,text,uuid) to service_role;
commit;
