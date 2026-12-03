begin;

alter table public.recipe_steps add column image_path text;

create or replace function public.publish_recipe(recipe_id uuid, payload jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
    author uuid := auth.uid();
    recipe_key text := recipe_id::text;
    ingredient_list jsonb := payload->'ingredients';
    step_list jsonb := payload->'steps';
    recipe_filters jsonb := payload->'filters';
    object_path text := author::text || '/' || recipe_key;
    inserted_id text;
begin
    if author is null then
        raise exception 'Authentication required' using errcode = '42501';
    end if;
    if recipe_key is null then
        raise exception 'Recipe ID is required' using errcode = '22023';
    end if;

    if exists (select 1 from public.recipes r where r.id = recipe_key and r.author_id = author) then
        return recipe_key;
    end if;

    if jsonb_typeof(ingredient_list) is distinct from 'array'
        or jsonb_typeof(step_list) is distinct from 'array'
        or jsonb_typeof(recipe_filters) is distinct from 'object'
        or jsonb_typeof(payload->'displayTags') is distinct from 'array' then
        raise exception 'Invalid recipe structure' using errcode = '22023';
    end if;
    if jsonb_array_length(ingredient_list) not between 3 and 60
        or jsonb_array_length(step_list) not between 3 and 40
        or jsonb_array_length(payload->'displayTags') not between 1 and 20
        or exists (
            select 1 from jsonb_each(recipe_filters) as category
            where category.key not in ('mealType', 'occasions', 'health', 'cuisine', 'taste')
                or jsonb_typeof(category.value) <> 'array'
        ) then
        raise exception 'Invalid ingredients, steps, or tags' using errcode = '22023';
    end if;

    if not exists (select 1 from storage.objects where bucket_id = 'cookify-images' and name = object_path) then
        raise exception 'Upload the recipe cover first' using errcode = '22023';
    end if;

    if exists (
        select 1
        from jsonb_array_elements(step_list) as step(item)
        where item->>'imagePath' is not null
            and (
                item->>'imagePath' !~ ('^' || object_path || '/steps/[0-9a-f]{64}$')
                or not exists (
                    select 1 from storage.objects as photo
                    where photo.bucket_id = 'cookify-images' and photo.name = item->>'imagePath'
                )
            )
    ) then
        raise exception 'Upload the recipe step images first' using errcode = '22023';
    end if;

    insert into public.recipes (
        id, author_id, title, description, cover_path, calories, protein, fat, carbs,
        cook_minutes, display_tags, filters, fingerprint
    ) values (
        recipe_key, author, btrim(payload->>'title'), btrim(payload->>'description'), object_path,
        (payload->>'calories')::numeric, (payload->>'protein')::numeric,
        (payload->>'fat')::numeric, (payload->>'carbs')::numeric, (payload->>'cookTime')::integer,
        array(select jsonb_array_elements_text(payload->'displayTags')), recipe_filters,
        public.recipe_fingerprint(payload->>'title', ingredient_list, recipe_filters)
    )
    on conflict (id) do nothing returning id into inserted_id;

    if inserted_id is null then
        if exists (select 1 from public.recipes r where r.id = recipe_key and r.author_id = author) then
            return recipe_key;
        end if;
        raise exception 'Recipe ID is already in use' using errcode = '42501';
    end if;

    insert into public.recipe_ingredients (recipe_id, position, name, amount, unit)
    select recipe_key, position, btrim(item->>'name'), nullif(btrim(item->>'amount'), ''), nullif(btrim(item->>'unit'), '')
    from jsonb_array_elements(ingredient_list) with ordinality as ingredient(item, position);

    insert into public.recipe_steps (recipe_id, position, instruction, timer_seconds, tip, warning, image_path)
    select recipe_key, position, btrim(item->>'text'), (item->>'timerSeconds')::integer,
        nullif(btrim(item->>'tip'), ''), nullif(btrim(item->>'warning'), ''), item->>'imagePath'
    from jsonb_array_elements(step_list) with ordinality as step(item, position);

    return recipe_key;
end;
$$;

commit;
