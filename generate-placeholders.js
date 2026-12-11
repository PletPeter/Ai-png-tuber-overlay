// Quick script to generate placeholder PNG test assets (no external deps)
const fs = require('fs');
const path = require('path');

const assetsDir = path.join(__dirname, 'public', 'assets', 'test');
fs.mkdirSync(assetsDir, { recursive: true });

{
  function createColorPNG(r, g, b) {
    // Minimal valid PNG: 1x1 pixel, RGBA
    const { deflateSync } = require('zlib');

    const width = 1, height = 1;
    // IHDR chunk data
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // color type: RGBA
    ihdr[10] = 0; // compression
    ihdr[11] = 0; // filter
    ihdr[12] = 0; // interlace

    // IDAT: raw pixel data (filter byte + RGBA)
    const raw = Buffer.from([0, r, g, b, 255]);
    const compressed = deflateSync(raw);

    // Build PNG file
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const chunks = [];

    function makeChunk(type, data) {
      const len = Buffer.alloc(4);
      len.writeUInt32BE(data.length, 0);
      const typeB = Buffer.from(type, 'ascii');
      const crcData = Buffer.concat([typeB, data]);
      const crc = Buffer.alloc(4);
      crc.writeUInt32BE(crc32(crcData), 0);
      return Buffer.concat([len, typeB, data, crc]);
    }

    // CRC32
    function crc32(buf) {
      let c = 0xffffffff;
      for (let i = 0; i < buf.length; i++) {
        c ^= buf[i];
        for (let j = 0; j < 8; j++) {
          c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
        }
      }
      return (c ^ 0xffffffff) >>> 0;
    }

    return Buffer.concat([
      signature,
      makeChunk('IHDR', ihdr),
      makeChunk('IDAT', compressed),
      makeChunk('IEND', Buffer.alloc(0))
    ]);
  }

  const states = {
    neutral_idle:      [59, 59, 92],
    neutral_speaking:  [76, 76, 122],
    happy_idle:        [45, 90, 61],
    happy_speaking:    [61, 122, 79],
    sad_idle:          [59, 74, 107],
    sad_speaking:      [74, 94, 133],
    surprised_idle:    [110, 76, 45],
    surprised_speaking: [135, 92, 55],
    eyes_closed:       [42, 42, 58],
    typing:            [92, 77, 104],
  };

  for (const [name, [r, g, b]] of Object.entries(states)) {
    const filePath = path.join(assetsDir, `${name}.png`);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, createColorPNG(r, g, b));
      console.log(`Created: ${name}.png`);
    } else {
      console.log(`Exists:  ${name}.png (skipped)`);
    }
  }

  const emotePlaceholders = {
    'emotes/test_hold/idle.png': [75, 58, 112],
    'emotes/test_hold/speaking.png': [94, 73, 140],
    'emotes/test_hold/happy_idle.png': [45, 90, 61],
    'emotes/test_hold/happy_speaking.png': [61, 122, 79],
    'emotes/test_hold/sad_idle.png': [59, 74, 107],
    'emotes/test_hold/sad_speaking.png': [74, 94, 133],
    'emotes/test_hold/surprised_idle.png': [110, 76, 45],
    'emotes/test_hold/surprised_speaking.png': [135, 92, 55],
    'emotes/test_hold/subs/test_sub/animation.png': [144, 92, 48],
    'emotes/test_hold/subs/test_inner_hold/intro.png': [82, 118, 58],
    'emotes/test_hold/subs/test_inner_hold/idle.png': [62, 96, 48],
    'emotes/test_hold/subs/test_inner_hold/outro.png': [102, 138, 76],
    'emotes/test_one_shot/animation.png': [128, 57, 91],
  };

  for (const [relativePath, color] of Object.entries(emotePlaceholders)) {
    const filePath = path.join(assetsDir, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, createColorPNG(...color));
      console.log(`Created: ${relativePath}`);
    } else {
      console.log(`Exists:  ${relativePath} (skipped)`);
    }
  }

  const variantAssetsDir = path.join(__dirname, 'public', 'assets', 'test_variant_exceptions');
  const variantPlaceholders = {
    'emotes/second_only_hold/idle.png': [75, 58, 112],
    'emotes/second_only_hold/intro2.png': [82, 118, 58],
    'emotes/second_only_hold/outro2.png': [102, 138, 76],
    'emotes/second_only_hold/idle2.png': [62, 96, 48],
    'emotes/second_only_hold/speaking2.png': [94, 73, 140],
    'emotes/second_only_hold/happy_idle2.png': [45, 90, 61],
    'emotes/second_only_hold/subs/second_only_sub/idle.png': [75, 58, 112],
    'emotes/second_only_hold/subs/second_only_sub/intro2.png': [82, 118, 58],
    'emotes/second_only_hold/subs/second_only_sub/outro2.png': [102, 138, 76],
    'emotes/one_shot/animation.png': [128, 57, 91],
    'emotes/one_shot/animation2.png': [144, 92, 48],
    'emotes/loop_variants/idle.png': [75, 58, 112],
    'emotes/loop_variants/idle2.png': [62, 96, 48],
    'emotes/loop_variants/speaking.png': [94, 73, 140],
    'emotes/loop_variants/speaking2.png': [110, 82, 148],
    'emotes/loop_variants/happy_idle.png': [45, 90, 61],
    'emotes/loop_variants/happy_idle2.png': [61, 122, 79],
    'emotes/loop_variants/happy_speaking.png': [74, 140, 92],
    'emotes/loop_variants/happy_speaking2.png': [88, 158, 108],
    'emotes/loop_variants/subs/loop_sub/idle.png': [75, 58, 112],
    'emotes/loop_variants/subs/loop_sub/idle2.png': [62, 96, 48],
    'emotes/loop_variants/subs/loop_sub/speaking.png': [94, 73, 140],
    'emotes/loop_variants/subs/loop_sub/speaking2.png': [110, 82, 148],
    'emotes/contiguous_variants/idle.png': [75, 58, 112],
    'emotes/contiguous_variants/intro.png': [82, 118, 58],
    'emotes/contiguous_variants/intro2.png': [94, 73, 140],
    'emotes/contiguous_variants/intro4.png': [102, 138, 76],
    'emotes/contiguous_variants/outro.png': [82, 118, 58],
    'emotes/contiguous_variants/outro2.png': [94, 73, 140],
    'emotes/contiguous_variants/outro4.png': [102, 138, 76],
    'emotes/variant_limit/idle.png': [75, 58, 112],
  };

  for (let variant = 1; variant <= 21; variant++) {
    const suffix = variant === 1 ? '' : variant;
    variantPlaceholders[`emotes/variant_limit/intro${suffix}.png`] = [82, 118, 58];
  }

  for (const [relativePath, color] of Object.entries(variantPlaceholders)) {
    const filePath = path.join(variantAssetsDir, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, createColorPNG(...color));
      console.log(`Created: test_variant_exceptions/${relativePath}`);
    } else {
      console.log(`Exists:  test_variant_exceptions/${relativePath} (skipped)`);
    }
  }

  const variantSoundAssets = [
    'emotes/second_only_hold/intro_sound2.mp3',
    'emotes/second_only_hold/outro_sound2.mp3',
    'emotes/second_only_hold/idle_sound2.mp3',
    'emotes/second_only_hold/subs/second_only_sub/intro_sound2.mp3',
    'emotes/second_only_hold/subs/second_only_sub/outro_sound2.mp3',
    'emotes/contiguous_variants/intro_sound.mp3',
    'emotes/contiguous_variants/intro_sound2.mp3',
    'emotes/contiguous_variants/intro_sound4.mp3',
    'emotes/contiguous_variants/outro_sound.mp3',
    'emotes/contiguous_variants/outro_sound2.mp3',
    'emotes/contiguous_variants/outro_sound4.mp3',
    'emotes/one_shot/animation_sound.mp3',
    'emotes/one_shot/animation_sound2.mp3',
  ];

  for (const relativePath of variantSoundAssets) {
    const filePath = path.join(variantAssetsDir, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, Buffer.alloc(0));
      console.log(`Created: test_variant_exceptions/${relativePath}`);
    } else {
      console.log(`Exists:  test_variant_exceptions/${relativePath} (skipped)`);
    }
  }

  const stateVariantAssetsDir = path.join(__dirname, 'public', 'assets', 'test_state_variants');
  const stateVariantPlaceholders = {
    'neutral_idle.png': [59, 59, 92],
    'neutral_idle2.png': [76, 76, 122],
    'neutral_speaking.png': [76, 76, 122],
    'neutral_speaking2.png': [92, 92, 148],
    'happy_idle.png': [45, 90, 61],
    'happy_idle2.png': [61, 122, 79],
    'happy_speaking.png': [61, 122, 79],
    'happy_speaking2.png': [78, 145, 96],
    'eyes_closed2.png': [42, 42, 58],
  };

  for (const [fileName, color] of Object.entries(stateVariantPlaceholders)) {
    const filePath = path.join(stateVariantAssetsDir, fileName);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, createColorPNG(...color));
      console.log(`Created: test_state_variants/${fileName}`);
    } else {
      console.log(`Exists:  test_state_variants/${fileName} (skipped)`);
    }
  }

  console.log('\nPlaceholder assets created! These are tiny 1x1 colored pixels.');
  console.log('Test emotes include a held emote, expression/speaking variants, sub-triggers, an inner held sub-animation, and a one-shot.');
  console.log('The separate test_variant_exceptions model contains numbered-variant test fixtures.');
  console.log('The test_state_variants model contains numbered regular-state assets.');
  console.log('Replace them with your actual assets (GIF/WebM/PNG) when ready.');
}
