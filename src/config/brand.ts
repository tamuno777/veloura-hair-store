export interface OrderStageConfig {
  key:
    | 'ORDER_CONFIRMED'
    | 'QUALITY_CHECK_PREP'
    | 'DISPATCHED'
    | 'IN_TRANSIT'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED';
  label: string;
  shortLabel: string;
  description: string;
  defaultNote: string;
}

export const BRAND_CONFIG = {
  name: 'VELOURA HAIR',
  shortName: 'VELOURA',
  tagline: 'Raw & Virgin Luxury Hair, Crafted for Longevity',
  subheadline:
    'Single-donor cuticle-aligned extensions, undetectable Swiss HD lace frontals, and bespoke glueless units — tracked from our atelier to your doorstep.',
  atelierLocation: 'Ikoyi, Lagos · London Atelier',
  supportEmail: 'concierge@velourahair.com',
  supportWhatsapp: '+234 800 835 6872',
  currency: {
    code: 'NGN',
    symbol: '₦',
    locale: 'en-NG',
  },
  freeShippingThresholdCents: 35000000, // ₦350,000
  standardShippingCents: 1500000, // ₦15,000
  categories: [
    'Bone Straight',
    'Body Wave',
    'Deep Curly',
    'HD Lace Frontals',
    'Custom Luxury Wigs',
  ] as const,
  textures: [
    'Bone Straight',
    'Body Wave',
    'Deep Curly',
    'Silky Straight',
  ] as const,
  laceTypes: ['Bundle Only', '4x4', '5x5', '13x4', '13x6'] as const,
  lengths: ['14"', '16"', '18"', '20"', '22"', '24"', '26"', '28"', '30"', '32"'] as const,
  densities: ['180%', '200%', '250%'] as const,
  promises: [
    {
      index: '01',
      title: '100% Unprocessed Cuticle-Aligned Hair',
      body: 'Every bundle and custom unit is sourced from healthy single donors with intact cuticles facing one direction, ensuring natural luster without tangling or silicone coatings.',
    },
    {
      index: '02',
      title: 'Atelier Quality Inspection & Steam Styling',
      body: 'Before sealing in silk dust bags, our specialists verify weft density, knot bleaching, and steam-set curl retention for ready-to-wear longevity.',
    },
    {
      index: '03',
      title: 'Live Trackable Dispatch & Alerts',
      body: 'Follow every milestone from payment verification to courier handoff with instant Email updates and direct WhatsApp concierge dispatch alerts.',
    },
  ],
  testimonials: [
    {
      quote:
        'After fourteen months of weekly silk presses, my 24-inch Bone Straight bundles still fall like liquid glass with zero shedding.',
      author: 'Amara Okafor',
      location: 'Ikoyi, Lagos',
      item: 'Obsidian Raw Bone Straight · 24"',
    },
    {
      quote:
        'The HD lace melted without heavy tinting, and receiving WhatsApp updates the moment DHL picked up my unit made the entire wait effortless.',
      author: 'Camille Laurent',
      location: 'Notting Hill, London',
      item: 'Bronze Balayage Glueless Wig · 24"',
    },
    {
      quote:
        'Knowing exactly when my wig moved from steam-styling into courier transit set Veloura apart from every luxury hair house I have ordered from.',
      author: 'Nadia Mensah',
      location: 'East Legon, Accra',
      item: 'Atelier Espresso Body Wave · 22"',
    },
  ],
} as const;

export const ORDER_STAGES: OrderStageConfig[] = [
  {
    key: 'ORDER_CONFIRMED',
    label: 'Order Confirmed',
    shortLabel: 'Confirmed',
    description: 'Payment verified and unit allocated in our atelier queue.',
    defaultNote: 'Payment received & order queued for atelier preparation.',
  },
  {
    key: 'QUALITY_CHECK_PREP',
    label: 'Quality Check & Prep',
    shortLabel: 'Quality Prep',
    description: 'Cuticle alignment inspection, steam-styling & silk packaging.',
    defaultNote: 'Hair unit has passed cuticle & lace quality inspection and is being steam-styled.',
  },
  {
    key: 'DISPATCHED',
    label: 'Dispatched',
    shortLabel: 'Dispatched',
    description: 'Handed over to our vetted dispatch rider or express courier.',
    defaultNote: 'Package sealed and handed over to our express logistics partner.',
  },
  {
    key: 'IN_TRANSIT',
    label: 'In Transit',
    shortLabel: 'In Transit',
    description: 'En route to your destination city and local hub.',
    defaultNote: 'Your parcel is currently in transit toward your delivery city.',
  },
  {
    key: 'OUT_FOR_DELIVERY',
    label: 'Out for Delivery',
    shortLabel: 'Out Today',
    description: 'With the local rider for doorstep delivery today.',
    defaultNote: 'Your courier is out for final delivery today. Please keep your phone nearby.',
  },
  {
    key: 'DELIVERED',
    label: 'Delivered',
    shortLabel: 'Delivered',
    description: 'Package received and signed at your destination.',
    defaultNote: 'Package delivered. Thank you for choosing VELOURA HAIR.',
  },
];

export type OrderStageKey = OrderStageConfig['key'];

export function getStageIndex(status: string): number {
  const idx = ORDER_STAGES.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

export function getStageConfig(status: string): OrderStageConfig {
  return ORDER_STAGES.find((s) => s.key === status) || ORDER_STAGES[0];
}
