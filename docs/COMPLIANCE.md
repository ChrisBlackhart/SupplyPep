# SupplyPep — Product & Regulatory Gate (Phase 0)

**Status: research-grade, not legal advice.** Findings below were compiled from primary sources
(statutes, CFR, processor policy pages) in Aug 2026 by AI research agents. Before checkout is
activated for any product: verify each item marked ⚖️ with a licensed attorney, and re-read every
cited source yourself. Do not make legal determinations from product marketing language.

## 1. What the products legally are (as researched)

- Pen needles, hypodermic needles, piston syringes, and pen injectors are **FDA Class II medical
  devices** (21 CFR 880.5570, 880.5860; pen injectors under 880.5860/880.6920 product codes
  NSC/KZH). They are commonly sold **over the counter** — a needle/syringe is not inherently
  Rx-only. ⚖️ **Per-SKU check required:** if any specific SKU's 510(k)/labeling is "Rx only,"
  selling it DTC without a practitioner order is misbranding (21 CFR 801.109). Obtain each
  supplier's labeling and confirm OTC status per SKU.
- **Retailer exemption:** a retail establishment selling to the ultimate user is exempt from FDA
  establishment registration (21 CFR 807.65(e)), including own-name "distributed by" labeling.
  Two things break it: ⚖️ (a) true repackaging/relabeling (21 CFR 807.20(a)(3)) — relevant to
  **curated packs** if we open sterile packaging or re-kit beyond bundling sealed retail units;
  keep packs = sealed original units boxed together with an insert; (b) **importing directly**
  from an overseas manufacturer makes SupplyPep an initial importer with registration duties
  (21 CFR 807.20(a)(5)). Buy from US distributors, or get counsel first.
- Sterile empty 3 mL cartridges are the least-mapped SKU (the 880.5860 device type covers pen
  syringes "not including the cartridge itself"). ⚖️ Needs its own determination.
- Michigan home state: favorable. Syringes are not enumerated drug paraphernalia
  (MCL 333.7451); the sale offense requires knowledge of illicit intended use (MCL 333.7453).
- Federal paraphernalia law (21 U.S.C. § 863) turns on *marketing evidence* — how we sell matters
  as much as what we sell. See §3.

## 2. State shipping restrictions — LAUNCH BLOCKER

Several states channel needle/syringe sales through pharmacies or licensure. Research verified at
minimum (⚖️ counsel must confirm the full 50-state matrix before launch):

| State | Finding (verified statute) |
|---|---|
| CA | Nonresident sellers need a Board of Pharmacy license to ship needles/syringes into the state (B&P Code §§ 4141, 4149). **Block.** |
| NY | Non-prescription furnishing limited to pharmacies/facilities/practitioners; 18+ (PHL § 3381). **Block.** |
| DE | Pharmacist channel, 18+, ID (16 Del. C. § 4762). **Block.** |
| NJ | Pharmacy channel, conditions (2C:36-6.2). **Block.** |
| IL | Restrictions under 720 ILCS 635. **Block.** |
| Unverified list | CT, ME, MN, NH, MA, PA, RI, VA, MD, NV, some FL counties named in secondary sources — ⚖️ verify each against primary law. |

Implementation (already in schema): `product_restrictions.blocked_states` per affected SKU
(needles, syringes, possibly pens/cartridges per counsel), enforced centrally at the checkout
destination-validation step with a clear customer-facing message. Curated packs inherit the union
of their components' restrictions. `compliance_snapshot` on the order records the rules version
that passed. Restrictions are data — never scattered per-component `if` statements.
Also ⚖️ confirm carrier policies (USPS/UPS/FedEx) for sharps/needles shipments and any
packaging/labeling requirements.

## 3. Copy rules — the "never say" list

FDA intended-use doctrine (21 CFR 801.4) and 2026 FDA warning letters to peptide sellers treated
"research use only" disclaimers as ineffective and co-marketing of syringes with peptides as
evidence of intended drug use. Processor risk models pattern-match the same signals. Therefore:

**Never, anywhere on the site, in ads, emails, or metadata:**
- Any drug, peptide, hormone, GLP-1, compound, or substance name; any pairing of supplies with
  substances ("perfect for reconstituting…").
- Dosing, injection technique for any substance, therapeutic/medical claims, "treat/cure/manage."
- "Research use only" as a legal shield; RUO is an IVD labeling convention, not a safe harbor.
- Fake reviews, fake labs, fake certifications, invented testing results.

**Do state, prominently:** SupplyPep sells hardware and consumable supplies only; it does not
sell, and its products are not offered for use with, any drug, peptide, or other substance.

## 4. De-branding decision (OWNER DECISION — open)

Research assessed the current identity — "supplypep.com" (reads as *peptide*), sitewide
"research" framing ("research pens", "Your trusted research partner", "RESEARCH SUPPLIES,
SIMPLIFIED"), injector-pen+needle kits, a public "Certificate of Analysis" page — as the single
largest processor-termination trigger, estimated to move 24-month freeze probability from roughly
25–35% to 10–15% if neutralized. Options, in increasing strength:

1. Copy-only pass (do regardless): "research pens" → "reusable injector pens"; slogan →
   e.g. "Your trusted lab supply partner"; "COA" → "Sterility & Lot Documentation" with
   `test_facility` naming; add the §3 disclaimer sitewide.
2. Rename the lookup page + metaobject vocabulary away from COA terminology (schema already uses
   neutral names).
3. Domain change (strongest, most disruptive; owner call — costs SEO continuity).

The rebuild retypes every string anyway — the copy pass is nearly free *now* and expensive later.

## 5. Processor underwriting posture

- Describe the business honestly and precisely: "Retail supplier of over-the-counter medical
  hardware and consumables — reusable injector pen devices, empty sterile cartridges, filling
  syringes, pen needles, alcohol prep pads. No drugs, peptides, or consumable substances sold."
  MCC 5047 (medical/dental/lab supplies). Real legal entity + matching business bank account.
- Published Refund/Returns, Terms, Shipping, Privacy policies with a real US address are an
  underwriting prerequisite (only Privacy exists today).
- Approval standard: application approved **and one live charge settled to payout**. "Account
  created" means nothing. Keep a second processor account warm with occasional real volume.
- If approved *with conditions* (rolling reserve, remove-the-COA-page requests): stop and
  re-price the project before proceeding.

## 6. Other site obligations

- CAN-SPAM for the newsletter (working unsubscribe, physical address in footer of marketing mail).
- Privacy: CCPA/CPRA thresholds almost certainly not met at this size ⚖️, but honor
  access/deletion requests as policy anyway; cookie consent only if/when non-essential trackers
  are added (prefer none).
- ADA/accessibility: keep the theme's existing accessibility posture (semantic HTML, focus
  management, contrast) — e-commerce is a litigation magnet.
- ⚖️ Business items for counsel/agent, pre-launch: entity type (LLC), product liability
  insurance, sales tax registration confirmation (MI), age-verification requirements if any
  state's rule demands it for permitted shipments (schema has `requires_age_ack`).

## 7. Catalog review checklist (run per product before checkout activation)

1. What is this product legally (device class, OTC vs Rx-only, per its actual labeling)?
2. Lawful for a non-pharmacy MI retailer to sell DTC? To which states? (blocked_states set?)
3. Carrier restrictions/packaging requirements?
4. Processor policy fit (screenshot the policy page into the product's notes)?
5. Age/ID requirements anywhere we ship?
6. Any license required (state or federal)? Importer status implicated?
7. Copy audit: does the listing violate §3? Does any image show substances/vials?
8. `product_restrictions` row created, `notes` cites the basis, `rules_version` bumped.
