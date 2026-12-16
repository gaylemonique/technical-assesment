-- A colour palette per user, on top of light/dark. 'mono' is the original
-- black-and-white look; the others swap the accent colour (see globals.css).
create type public.app_palette as enum ('mono', 'ocean', 'teal', 'forest', 'plum', 'pink', 'ember');

alter table public.user_settings
  add column palette public.app_palette not null default 'mono';
