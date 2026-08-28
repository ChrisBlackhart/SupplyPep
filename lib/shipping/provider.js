/**
 * Shipping provider contract (docs/PROVIDERS.md §2).
 * V1 launch plan is flat rates + manual labels; a label-API adapter
 * (EasyPost/Shippo — chosen in Phase 6) implements this same surface.
 *
 * @typedef {Object} Address
 * @property {string} line1
 * @property {string} [line2]
 * @property {string} city
 * @property {string} state   Two-letter US state
 * @property {string} postalCode
 * @property {string} [country]  Default 'US'
 *
 * @typedef {Object} Parcel
 * @property {number} weightGrams
 * @property {number} [lengthMm]
 * @property {number} [widthMm]
 * @property {number} [heightMm]
 *
 * @typedef {Object} ShippingRate
 * @property {string} rateId
 * @property {string} carrier
 * @property {string} service
 * @property {number} amountCents
 * @property {number} [estDays]
 *
 * @typedef {Object} ShippingProvider
 * @property {string} name
 * @property {(address: Address) => Promise<{valid: boolean, normalized?: Address, messages: string[]}>} validateAddress
 * @property {(input: {toAddress: Address, parcels: Parcel[], subtotalCents: number}) => Promise<ShippingRate[]>} getRates
 * @property {(input: {shipmentId: string, rateId: string}) => Promise<{labelUrl: string, trackingNumber: string, trackingUrl: string, costCents: number}>} purchaseLabel
 * @property {(trackingNumber: string) => Promise<'created'|'in_transit'|'delivered'|'exception'|'unknown'>} trackShipment
 */

export {};
