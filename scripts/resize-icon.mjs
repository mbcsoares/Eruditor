import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';

const sizes = {
  mdpi: 48, hdpi: 72, xhdpi: 96,
  xxhdpi: 144, xxxhdpi: 192,
};

const src = readFileSync('C:\\Eruditor\\docs\\Eruditor-icon.png');

for (const [density, px] of Object.entries(sizes)) {
  const resized = await sharp(src).resize(px, px).png().toBuffer();
  const dir = `C:\\Eruditor\\eruditor\\android\\app\\src\\main\\res\\mipmap-${density}`;
  writeFileSync(`${dir}\\ic_launcher.png`, resized);
  writeFileSync(`${dir}\\ic_launcher_round.png`, resized);
  writeFileSync(`${dir}\\ic_launcher_foreground.png`, resized);
  console.log(`✓ mipmap-${density}  ${px}×${px}`);
}
