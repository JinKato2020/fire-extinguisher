// These lesson illustrations have been checked at a 240-point image width.
// Keep zoom for any new or unreviewed artwork.
const readableInline = new Set([
  'ch1_f05', 'ch1_f06', 'ch1_f17', 'ch1_f18', 'ch1_f28', 'ch1_f31', 'ch1_f32', 'ch1_f35',
  'ch1_f43', 'ch1_f44', 'ch1_f51', 'ch1_f53', 'ch1_f56', 'ch1_f57', 'ch1_f58', 'ch1_f59',
  'ch1_f60', 'ch1_f63', 'ch1_f65',
  'ch2_f10', 'ch2_f11', 'ch2_f12', 'ch2_f13', 'ch2_f20',
  'ch3_f03', 'ch3_f05', 'ch3_f06', 'ch3_f17', 'ch3_f28', 'ch3_f35', 'ch3_f37', 'ch3_f38',
  'ch3_f39', 'ch3_f40', 'ch3_f41', 'ch3_f42', 'ch3_f43', 'ch3_f44', 'ch3_f45', 'ch3_f46',
  'ch3_f47', 'ch3_f48', 'ch3_f49', 'ch3_f50',
  'ch4_f01', 'ch4_f28', 'ch4_f29', 'ch4_f30', 'ch4_f31', 'ch4_f34', 'ch4_f37', 'ch4_f38',
  'ch4_f39', 'ch4_f40', 'ch4_f45', 'ch4_f50', 'ch4_f54',
  'ch5_f14', 'ch5_f15', 'ch5_f20', 'ch5_f22', 'ch5_f23', 'ch5_f27', 'ch5_f30', 'ch5_f38',
  'ch5_f39',
  'ch6_f13', 'ch6_f27', 'ch6_f28', 'ch6_f33', 'ch6_f47',
]);

export function lessonFigureNeedsZoom(asset: string, width: number): boolean {
  return width < 240 || !readableInline.has(asset);
}
