/**
 * Génère toutes les icônes/logos de l'application à partir des fichiers
 * officiels situés dans `assets/images/Déclinaisons logos`.
 *
 * Sources :
 *   - Général/G_1024 x 1024.webp  → logo couleur haute résolution (master)
 *   - Général/G_48 x 48.webp      → favicon
 *
 * Sorties consommées par app.json / Expo :
 *   - icon.png                      (1024×1024) icône principale (iOS + Android legacy + web manifest)
 *   - android-icon-foreground.png   (1024×1024 transparent) foreground adaptive Android (safe-zone 66%)
 *   - android-icon-background.png   (1024×1024) background adaptive Android (blanc plein)
 *   - android-icon-monochrome.png   (1024×1024 transparent) silhouette monochrome Material You
 *   - notification-icon.png         (96×96 transparent) icône notifications Android (silhouette blanche)
 *   - splash-icon.png               (1024×1024) logo splash screen
 *   - favicon.png                   (48×48) favicon web
 *   - logo-ct.png                   (1024×1024) logo couleur in-app
 */
import sharp from 'sharp';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(__dirname, '..', 'assets', 'images');
const logosDir = join(assetsDir, 'Déclinaisons logos');

const MASTER = join(logosDir, 'Général', 'G_1024 x 1024.webp');
const FAVICON_SRC = join(logosDir, 'Général', 'G_48 x 48.webp');

const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

async function masterPng() {
  return sharp(MASTER).png().toBuffer();
}

async function logoOnBackground({ size, padRatio = 0, background = TRANSPARENT }) {
  const master = await masterPng();
  const inner = Math.round(size * (1 - padRatio));
  const resized = await sharp(master)
    .trim({ background: WHITE, threshold: 10 })
    .resize(inner, inner, { fit: 'contain', background: TRANSPARENT })
    .toBuffer();

  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([{ input: resized, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function whiteSilhouette(size) {
  const master = await masterPng();
  const trimmed = await sharp(master)
    .trim({ background: WHITE, threshold: 10 })
    .resize(size, size, { fit: 'contain', background: TRANSPARENT })
    .toBuffer();

  const { data, info } = await sharp(trimmed)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i += 4) {
    out[i] = 255;
    out[i + 1] = 255;
    out[i + 2] = 255;
    out[i + 3] = data[i + 3];
  }

  return sharp(out, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();
}

async function writeOut(name, buffer) {
  await sharp(buffer).toFile(join(assetsDir, name));
  console.log('✓', name);
}

async function generate() {
  console.log('Génération des icônes à partir de Déclinaisons logos…\n');

  await writeOut('logo-ct.png', await masterPng());

  // iOS / web manifest: full bleed but with comfortable padding so the logo
  // (which has a wide aspect ratio) isn't visually cropped by the launcher's
  // rounded-corner mask. ~20% padding keeps the design fully visible.
  await writeOut('icon.png', await logoOnBackground({ size: 1024, padRatio: 0.20, background: WHITE }));

  await writeOut('splash-icon.png', await logoOnBackground({ size: 1024, padRatio: 0.30, background: WHITE }));

  // Android adaptive icon: only the inner 66% of the canvas is guaranteed to
  // be visible (system applies circle/squircle/rounded-square masks). 38%
  // padding (~19% per side) keeps the wide "Cameroon tribune" wordmark fully
  // inside the safe zone regardless of launcher shape.
  await writeOut('android-icon-foreground.png', await logoOnBackground({ size: 1024, padRatio: 0.38, background: TRANSPARENT }));

  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: WHITE } })
    .png()
    .toFile(join(assetsDir, 'android-icon-background.png'));
  console.log('✓ android-icon-background.png');

  const monoCore = await whiteSilhouette(Math.round(1024 * 0.78));
  const monochrome = await sharp({ create: { width: 1024, height: 1024, channels: 4, background: TRANSPARENT } })
    .composite([{ input: monoCore, gravity: 'center' }])
    .png()
    .toBuffer();
  await writeOut('android-icon-monochrome.png', monochrome);

  await writeOut('notification-icon.png', await whiteSilhouette(96));

  await writeOut('favicon.png', await sharp(FAVICON_SRC).resize(48, 48).png().toBuffer());

  console.log('\n✅ Icônes générées.');
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
