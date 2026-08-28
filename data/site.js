/**
 * Static site configuration for the Phase 1 shell.
 * Navigation becomes DB-driven (menus table) in Phase 2; until then this mirrors
 * the live theme's supplypep-main-menu / footer menus so the layout is honest.
 * Routes that do not exist yet stay listed here but render as plain text until
 * their phase ships — see Header/Footer components.
 */

export const site = {
  name: 'SupplyPep',
  tagline: 'Your trusted research partner.',
  brandDescription:
    'Research supplies, curated setups, and transparent batch documentation—carefully packed in Michigan.',
};

/** Main navigation. `ready: false` = route ships in a later phase. */
export const mainNav = [
  { label: 'Curated Packs', href: '/collections/curated-packs', ready: false },
  { label: 'Build Your Bundle', href: '/pages/build-a-bundle', ready: false },
  { label: 'Shop All', href: '/collections/all', ready: false },
  { label: 'Pens', href: '/collections/pens', ready: false },
  { label: 'Sterile Cartridges', href: '/collections/sterile-cartridges', ready: false },
  { label: 'Filling Supplies', href: '/collections/filling-supplies', ready: false },
  { label: 'Research Essentials', href: '/collections/research-essentials', ready: false },
];

export const footerGroups = [
  {
    heading: 'Shop',
    links: [
      { label: 'Curated Packs', href: '/collections/curated-packs', ready: false },
      { label: 'Build Your Bundle', href: '/pages/build-a-bundle', ready: false },
      { label: 'Shop All', href: '/collections/all', ready: false },
    ],
  },
  {
    heading: 'Support',
    links: [
      { label: 'Contact', href: '/pages/contact', ready: false },
      { label: 'FAQ', href: '/pages/faq', ready: false },
    ],
  },
  {
    heading: 'Transparency',
    links: [{ label: 'Batch Documentation', href: '/pages/batch-coa-lookup', ready: false }],
  },
];
