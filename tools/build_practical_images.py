"""Encode reviewed PNG masters. The blind-test fire plate omits the answer letters."""
from pathlib import Path
from PIL import Image
import json

ROOT = Path(__file__).resolve().parent.parent
policy = json.loads((ROOT / 'figures-tools/image-style.json').read_text(encoding='utf8'))
for name in ['powder', 'co2', 'gauges', 'cap', 'tools', 'fires']:
    with Image.open(ROOT / f'docs/practical-masters/{name}.png') as master:
        assert master.size == (policy['newRasterMaster']['width'], policy['newRasterMaster']['height'])
        master.convert('RGB').save(ROOT / f'assets/figures/practical_{name}.jpg',
                                  quality=policy['delivery']['quality'], subsampling=0, optimize=True)
        if name == 'fires':
            # The original A/B/C headings are also the names of the fire classes.
            plate = master.convert('RGB')
            plate.paste('white', (0, 0, plate.width, 272))
            plate.save(ROOT / 'assets/figures/practical_fire_scenes.jpg',
                       quality=policy['delivery']['quality'], subsampling=0, optimize=True)
print('Encoded six masters and the unlabelled fire scenes for the blind test.')
