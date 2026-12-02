-- Residents and guards are created by a manager, who needs to see their
-- email (to tell them how to log in) without needing admin access to the
-- auth schema. Keeping a copy of the email on the profile is the simplest
-- way to do that.
alter table public.profiles add column email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id;

alter table public.profiles alter column email set not null;

create index profiles_email_idx on public.profiles (email);

-- Managers can edit a resident's or guard's name, phone and house within
-- their own estate (adding and removing accounts goes through a separate,
-- privileged server action instead, since that needs to create or delete
-- the matching login).
create policy "managers update estate profiles"
  on public.profiles for update
  using (estate_id = private.current_estate_id() and private.current_role() = 'manager')
  with check (estate_id = private.current_estate_id());
