import type { ServiceArea } from '../lib/serviceArea';
// The web preview has no Apple Maps; the summary and town list carry the information there.
export const ServiceMap = (_: { area: ServiceArea; height?: number; interactive?: boolean }) => null;
