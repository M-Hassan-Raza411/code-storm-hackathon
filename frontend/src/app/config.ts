/**
 * Challenge-specific names, navigation, and feature flags live here.
 * Keep the foundation domain-neutral until the official brief is announced.
 */
export const appConfig = {
  name: 'CodeStorm 2026',
  description: 'A flexible workspace for the problem we are about to solve.',
  challengeStatus: 'awaiting-brief' as const,
  enabledFeatures: [] as string[],
  navigation: [
    { label: 'Overview', href: '/' },
    { label: 'Reports', href: '/reports' },
    { label: 'Live map', href: '/map' },
    { label: 'Insights', href: '/insights' },
  ],
}
