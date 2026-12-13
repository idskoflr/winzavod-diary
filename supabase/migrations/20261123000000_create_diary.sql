begin;

create table public.visits (
    id uuid primary key,
    user_id uuid not null references auth.users (id) on delete cascade,
    date date not null check (isfinite(date)),
    created_at timestamptz not null default now()
);

create index visits_owner_order_idx on public.visits (user_id, created_at, id);

create table public.exhibition_entries (
    id uuid primary key,
    visit_id uuid not null references public.visits (id) on delete cascade,
    position bigint not null check (position > 0),
    title text not null check (title ~ '[^[:space:]]'),
    gallery text not null check (gallery ~ '[^[:space:]]'),
    curators text not null default '',
    concept text not null default '',
    work text not null default '',
    association text not null default '',
    unique (visit_id, position)
);

alter table public.visits enable row level security;
alter table public.exhibition_entries enable row level security;

revoke all on table public.visits, public.exhibition_entries
    from public, anon, authenticated;
grant select on table public.visits, public.exhibition_entries to authenticated;

create policy visits_select_own on public.visits
    for select to authenticated
    using (user_id = (select auth.uid()));

create policy exhibition_entries_select_own on public.exhibition_entries
    for select to authenticated
    using (
        exists (
            select 1 from public.visits as visit
            where visit.id = exhibition_entries.visit_id
              and visit.user_id = (select auth.uid())
        )
    );

-- A date creates a new visit if needed. Pass null to add to an existing visit.
-- Reuse the same UUIDs when retrying the same request.
create function public.save_exhibition_entry(
    p_visit_id uuid,
    p_entry_id uuid,
    p_visit_date date,
    p_title text,
    p_gallery text,
    p_curators text default '',
    p_concept text default '',
    p_work text default '',
    p_association text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    caller_id uuid := auth.uid();
    next_position bigint;
begin
    if caller_id is null then
        raise exception 'Authentication required' using errcode = '42501';
    end if;

    if p_visit_date is not null then
        insert into public.visits (id, user_id, date)
        values (p_visit_id, caller_id, p_visit_date)
        on conflict (id) do nothing;
    end if;

    -- Both write functions lock the parent before touching its entries.
    perform 1 from public.visits
    where id = p_visit_id and user_id = caller_id
      and (p_visit_date is null or date = p_visit_date)
    for update;
    if not found then
        raise exception 'Visit unavailable' using errcode = '42501';
    end if;

    if exists (
        select 1 from public.exhibition_entries
        where id = p_entry_id and visit_id = p_visit_id
          and title = p_title and gallery = p_gallery
          and curators = p_curators and concept = p_concept
          and work = p_work and association = p_association
    ) then
        return p_entry_id;
    end if;

    select coalesce(max(position), 0) + 1 into next_position
    from public.exhibition_entries where visit_id = p_visit_id;

    insert into public.exhibition_entries (
        id, visit_id, position, title, gallery, curators, concept, work, association
    ) values (
        p_entry_id, p_visit_id, next_position, p_title, p_gallery,
        p_curators, p_concept, p_work, p_association
    );
    return p_entry_id;
end;
$$;

-- Returns true if the operation removed the visit along with its last entry.
create function public.delete_exhibition_entry(p_visit_id uuid, p_entry_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
    caller_id uuid := auth.uid();
begin
    if caller_id is null then
        raise exception 'Authentication required' using errcode = '42501';
    end if;

    perform 1 from public.visits
    where id = p_visit_id and user_id = caller_id
    for update;
    if not found then
        raise exception 'Visit unavailable' using errcode = '42501';
    end if;

    delete from public.exhibition_entries
    where id = p_entry_id and visit_id = p_visit_id;
    if not found then
        raise exception 'Entry unavailable' using errcode = 'P0002';
    end if;

    if not exists (
        select 1 from public.exhibition_entries where visit_id = p_visit_id
    ) then
        delete from public.visits where id = p_visit_id;
        return true;
    end if;

    return false;
end;
$$;

revoke all on function public.save_exhibition_entry(uuid, uuid, date, text, text, text, text, text, text)
    from public, anon, authenticated;
revoke all on function public.delete_exhibition_entry(uuid, uuid)
    from public, anon, authenticated;
grant execute on function public.save_exhibition_entry(uuid, uuid, date, text, text, text, text, text, text)
    to authenticated;
grant execute on function public.delete_exhibition_entry(uuid, uuid)
    to authenticated;

commit;
