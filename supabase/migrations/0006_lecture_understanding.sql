-- How well a lecture (its slides) is understood; null = not rated yet.
alter table public.lectures add column if not exists understanding text
  check (understanding in ('nicht_verstanden','teilweise','verstanden'));
