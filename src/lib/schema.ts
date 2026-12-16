// Databaseskema. Idempotent: køres ved hver opstart af app og importjob.
export const SCHEMA = `
-- EMKA Danmark – databaseskema. Idempotent: kan køres ved hver opstart.

-- Køretøjer fra Motorstyrelsens ugentlige statistikudtræk (kun tekniske data, ingen ejere).
create table if not exists vehicles (
  plate              text primary key,
  kind               text not null,
  make               text not null,
  model              text not null,
  variant            text,
  type_name          text,
  engine_code        text,
  fuel               text,
  kw                 integer,
  ccm                integer,
  model_year         integer,
  first_registration date,
  import_id          bigint not null
);
create index if not exists vehicles_engine_code_idx on vehicles (engine_code);
create index if not exists vehicles_make_model_idx on vehicles (make, model);

create table if not exists dmr_imports (
  id          bigserial primary key,
  source_file text not null,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  records     bigint not null default 0,
  vehicles    bigint not null default 0,
  status      text not null default 'running', -- running | done | failed
  error       text
);

-- Bekræftede koblinger bil → oliekrav. Oprettes af EMKA Danmark i admin, aldrig automatisk.
-- Matcher på motorkode (bedst) eller mærke+model(+variant) med årgangsinterval.
create table if not exists oil_rules (
  id           bigserial primary key,
  make         text not null,
  model        text,
  variant      text,
  engine_code  text,
  fuel         text,
  year_from    integer,
  year_to      integer,
  spec         text not null,            -- f.eks. "VW 504 00"
  product_slug text,                     -- valgfri: den EMKA-olie I anbefaler
  note         text,
  created_by   text not null,
  created_at   timestamptz not null default now()
);
create index if not exists oil_rules_engine_idx on oil_rules (engine_code);
create index if not exists oil_rules_make_model_idx on oil_rules (make, model);

create table if not exists oil_requests (
  id          uuid primary key,
  created_at  timestamptz not null default now(),
  status      text not null default 'new',  -- new | answered | closed
  plate       text,
  make        text,
  model       text,
  year        text,
  fuel        text,
  spec        text,
  name        text not null,
  email       text,
  phone       text,
  message     text,
  vehicle     jsonb,                      -- snapshot af DMR-opslaget på tidspunktet
  answer_rule_id bigint references oil_rules(id),
  answered_at timestamptz
);
create index if not exists oil_requests_status_idx on oil_requests (status, created_at desc);
`;
