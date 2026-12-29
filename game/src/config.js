export const W = 1280;
export const H = 720;

export const TEAM = {
  RED: 'red',
  YELLOW: 'yellow',
};

export const TEAM_LABEL = {
  red: 'Red',
  yellow: 'Yellow',
};

export const TEAM_COLOR = {
  red: { base: '#d84a3a', dark: '#8f2e24', light: '#f08a7f' },
  yellow: { base: '#e7c84a', dark: '#9a7f1d', light: '#f6e58d' },
};

export const STONES_PER_TEAM = 4; // 4 per team = 8 stones per end, quick but complete
export const ENDS_TO_PLAY = 6;

export const SHEET = {
  left: 90,
  right: 1190,
  top: 110,
  bottom: 610,
  // house center near right end
  houseX: 1015,
  houseY: 360,
  // radii (pixels, scaled to look right)
  r12: 95,
  r8: 65,
  r4: 35,
  rButton: 8,
  // lines x positions
  hogLineX: 430,
  teeLineX: 1015,
  backLineX: 1125,
  hackX: 170,
};

export const STONE_R = 18;
export const STONE_MASS = 1;

export const PHYS = {
  friction: 0.9855,        // per frame at 60fps baseline
  minSpeed: 0.18,          // below this stone stops
  curlStrength: 0.00155,   // lateral acceleration per frame scaled by speed
  sweepFriction: 0.9925,   // when sweeping, less friction
  sweepCurl: 0.00075,      // when sweeping, less curl
  maxPower: 13.5,
  minPower: 4.5,
  powerChargeRate: 0.16,   // per frame
  aimLimit: 0.42,          // radians from straight
};

export const SCORE = {
  perStone: 1,
};

export const COLORS = {
  ice: '#dcecf8',
  iceShadow: '#c9dce9',
  border: '#f7fbff',
  lineRed: '#d45b52',
  lineBlue: '#4b7dc2',
  text: '#1f2f3f',
  uiBg: 'rgba(20, 31, 43, 0.72)',
  uiText: '#eef4fb',
  accent: '#7fd3ff',
};
