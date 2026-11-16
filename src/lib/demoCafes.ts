// SAMPLE DATA ONLY (Phase 1).
// In Phase 2 these details will come from the Supabase database instead.

export interface CafeOffer {
  id: string
  title: string
  description: string
  validTill: string
}

export interface Cafe {
  slug: string
  name: string
  tagline: string
  welcome: string
  address: string
  phone: string
  hours: string
  loyalty: {
    title: string
    description: string
    stampsRequired: number
    reward: string
  }
  offers: CafeOffer[]
}

export const sampleCafes: Cafe[] = [
  {
    slug: 'dailybrew',
    name: 'Daily Brew',
    tagline: 'Slow mornings, honest coffee',
    welcome:
      'Welcome to Daily Brew! Join our membership to collect stamps and unlock rewards on every visit.',
    address: 'Sample address, Indiranagar, Bengaluru',
    phone: '+91 00000 00000',
    hours: 'Every day, 8:00 AM to 10:00 PM',
    loyalty: {
      title: 'Brew Stamps',
      description: 'Earn one stamp for every drink you buy.',
      stampsRequired: 8,
      reward: 'Your 9th drink is on us',
    },
    offers: [
      {
        id: 'o1',
        title: 'Weekend pastry pairing',
        description: 'Add any pastry to your coffee for ₹99 on Saturdays and Sundays.',
        validTill: 'Sample offer',
      },
    ],
  },
  {
    slug: 'coffeecorner',
    name: 'Coffee Corner',
    tagline: 'Your neighbourhood corner',
    welcome:
      'Welcome to Coffee Corner! Become a member and enjoy special treats, just for regulars.',
    address: 'Sample address, Koramangala, Bengaluru',
    phone: '+91 00000 00000',
    hours: 'Mon to Sat, 7:30 AM to 9:30 PM',
    loyalty: {
      title: 'Corner Card',
      description: 'Collect a stamp with every order above ₹150.',
      stampsRequired: 6,
      reward: 'A free signature coffee',
    },
    offers: [
      {
        id: 'o1',
        title: 'Member morning special',
        description: 'Members get 10% off before 10 AM on weekdays.',
        validTill: 'Sample offer',
      },
    ],
  },
]

export function getCafeBySlug(slug?: string): Cafe | undefined {
  if (!slug) return undefined
  return sampleCafes.find((c) => c.slug === slug.toLowerCase())
}
