import { withSocial } from '@/lib/social';
import type { Metadata } from 'next';
import Rewards from './Rewards';
export const metadata: Metadata = withSocial({
  title: 'Chunki Chip Rewards',
  description: 'Explore Chunki Chip rewards, check your points, and find your next cookie reward.',
  alternates: { canonical: '/rewards' },
}, 'rewards');
export default function Page() { return <Rewards />; }
