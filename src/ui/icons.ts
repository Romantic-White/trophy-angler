import type { NpcId } from '../types';

export type IconName =
  | 'anchor'
  | 'compass'
  | 'map'
  | 'rod'
  | 'reel'
  | 'line'
  | 'float'
  | 'livewell'
  | 'book'
  | 'trophy'
  | 'star'
  | 'workshop'
  | 'harbor'
  | 'contract'
  | 'market'
  | 'tournament'
  | 'rank'
  | 'boat'
  | 'sonar'
  | 'lamp'
  | 'galley'
  | 'chest'
  | 'bait'
  | 'chum'
  | 'brew'
  | 'coin'
  | 'xp'
  | 'soundOn'
  | 'soundOff'
  | 'fullscreenOn'
  | 'fullscreenOff'
  | 'save'
  | 'settings'
  | 'sun'
  | 'sunrise'
  | 'sunset'
  | 'moon'
  | 'tide'
  | 'weather'
  | 'bottle'
  | 'flame'
  | 'bolt'
  | 'counter'
  | 'auto'
  | 'play'
  | 'close'
  | 'check'
  | 'lock'
  | 'refresh'
  | 'download'
  | 'copy'
  | 'camera'
  | 'sparkle'
  | 'crown'
  | 'fish'
  | 'warning'
  | 'shield'
  | 'chevronDown'
  | 'chevronUp'
  | 'medal'
  | 'scroll'
  | 'clock'
  | 'sliders'
  | 'chef'
  | 'aquarium'
  | 'boss'
  | 'synergy'
  | 'eye'
  | 'eyeOff';

const ICON_PATHS: Record<IconName, string> = {
  anchor:
    '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 10h8M5 14a7 7 0 0 0 14 0"/><path d="M3.8 15.2 5 14l1.6 1.2M20.2 15.2 19 14l-1.6 1.2"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21"/><polygon points="15.8 8.2 13.5 13.5 8.2 15.8 10.5 10.5 15.8 8.2"/><circle cx="12" cy="12" r="1"/>',
  map:
    '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z"/><path d="M9 4v13.5M15 6.5V20M11.4 10.2l1.6 1.6m0-1.6-1.6 1.6"/>',
  rod:
    '<path d="M4 20 14.8 6.4C16.8 3.9 19.8 3.6 20 6.5V16a2 2 0 0 1-4 0v-.5"/><circle cx="8.6" cy="15.4" r="1.8"/><path d="M3 21l2.4-2.4"/>',
  reel:
    '<circle cx="10.5" cy="13.5" r="6.2"/><circle cx="10.5" cy="13.5" r="2.2"/><path d="M7.5 4.5h6M10.5 4.5v2.8M15.4 10.2 19.5 7"/><circle cx="20.2" cy="6.2" r="1.3"/>',
  line:
    '<ellipse cx="9.5" cy="6" rx="5.2" ry="2"/><path d="M4.3 6v11.5c0 1.1 2.3 2 5.2 2s5.2-.9 5.2-2V6"/><path d="M4.3 10c1.4.8 3.2 1.2 5.2 1.2s3.8-.4 5.2-1.2M4.3 14c1.4.8 3.2 1.2 5.2 1.2s3.8-.4 5.2-1.2"/><path d="M14.7 11c2.8 0 5.3 1.4 5.3 4.3a2.1 2.1 0 0 1-3.8 1.2"/>',
  float:
    '<path d="M12 2.8V6M12 17.5V21"/><path d="M12 6c2.5 0 4 2.4 4 5.7s-1.5 5.8-4 5.8-4-2.5-4-5.8S9.5 6 12 6Z"/><path d="M8.2 11.7h7.6M5 19.5c2 .8 4.4.8 7 0s5-.8 7 0"/>',
  livewell:
    '<rect x="3.5" y="8" width="17" height="12" rx="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/><path d="M3.5 12c2.2 1.2 4.3-1.2 6.5 0s4.3-1.2 6.5 0c1.4.8 2.8.4 4 0"/><path d="M9.5 16.2c1.2-.9 2.7-.9 3.9 0 1-.8 2-.9 2.6-.9l-.7 1.3.7 1.3c-.6 0-1.6-.1-2.6-.9-1.2.9-2.7.9-3.9 0Z"/>',
  book:
    '<path d="M3.5 5.5A2.5 2.5 0 0 1 6 3h6v17H6a2.5 2.5 0 0 0-2.5 2V5.5Z"/><path d="M20.5 5.5A2.5 2.5 0 0 0 18 3h-6v17h6a2.5 2.5 0 0 1 2.5 2V5.5Z"/><path d="M6.5 7.5h3M6.5 11h3M14.5 7.5h3M14.5 11h3"/>',
  trophy:
    '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5a2 2 0 0 0-1.9 2.5C3.2 10.7 4.9 11.8 7 11.8M17 6h2.5a2 2 0 0 1 1.9 2.5c-.6 2.2-2.3 3.3-4.4 3.3"/><path d="M12 14v4M8.5 20.5h7M9.5 18h5"/>',
  star:
    '<polygon points="12 3 14.8 8.7 21 9.6 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.6 9.2 8.7 12 3"/>',
  workshop:
    '<path d="M14.5 6.5a4 4 0 0 0-5.4 5.4L4.2 16.8a1.6 1.6 0 0 0 2.3 2.3l4.9-4.9a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.3-2.3 2.2-2.2Z"/><path d="M4.5 7.5 7 5l3.2 3.2M14.5 14.5 19.2 19.2a1.4 1.4 0 0 1-2 2l-4.7-4.7"/>',
  harbor:
    '<path d="M9.5 20 10.6 9h2.8l1.1 11"/><path d="M9.5 9h5l-1-3.5h-3L9.5 9Z"/><path d="M12 3v2.5M6 20h12M10.1 14h3.8"/><path d="M17.2 6.5 20.5 5.2M17.2 8.8l3.3 1.2M6.8 6.5 3.5 5.2M6.8 8.8 3.5 10"/>',
  contract:
    '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8v-17Z"/><path d="M9 8h6M9 11.5h6M9 15h3"/><circle cx="15" cy="15" r="1.4"/>',
  market:
    '<path d="M3.5 9.5 5.2 4.5h13.6l1.7 5"/><path d="M3.5 9.5a2.1 2.1 0 0 0 4.2 0 2.1 2.1 0 0 0 4.3 0 2.1 2.1 0 0 0 4.3 0 2.1 2.1 0 0 0 4.2 0"/><path d="M5.5 12v7.5h13V12M3.5 19.5h17M9.5 15.5h5"/>',
  tournament:
    '<path d="M5 3.5v17.5M5 4.5h14l-3.2 4.5L19 13.5H5"/><path d="M10.5 7.5l.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2.6-1.3Z"/>',
  rank:
    '<path d="M6 16.5 12 12.5l6 4M6 12.5l6-4 6 4M6 20.5l6-4 6 4"/><circle cx="12" cy="5.2" r="1.6"/>',
  boat:
    '<path d="M3.5 15.2 5.8 19h12.4l2.3-3.8H3.5Z"/><path d="M6.8 15.2V11h6.4l2.2 4.2M10 11V6.5h4.5l-1.5 2 1.5 2H10"/><path d="M3 21c2-.9 4-.9 6 0s4 .9 6 0 4-.9 6 0"/>',
  sonar:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l5.8-5.8"/><circle cx="12" cy="12" r="1.1"/><circle cx="15.2" cy="14.6" r="1"/><circle cx="8.6" cy="9.4" r="0.8"/>',
  lamp:
    '<path d="M9.5 4.5a2.5 2.5 0 0 1 5 0M8 7h8M7.5 18.5h9M6.5 21h11"/><path d="M8 7c-1.8 2.4-2 6.8-.5 11.5M16 7c1.8 2.4 2 6.8.5 11.5"/><path d="M12 10.5c1.1 1.4 1.2 2.8 0 4-1.2-1.2-1.1-2.6 0-4Z"/>',
  galley:
    '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.6 5.2 12 7.2l2.4-2M9.6 18.8 12 16.8l2.4 2M5.5 10.5l2.5-.6-.6-2.5M18.5 13.5l-2.5.6.6 2.5M18.5 10.5l-2.5-.6.6-2.5M5.5 13.5l2.5.6-.6 2.5"/>',
  chest:
    '<path d="M4 10.5V8.5A4.5 4.5 0 0 1 8.5 4h7A4.5 4.5 0 0 1 20 8.5v2"/><rect x="3.5" y="10.5" width="17" height="9.5" rx="1.5"/><path d="M8 4.2V20M16 4.2V20M10.5 10.5h3v3.2h-3z"/>',
  bait:
    '<circle cx="15.5" cy="4.2" r="1.4"/><path d="M15.5 5.6v8.8a4.6 4.6 0 0 1-9.2 0v-2l2.4 2"/><path d="M11 8.5c-2.6.8-4.5 2.6-5.2 5.2"/>',
  chum:
    '<ellipse cx="12" cy="17.8" rx="8.2" ry="2.6"/><path d="M8.5 17.5c1.8-.6 5.2-.6 7 0"/><circle cx="12" cy="6.2" r="1.1"/><circle cx="8.8" cy="9.8" r="1"/><circle cx="15.4" cy="9.4" r="1"/><circle cx="11.6" cy="12.6" r="1"/>',
  brew:
    '<path d="M9.5 3.5h5M10.5 3.5v4L6 15.8A3.2 3.2 0 0 0 8.8 20.5h6.4a3.2 3.2 0 0 0 2.8-4.7l-4.5-8.3v-4"/><path d="M7.4 14.8c2.2-1 6.8 1 9.2 0"/><circle cx="10.5" cy="17.2" r="0.8"/>',
  coin:
    '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="5.6"/><path d="M12 8.8 14.4 12 12 15.2 9.6 12 12 8.8Z"/>',
  xp:
    '<polygon points="12 3 19 7 19 17 12 21 5 17 5 7 12 3"/><path d="M12 7.5 13.4 10.6 16.5 12 13.4 13.4 12 16.5 10.6 13.4 7.5 12 10.6 10.6 12 7.5Z"/>',
  soundOn:
    '<polygon points="4 9.5 8.5 9.5 13.5 5 13.5 19 8.5 14.5 4 14.5 4 9.5"/><path d="M16.8 8.8a4.8 4.8 0 0 1 0 6.4M19.3 6.3a8.2 8.2 0 0 1 0 11.4"/>',
  soundOff:
    '<polygon points="4 9.5 8.5 9.5 13.5 5 13.5 19 8.5 14.5 4 14.5 4 9.5"/><path d="M16.5 9.5 21 14M21 9.5 16.5 14"/>',
  fullscreenOn:
    '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  fullscreenOff:
    '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  save:
    '<path d="M5 4h11.5L20 7.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V5.5A1.5 1.5 0 0 1 5.5 4Z"/><path d="M8 4v5.5h7V4M7.5 20.5v-6.5h9v6.5"/>',
  settings:
    '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M4.8 5.8l1.7 1.7M17.5 16.5l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.8 18.2l1.7-1.7M17.5 7.5l1.7-1.7"/><circle cx="12" cy="12" r="6.8"/>',
  sun:
    '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/>',
  sunrise:
    '<path d="M12 3v3M5.6 8.2l1.8 1.5M18.4 8.2l-1.8 1.5M7.5 15a4.5 4.5 0 0 1 9 0"/><path d="M3 15h18M5.5 18.5h13M9.5 6.2 12 3.8l2.5 2.4"/>',
  sunset:
    '<path d="M12 3.5v3.2M9.5 5.2 12 7.5l2.5-2.3M5.6 9.5l1.8 1.3M18.4 9.5l-1.8 1.3M7.5 15.5a4.5 4.5 0 0 1 9 0"/><path d="M3 15.5h18M4.5 19c2.2 1 4.8-1 7.5 0s5.3-1 7.5 0"/>',
  moon:
    '<path d="M18.6 14.8A7.2 7.2 0 0 1 9.2 5.4a7.5 7.5 0 1 0 9.4 9.4Z"/><path d="M16.5 4.5v2.4M15.3 5.7h2.4"/>',
  tide:
    '<path d="M3 9.5c2.2-2.2 4.8-2.2 7 0s4.8 2.2 7 0c1.2-1.2 2.6-1.6 4-1.3"/><path d="M3 14.5c2.2-2.2 4.8-2.2 7 0s4.8 2.2 7 0c1.2-1.2 2.6-1.6 4-1.3"/><path d="M3 19.2c2.2-1.8 4.8-1.8 7 0s4.8 1.8 7 0c1.2-1 2.6-1.3 4-1"/>',
  weather:
    '<path d="M6.8 15.5H17a3.8 3.8 0 0 0 .6-7.5A5.2 5.2 0 0 0 7.4 6.5 3.6 3.6 0 0 0 6.8 15.5Z"/><path d="M9 18.5 7.8 21M13 18.5 11.8 21M17 18.5 15.8 21"/>',
  bottle:
    '<path d="M15.8 3.6 20.4 8.2M16.8 4.6l-2.3 2.3-4.6 1.5-5.6 5.6a2.3 2.3 0 0 0 0 3.2l2.5 2.5a2.3 2.3 0 0 0 3.2 0l5.6-5.6 1.5-4.6 2.3-2.3"/><path d="M9.4 13.2l2.8-2.8M11 15l2.8-2.8"/>',
  flame:
    '<path d="M12.2 2.8c.5 3.2-2.5 4.8-2.5 7.7 0 1.4 1 2.5 2.3 2.5 1.5 0 2.5-1.3 2.5-3.2 2.5 1.8 4 4.3 4 6.8a6.5 6.5 0 1 1-13 0c0-3.8 2.4-6.7 6.7-13.8Z"/>',
  bolt:
    '<polygon points="13.2 2.8 5.2 13.2 11.4 13.2 10.6 21.2 18.8 10.8 12.6 10.8 13.2 2.8"/>',
  counter:
    '<path d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3L19.5 9M19.5 4.5V9H15"/><path d="M19.5 12a7.5 7.5 0 0 1-12.8 5.3L4.5 15M4.5 19.5V15H9"/><path d="M12.6 8.5 10 12.2h2.4l-.8 3.3 2.6-3.7h-2.4l.8-3.3Z"/>',
  auto:
    '<path d="M19.5 10a7.8 7.8 0 0 0-14.4-2.2L4 9.5M4 5v4.5h4.5"/><path d="M4.5 14a7.8 7.8 0 0 0 14.4 2.2L20 14.5M20 19v-4.5h-4.5"/><polygon points="10.5 9.6 14.8 12 10.5 14.4 10.5 9.6"/>',
  play:
    '<polygon points="7 4.8 19.2 12 7 19.2 7 4.8"/>',
  close:
    '<path d="M6 6l12 12M18 6 6 18"/>',
  check:
    '<path d="M4.8 12.4 9.6 17.2 19.2 7.2"/>',
  lock:
    '<rect x="5" y="10.5" width="14" height="9.8" rx="2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><circle cx="12" cy="15.3" r="1.2"/>',
  refresh:
    '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5"/><path d="M20 3.8v4.7h-4.7"/>',
  download:
    '<path d="M12 4v11M7.5 11.2 12 15.7l4.5-4.5M4.5 19.5h15"/>',
  copy:
    '<rect x="9" y="8" width="11" height="12.5" rx="1.8"/><path d="M15 8V5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H9"/>',
  camera:
    '<path d="M4 8.5A2 2 0 0 1 6 6.5h2.2l1.4-2h4.8l1.4 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9Z"/><circle cx="12" cy="13" r="3.4"/>',
  sparkle:
    '<path d="M12 3.2 13.8 9.2 19.8 11 13.8 12.8 12 18.8 10.2 12.8 4.2 11 10.2 9.2 12 3.2Z"/><path d="M18.5 3.5v3M17 5h3M5.5 17v2.4M4.3 18.2h2.4"/>',
  crown:
    '<path d="M3.5 17.5 5 8.5l4.5 3.8L12 6.5l2.5 5.8L19 8.5l1.5 9H3.5Z"/><path d="M4.5 20h15"/>',
  fish:
    '<path d="M4.5 12c2.8-4 7.5-5 11.8-2.4L20.5 7v10l-4.2-2.6C12 17 7.3 16 4.5 12Z"/><path d="M10.2 8.2c.6-1.4 1.8-2.2 3.4-2.2M10.5 10.2a3.2 3.2 0 0 1 0 3.6"/><circle cx="7.8" cy="11.3" r="0.8"/>',
  warning:
    '<path d="M12 3.8 21 19.5H3L12 3.8Z"/><path d="M12 9.5v4.6"/><circle cx="12" cy="16.8" r="0.8"/>',
  shield:
    '<path d="M12 3.2 19.5 6.2v5.4c0 4.7-3.2 8.1-7.5 9.4-4.3-1.3-7.5-4.7-7.5-9.4V6.2L12 3.2Z"/><path d="M12 7v9.5"/>',
  chevronDown:
    '<path d="M6 9.5 12 15.5l6-6"/>',
  chevronUp:
    '<path d="M6 14.5 12 8.5l6 6"/>',
  medal:
    '<path d="M8 3.5h8l-2.4 5.5h-3.2L8 3.5Z"/><circle cx="12" cy="14.8" r="5.4"/><path d="M12 12.2l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.3.8-1.6Z"/>',
  scroll:
    '<path d="M7.5 4.5h11a2 2 0 0 1 0 4H17v11a2.5 2.5 0 0 1-2.5 2.5H6a2.5 2.5 0 0 1 0-5h1.5V4.5Z"/><path d="M7.5 4.5a2 2 0 0 0-2 2V17M10.5 9.5h4M10.5 13h4"/>',
  clock:
    '<circle cx="12" cy="13" r="7.8"/><path d="M10 2.8h4M12 2.8v2.4M12 9.2V13l3 1.8"/>',
  sliders:
    '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8.5" cy="7" r="2" fill="currentColor" fill-opacity="0.18"/><circle cx="15.5" cy="12" r="2" fill="currentColor" fill-opacity="0.18"/><circle cx="10.5" cy="17" r="2" fill="currentColor" fill-opacity="0.18"/>',
  chef:
    '<path d="M4 13.5h16v2.2a4.3 4.3 0 0 1-4.3 4.3H8.3A4.3 4.3 0 0 1 4 15.7v-2.2Z"/><path d="M7.5 13.5V10a4.5 4.5 0 0 1 9 0v3.5"/><path d="M12 3.5v2.2M8 5l1.2 1.8M16 5l-1.2 1.8M2 13.5h20"/>',
  aquarium:
    '<rect x="3" y="5" width="18" height="14" rx="2.2"/><path d="M3 9.2c2.2 1 4.4-1 6.6 0s4.4-1 6.6 0c1.6.7 3.2.5 4.8 0"/><path d="M8.5 14c1.5-1.2 3.4-1.2 4.8 0 1.1-.8 2-.9 2.7-.9l-.8 1.5.8 1.5c-.7 0-1.6-.1-2.7-.9-1.4 1.2-3.3 1.2-4.8 0Z"/><circle cx="6.2" cy="12" r="0.7"/>',
  boss:
    '<path d="M3.5 15.5 6 7l4.5 3.5L12 5l1.5 5.5L18 7l2.5 8.5-3.2 4H6.7l-3.2-4Z"/><path d="M8.5 14.5h2M13.5 14.5h2M9.5 17.5h5"/>',
  synergy:
    '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="4.8" r="2"/><circle cx="18.2" cy="15.8" r="2"/><circle cx="5.8" cy="15.8" r="2"/><path d="M12 6.8v2M16.5 14.8l-1.8-1.1M7.5 14.8l1.8-1.1"/>',
  eye:
    '<path d="M2.5 12s3.6-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.6 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff:
    '<path d="M3 3l18 18"/><path d="M10.6 5.7A9.7 9.7 0 0 1 12 5.5c5.9 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.3 4.1"/><path d="M6.4 6.8A16.8 16.8 0 0 0 2.5 12s3.6 6.5 9.5 6.5c1.5 0 2.9-.3 4.1-.9"/>'
};

export function icon(name: IconName, size = 16, className = ''): string {
  const cls = className ? `ui-ico ${className}` : 'ui-ico';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

const NPC_ALT: Record<NpcId, string> = {
  captain_ahai: '阿海叔',
  aunt_lin: '林姨',
  dr_zhou: '周博士',
  master_chen: '陈师傅'
};

export function npcPortraitSvg(npcId: NpcId): string {
  return `<span class="npc-portrait-frame" aria-hidden="true"><img class="npc-portrait-img" src="./assets/npcs/${npcId}.jpg" alt="${NPC_ALT[npcId]}" loading="lazy" /></span>`;
}
