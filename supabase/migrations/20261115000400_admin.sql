begin;

create table public.cookify_admins (
    user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.cookify_admins enable row level security;
revoke all on public.cookify_admins from public, anon, authenticated;

create function public.is_cookify_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1 from public.cookify_admins
        where user_id = (select auth.uid())
    );
$$;

revoke all on function public.is_cookify_admin() from public, anon, authenticated;
grant execute on function public.is_cookify_admin() to authenticated;

alter table public.recipes add column is_published boolean not null default true;

alter policy "Read published recipes" on public.recipes using (is_published);
alter policy "Read recipe ingredients" on public.recipe_ingredients
    using (exists (select 1 from public.recipes where id = recipe_ingredients.recipe_id));
alter policy "Read recipe steps" on public.recipe_steps
    using (exists (select 1 from public.recipes where id = recipe_steps.recipe_id));

-- The views use the migration owner's access, with the same admin check for every row.
create view public.admin_recipes with (security_barrier = true) as
select id, title, author_id, created_at, is_published
from public.recipes
where (select public.is_cookify_admin());

create view public.admin_users with (security_barrier = true) as
select u.id, u.email, u.created_at, u.email_confirmed_at, a.user_id is not null as is_admin
from auth.users as u
left join public.cookify_admins as a on a.user_id = u.id
where (select public.is_cookify_admin());

revoke all on public.admin_recipes, public.admin_users from public, anon, authenticated;
grant select on public.admin_recipes, public.admin_users to authenticated;

create function public.set_recipe_publication(recipe_id text, published boolean)
returns public.admin_recipes
language plpgsql
security definer
set search_path = ''
as $$
declare
    updated_recipe public.admin_recipes;
begin
    if not public.is_cookify_admin() then
        raise exception 'Administrator access required' using errcode = '42501';
    end if;
    if published is null then
        raise exception 'Publication status is required' using errcode = '22004';
    end if;

    update public.recipes as r
    set is_published = published
    where r.id = recipe_id
    returning r.id, r.title, r.author_id, r.created_at, r.is_published into updated_recipe;

    if not found then
        raise exception 'Recipe not found' using errcode = 'P0002';
    end if;
    return updated_recipe;
end;
$$;

revoke all on function public.set_recipe_publication(text, boolean) from public, anon, authenticated;
grant execute on function public.set_recipe_publication(text, boolean) to authenticated;

commit;
