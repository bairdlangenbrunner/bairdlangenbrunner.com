import { geoInterruptedHomolosine } from 'd3-geo-polygon';

// d3-geo-polygon's homolosine clips geometry at the lobe edges, so land and
// graticule never draw across the gaps. Same factory as oozy-maps.
export const projections: { name: string; fn: () => any; conic?: boolean }[] = [
  { name: 'Interrupted Goode Homolosine', fn: () => geoInterruptedHomolosine().precision(0.1) },
];
