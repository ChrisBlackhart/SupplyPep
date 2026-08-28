# SupplyPep — Database Schema (proposed, Phase 0)

Supabase Postgres. Conventions: PKs `uuid default gen_random_uuid()`; timestamps `timestamptz
default now()`; **all money is `integer` cents**; public handles/slugs are `citext`; enums over
free-text status strings. Extensions: `citext`, `pgcrypto`, `pg_cron` (reservation sweeper).
This is the Phase 0 proposal — refine in migrations, do not treat as frozen. RLS policy detail
lives in docs/SECURITY.md (default: deny; anon may read published catalog/content only; all
writes go through server code).

## 1. Catalog

```sql
create type product_status as enum ('draft','active','archived');
create type product_kind   as enum ('supply','pack');

create table products (
  id            uuid primary key default gen_random_uuid(),
  slug          citext not null unique,          -- MUST equal the Shopify handle (URL continuity)
  name          text not null,
  kind          product_kind not null default 'supply',
  description   text,                            -- rendered HTML/MD
  short_description text,
  status        product_status not null default 'draft',
  seo_title     text,
  seo_description text,
  sort_order    int not null default 0,
  legacy_shopify_gid text unique,                -- idempotent re-seeding
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table product_variants (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references products(id) on delete cascade,
  sku           citext unique,                   -- REQUIRED before launch (all null in Shopify today)
  name          text not null default 'Default',
  option_values jsonb,                           -- {"Size":"10-pack"} — 13 SKUs don't justify 3 tables
  price_cents   integer not null check (price_cents >= 0),
  compare_at_cents integer check (compare_at_cents > price_cents),
  weight_grams  integer not null default 0,      -- launch gate: > 0 on every active variant
  length_mm     integer, width_mm integer, height_mm integer,
  active        boolean not null default true,
  position      int not null default 0,
  legacy_shopify_gid text unique,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  variant_id  uuid references product_variants(id) on delete set null,
  storage_path text not null,                    -- Supabase Storage key
  alt         text,
  position    int not null default 0
);

-- Key/value spec rows replace Shopify metafields custom.specifications / compatibility /
-- fill_volume_ml / units_per_pack. pack_contents lives here too (kind='pack' products).
create table product_specs (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  group_name  text not null default 'specs',     -- 'specs' | 'compatibility' | 'pack_contents' | 'comparison'
  label       text not null,
  value       text not null,
  position    int not null default 0
);
```

## 2. Collections (spec's "categories" — name kept for URL continuity, AD-13)

```sql
create type collection_kind as enum ('manual','rule');

create table collections (
  id        uuid primary key default gen_random_uuid(),
  handle    citext not null unique,              -- pens, sterile-cartridges, filling-supplies,
                                                 -- research-essentials, curated-packs, bundle-eligible…
  title     text not null,
  body      text,
  kind      collection_kind not null default 'manual',
  rule      jsonb,                               -- {"disjunctive":false,"conditions":[{"field":"tag","eq":"bundle-eligible"}]}
  is_system boolean not null default false,      -- bundle-eligible etc.: excluded from nav/sitemap
  image_path text,
  seo_title text, seo_description text
);

create table collection_products (
  collection_id uuid not null references collections(id) on delete cascade,
  product_id    uuid not null references products(id) on delete cascade,
  position      int not null default 0,
  primary key (collection_id, product_id)
);
-- Rule-based membership is materialized into collection_products by a server job on product
-- write (13–40 SKUs: recompute-all is cheap and always correct).

create table product_tags (
  product_id uuid not null references products(id) on delete cascade,
  tag        citext not null,
  primary key (product_id, tag)
);
```

## 3. BYOB configuration

```sql
create table bundle_configs (
  id            uuid primary key default gen_random_uuid(),
  slug          citext not null unique default 'build-a-bundle',
  display_name  text not null default 'Custom Research Bundle',   -- cart group label
  discount_type text not null default 'percent' check (discount_type in ('none','percent','fixed')),
  discount_value integer not null default 15,    -- percent, or cents when fixed
  active        boolean not null default true
);

create table bundle_steps (
  id             uuid primary key default gen_random_uuid(),
  bundle_config_id uuid not null references bundle_configs(id) on delete cascade,
  step_number    int not null,
  label          text not null,                  -- "Choose your first item"
  collection_id  uuid not null references collections(id),
  unique (bundle_config_id, step_number)
);
```
The discount itself is computed by ONE shared server function (docs/COMMERCE_FLOW.md §3) — the
same code renders the builder estimate and prices the order. The client never supplies a discount.

## 4. COA / batch records

```sql
create type coa_status as enum ('pass','pending','fail','withdrawn');

create table coa_batches (
  id             uuid primary key default gen_random_uuid(),
  batch_number   citext not null unique,         -- QR-stable public id; IMMUTABLE once published
  product_id     uuid not null references products(id) on delete restrict,
  product_name   text not null,                  -- deliberate denormalization: historical record
  test_facility  text,                           -- neutral name (see COMPLIANCE de-branding)
  test_date      date,
  status         coa_status not null default 'pending',
  summary        text,
  document_path  text,                           -- private bucket key (PDF); served via signed-URL proxy
  published      boolean not null default false,
  is_current     boolean not null default false,
  archived       boolean not null default false,
  published_at   timestamptz,
  created_at     timestamptz not null default now()
);
create unique index one_current_batch_per_product
  on coa_batches (product_id) where is_current and not archived;
-- trigger: reject UPDATE of batch_number when published_at is not null
```
Public URL: `/batch/[batch_number]` (permanent). 301 from the legacy
`/pages/batch-coa-lookup?batch=ID` shape so printed QR codes keep resolving.

## 5. Cart

```sql
create table carts (
  id          uuid primary key default gen_random_uuid(),
  token       text not null unique default encode(gen_random_bytes(24),'hex'), -- httpOnly signed cookie value
  email       citext,
  status      text not null default 'open' check (status in ('open','converted','abandoned')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '30 days'
);

create table cart_items (
  id          uuid primary key default gen_random_uuid(),
  cart_id     uuid not null references carts(id) on delete cascade,
  variant_id  uuid not null references product_variants(id),
  quantity    int not null check (quantity > 0),
  bundle_id   text,                              -- 'SP-…' groups the 3 BYOB lines; removal deletes the group
  bundle_step int,
  added_at    timestamptz not null default now(),
  unique (cart_id, variant_id, bundle_id)        -- same variant may appear standalone AND in a bundle
);
create index on cart_items (cart_id);
```
No price columns on cart rows — price is always read from `product_variants` at render/checkout.

## 6. Customers & addresses (guest-first)

```sql
create table customers (
  id          uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,  -- null for guests; linkable later
  email       citext not null unique,
  first_name  text, last_name text, phone text,
  accepts_marketing boolean not null default false,
  created_at  timestamptz not null default now()
);

create table addresses (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete cascade,
  name        text, company text,
  line1       text not null, line2 text,
  city        text not null, state char(2) not null, postal_code text not null,
  country     char(2) not null default 'US',
  phone       text
);
```

## 7. Orders, payments, refunds (immutable snapshots)

```sql
create type order_status as enum
  ('draft','pending_payment','paid','payment_failed','processing',
   'shipped','delivered','cancelled','refunded','partially_refunded');

create table orders (
  id            uuid primary key default gen_random_uuid(),
  order_number  bigint generated always as identity (start with 1002) unique,  -- #1001 exists on Shopify
  status        order_status not null default 'draft',
  customer_id   uuid references customers(id) on delete set null,
  email         citext not null,                 -- snapshot; survives customer deletion
  -- Snapshots (server-computed; never client-supplied):
  subtotal_cents integer not null,
  discount_cents integer not null default 0,
  discount_label text,
  shipping_cents integer not null default 0,
  shipping_method text,
  tax_cents      integer not null default 0,
  tax_rate_snapshot jsonb,                       -- {"state":"MI","rate":0.06}
  total_cents    integer not null,
  shipping_address jsonb not null,               -- frozen copy, not a FK
  billing_address  jsonb,
  cart_id        uuid references carts(id),
  payment_provider text,                         -- 'mock' | 'stripe' | …
  provider_payment_id text,                      -- intent/charge id
  compliance_snapshot jsonb,                     -- restriction checks passed at purchase (state, rules version)
  placed_at      timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references orders(id) on delete cascade,
  variant_id    uuid references product_variants(id) on delete set null,
  -- full purchase-time snapshot:
  sku           text, product_name text not null, variant_name text,
  quantity      int not null check (quantity > 0),
  unit_price_cents integer not null,
  discount_cents integer not null default 0,
  tax_cents     integer not null default 0,
  weight_grams  integer,
  bundle_id     text, bundle_step int, bundle_name text
);

create table order_status_history (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  from_status order_status, to_status order_status not null,
  note       text, actor text not null default 'system',   -- 'system' | 'webhook:<provider>' | admin email
  created_at timestamptz not null default now()
);

create table payments (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id),
  provider    text not null,
  provider_payment_id text not null,
  amount_cents integer not null,
  status      text not null check (status in ('pending','succeeded','failed','cancelled')),
  raw         jsonb,                             -- provider payload, secrets stripped
  created_at  timestamptz not null default now(),
  unique (provider, provider_payment_id)
);

create table refunds (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id),
  payment_id  uuid references payments(id),
  amount_cents integer not null check (amount_cents > 0),
  reason      text,
  provider_refund_id text unique,
  restock     boolean not null default true,
  created_at  timestamptz not null default now()
);

create table payment_webhook_events (
  id           uuid primary key default gen_random_uuid(),
  provider     text not null,
  event_id     text not null,                    -- provider's id — the idempotency key
  event_type   text not null,
  payload      jsonb not null,
  processed_at timestamptz,
  error        text,
  received_at  timestamptz not null default now(),
  unique (provider, event_id)                    -- duplicate delivery = insert conflict = no-op
);
```

## 8. Fulfillment

```sql
create table shipments (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id),
  provider     text,                             -- 'manual' | 'easypost' | 'shippo'
  service      text, carrier text,
  label_url    text, tracking_number text, tracking_url text,
  cost_cents   integer,
  status       text not null default 'created'
               check (status in ('created','purchased','in_transit','delivered','exception','voided')),
  created_at   timestamptz not null default now()
);

create table shipment_items (
  shipment_id  uuid not null references shipments(id) on delete cascade,
  order_item_id uuid not null references order_items(id),
  quantity     int not null check (quantity > 0),
  primary key (shipment_id, order_item_id)
);
```

## 9. Inventory (levels + ledger + reservations)

```sql
create table inventory (
  variant_id  uuid primary key references product_variants(id) on delete cascade,
  on_hand     integer not null default 0 check (on_hand >= 0),
  reserved    integer not null default 0 check (reserved >= 0),
  low_stock_threshold integer not null default 3,
  updated_at  timestamptz not null default now(),
  constraint reserved_le_on_hand check (reserved <= on_hand)
);
-- available = on_hand - reserved (view: inventory_available)

create type movement_reason as enum
  ('initial_stock','order','restock','refund','return','damaged','manual_adjustment','reservation_release');

create table inventory_movements (          -- APPEND-ONLY; no update/delete grants
  id          uuid primary key default gen_random_uuid(),
  variant_id  uuid not null references product_variants(id),
  delta       integer not null check (delta <> 0),
  reason      movement_reason not null,
  order_id    uuid references orders(id),
  actor       text not null default 'system',
  note        text,
  created_at  timestamptz not null default now()
);

create table inventory_reservations (
  id          uuid primary key default gen_random_uuid(),
  variant_id  uuid not null references product_variants(id),
  order_id    uuid not null references orders(id),
  quantity    int not null check (quantity > 0),
  expires_at  timestamptz not null,              -- ~30 min
  released    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on inventory_reservations (expires_at) where not released;
```
Nightly reconciliation: `on_hand` must equal `sum(inventory_movements.delta)` per variant; a
mismatch alerts — it is the earliest signal of an order-path bug.

## 10. Compliance, discounts, content, ops

```sql
create table product_restrictions (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references products(id) on delete cascade,
  blocked_states text[] not null default '{}',   -- e.g. {CA,NY,NJ,DE,IL,…} for needle/syringe SKUs
  allowed_states text[],                         -- null = all except blocked
  checkout_disabled boolean not null default false,
  requires_age_ack  boolean not null default false,
  rules_version  int not null default 1,
  notes          text                            -- admin-facing legal basis / counsel reference
);

create table discounts (
  id         uuid primary key default gen_random_uuid(),
  code       citext unique,                      -- null = automatic
  kind       text not null check (kind in ('automatic_bundle','code_percent','code_fixed')),
  value      integer not null,
  min_quantity int,
  collection_id uuid references collections(id),
  active     boolean not null default true,
  starts_at  timestamptz, ends_at timestamptz
);

create table pages (                             -- optional; V1 policies/About/FAQ live in content/ MDX
  id uuid primary key default gen_random_uuid(),
  slug citext not null unique, title text not null, body text, published boolean default false
);

create table menus (
  id uuid primary key default gen_random_uuid(),
  handle citext not null unique, items jsonb not null   -- [{label, href, children:[…]}]
);

create table related_products (                  -- replaces Shopify's ML recommendations
  product_id uuid references products(id) on delete cascade,
  related_id uuid references products(id) on delete cascade,
  position int not null default 0,
  primary key (product_id, related_id)
);

create table app_events (                        -- ops audit log: checkout, webhook, email, label events
  id uuid primary key default gen_random_uuid(),
  scope text not null,                           -- 'checkout'|'webhook'|'email'|'inventory'|'shipping'|'admin'
  level text not null default 'info' check (level in ('info','warn','error')),
  order_id uuid, message text not null, data jsonb,
  created_at timestamptz not null default now()
);

create table admins (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  email citext not null unique,
  role text not null default 'owner' check (role in ('owner','staff'))
);
```

## 11. Index summary (beyond PKs/uniques above)

- `products (status)`, `product_variants (product_id)`, `product_images (product_id, position)`
- `cart_items (cart_id)`, `carts (expires_at) where status='open'`
- `orders (status)`, `orders (email)`, `orders (created_at desc)`, `order_items (order_id)`
- `coa_batches (product_id)`, `app_events (order_id)`, `app_events (created_at desc)`
- FTS: generated `tsvector` on `products(name, description)` + GIN index (predictive search);
  `pg_trgm` typo tolerance deferred.
