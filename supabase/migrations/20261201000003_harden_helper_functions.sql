-- Move the RLS helper functions out of the public schema so they are no
-- longer auto-exposed as callable REST endpoints. They keep working inside
-- RLS policies either way, since Postgres resolves them by reference, not
-- through the REST API.
create schema if not exists private;

alter function public.current_estate_id() set schema private;
alter function public.current_role() set schema private;
