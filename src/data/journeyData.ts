import { EditableStat, JourneyScene, NavItem } from '../types/journey';

export const NAV_ITEMS: NavItem[] = [
  { label: 'Home', targetProgress: 0, sectionId: 'hero' },
  { label: 'Our Services', targetProgress: 0.49, sectionId: 'hotel-supply' },
  { label: 'How It Works', targetProgress: 0.14, sectionId: 'farm-collection' },
  { label: 'About Us', targetProgress: 0.92, sectionId: 'company-impact' },
  { label: 'Contact', targetProgress: 1.0, sectionId: 'footer' },
];

export const JOURNEY_SCENES: JourneyScene[] = [
  {
    id: 'hero',
    index: 0,
    chapterLabel: 'Opening Vista',
    heading: 'From the source to your doorstep.',
    description:
      'Connecting trusted suppliers, hotels and customers through seamless delivery solutions.',
    progressStart: 0.0,
    progressEnd: 0.09,
    align: 'left',
    theme: 'light',
  },
  {
    id: 'farm-collection',
    index: 1,
    chapterLabel: '01. Farm Collection',
    heading: 'Good things start at the source.',
    description:
      'We collect fresh produce and essential raw materials directly from trusted suppliers.',
    progressStart: 0.09,
    progressEnd: 0.24,
    align: 'right',
    theme: 'light',
  },
  {
    id: 'transportation',
    index: 2,
    chapterLabel: '02. Transportation',
    heading: 'Moving supplies. Moving businesses.',
    description:
      'Reliable transportation ensures hotels receive the materials they need, when they need them.',
    progressStart: 0.24,
    progressEnd: 0.43,
    align: 'left',
    theme: 'light',
  },
  {
    id: 'hotel-supply',
    index: 3,
    chapterLabel: '03. Hotel Supply',
    heading: 'Everything hotels need. One connection.',
    description:
      'We simplify hotel procurement by connecting hospitality businesses with dependable suppliers — handling both incoming raw materials and outgoing customer orders.',
    progressStart: 0.43,
    progressEnd: 0.59,
    align: 'left',
    theme: 'light',
  },
  {
    id: 'outgoing-orders',
    index: 4,
    chapterLabel: '04. Outgoing Orders',
    heading: 'From hotel to customer.',
    description:
      'We take hotel orders beyond the front door, delivering directly to customers with convenience and care.',
    progressStart: 0.59,
    progressEnd: 0.74,
    align: 'left',
    theme: 'light',
  },
  {
    id: 'last-mile',
    index: 5,
    chapterLabel: '05. Last-Mile Delivery',
    heading: 'Every delivery brings us closer.',
    description:
      'Fast, dependable last-mile delivery that connects hotels with the people they serve.',
    progressStart: 0.74,
    progressEnd: 0.88,
    align: 'right',
    theme: 'light',
  },
  {
    id: 'company-impact',
    index: 6,
    chapterLabel: '06. Connected Network',
    heading: 'One network. Endless possibilities.',
    description:
      'Building stronger connections between suppliers, hospitality businesses and customers.',
    progressStart: 0.88,
    progressEnd: 1.0,
    align: 'center',
    theme: 'dark',
  },
];

// Clearly structured as editable placeholder statistics that can be updated with live metrics later.
export const PLACEHOLDER_STATS: EditableStat[] = [
  {
    id: 'deliveries-completed',
    label: 'Deliveries completed',
    value: '120,000+',
    note: 'Placeholder metric',
  },
  {
    id: 'hotel-partners',
    label: 'Hotel partners',
    value: '180+',
    note: 'Placeholder metric',
  },
  {
    id: 'supplier-network',
    label: 'Supplier network',
    value: '340+',
    note: 'Placeholder metric',
  },
  {
    id: 'customer-satisfaction',
    label: 'Customer satisfaction',
    value: '99.4%',
    note: 'Placeholder metric',
  },
];
