// Leest de hoofdkleur van beelden, zodat de site ze op kleur kan ordenen.
// Gebruik: osascript -l JavaScript color.js a.jpg b.jpg ...  -> per beeld: tint(0-360) kleurkracht(0-100) licht(0-100)
ObjC.import('AppKit');
function run(files) {
  const N = 20;
  return files.map(f => {
    const src = $.NSImage.alloc.initWithContentsOfFile(f);
    const rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(null, N, N, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0);
    $.NSGraphicsContext.setCurrentContext($.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep));
    $.NSGraphicsContext.currentContext.imageInterpolation = 3;
    src.drawInRect($.NSMakeRect(0, 0, N, N));
    let x = 0, y = 0, cs = 0, ls = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p = rep.colorAtXY(i, j), r = p.redComponent, g = p.greenComponent, b = p.blueComponent;
      const hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo;
      let h = 0;
      if (c) h = hi === r ? ((g - b) / c + 6) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4;
      const a = h * Math.PI / 3, w = c * c;
      x += Math.cos(a) * w; y += Math.sin(a) * w; cs += c; ls += (hi + lo) / 2;
    }
    const n = N * N;
    return [Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360), Math.round(100 * cs / n), Math.round(100 * ls / n)].join(' ');
  }).join('\n');
}
