export type AtlasPalette = {
  background: string; panel: string; plate: string; wash: string; grid: string;
  ink: string; leader: string; tag: string; border: string; active: string;
  warning: string;
};

export const darkAtlas: AtlasPalette = {
  background: '#0C0E12', panel: '#141D27', plate: '#0C1420', wash: '#1D3440', grid: '#243745',
  ink: '#B0F5E0', leader: '#72D8BF', tag: '#142A30', border: '#304B57', active: '#26564F',
  warning: '#FFCF89',
};

export const lightAtlas: AtlasPalette = {
  background: '#FFFFFF', panel: '#F3F7F9', plate: '#F7FAFC', wash: '#DCE9EB', grid: '#DAE4EB',
  ink: '#14584E', leader: '#2D7E70', tag: '#E8F3F1', border: '#C7D8DF', active: '#D1ECE5',
  warning: '#874715',
};
