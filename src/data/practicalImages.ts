import type { ImageSourcePropType } from 'react-native';

// Offline fallback before the first R2 sync. The question view prefers the downloaded revision.
export const practicalImages: Record<string, ImageSourcePropType> = {
  powder: require('../../assets/figures/practical_powder.jpg'),
  co2: require('../../assets/figures/practical_co2.jpg'),
  gauges: require('../../assets/figures/practical_gauges.jpg'),
  cap: require('../../assets/figures/practical_cap.jpg'),
  tools: require('../../assets/figures/practical_tools.jpg'),
  photo01: require('../../assets/figures/practical_photo01.jpg'),
  photo02: require('../../assets/figures/practical_photo02.jpg'),
  photo03: require('../../assets/figures/practical_photo03.jpg'),
  photo04: require('../../assets/figures/practical_photo04.jpg'),
  photo05: require('../../assets/figures/practical_photo05.jpg'),
  photo06: require('../../assets/figures/practical_photo06.jpg'),
  photo07: require('../../assets/figures/practical_photo07.jpg'),
  photo08: require('../../assets/figures/practical_photo08.jpg'),
  photo09: require('../../assets/figures/practical_photo09.jpg'),
  photo10: require('../../assets/figures/practical_photo10.jpg'),
  photo11: require('../../assets/figures/practical_photo11.jpg'),
  photo12: require('../../assets/figures/practical_photo12.jpg'),
  fire_scenes: require('../../assets/figures/practical_fire_scenes.jpg'),
  fires: require('../../assets/figures/practical_fires.jpg'),
};
