import type { ApiReport } from './api'

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

export const DEMO_REPORTS: ApiReport[] = [
  { id: 'demo-gulshan-leak', type: 'pipe_leak', area: 'Gulshan-e-Iqbal, Block 7', description: 'Illustrative example: water escaping from a roadside supply line near a busy junction.', latitude: 24.9228, longitude: 67.0922, severity: 'high', status: 'submitted', source: 'demo', created_at: minutesAgo(28), updated_at: minutesAgo(28), upvote_count: 12 },
  { id: 'demo-saddar-rain', type: 'waterlogging', area: 'Saddar, Empress Market', description: 'Illustrative example: rainwater collecting along the road and slowing pedestrian movement.', latitude: 24.8580, longitude: 67.0300, severity: 'high', status: 'under_review', source: 'demo', created_at: minutesAgo(74), updated_at: minutesAgo(74), upvote_count: 8 },
  { id: 'demo-north-drain', type: 'drain_blockage', area: 'North Nazimabad, Block H', description: 'Illustrative example: a blocked roadside drain after rainfall.', latitude: 24.9447, longitude: 67.0381, severity: 'medium', status: 'submitted', source: 'demo', created_at: minutesAgo(155), updated_at: minutesAgo(155), upvote_count: 5 },
  { id: 'demo-korangi-shortage', type: 'water_shortage', area: 'Korangi, Sector 31-G', description: 'Illustrative example: residents report interrupted water supply in the neighbourhood.', latitude: 24.8318, longitude: 67.1304, severity: 'medium', status: 'verified', source: 'demo', created_at: minutesAgo(260), updated_at: minutesAgo(260), upvote_count: 17 },
  { id: 'demo-dha-manhole', type: 'open_manhole', area: 'DHA Phase 2, Khayaban-e-Shamsheer', description: 'Illustrative example: an uncovered manhole reported as a pedestrian hazard.', latitude: 24.8238, longitude: 67.0608, severity: 'high', status: 'under_review', source: 'demo', created_at: minutesAgo(390), updated_at: minutesAgo(390), upvote_count: 9 },
  { id: 'demo-pechs-flood', type: 'waterlogging', area: 'PECHS, Block 2', description: 'Illustrative example: shallow rainwater pooling near a residential street corner.', latitude: 24.8676, longitude: 67.0645, severity: 'low', status: 'resolved', source: 'demo', created_at: minutesAgo(780), updated_at: minutesAgo(780), upvote_count: 3 },
]
