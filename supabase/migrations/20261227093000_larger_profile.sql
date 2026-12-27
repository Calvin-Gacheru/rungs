-- Routines, goals and body measurements live in the profile, so give it years of room.
alter table public.profiles drop constraint profiles_size, add constraint profiles_size check (pg_column_size(data) < 500000);
