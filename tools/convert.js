// Maakt een webversie van een beeld: rechtop gedraaid, uitgesneden, zonder locatiegegevens.
// Gebruik: osascript -l JavaScript convert.js bron doel [links boven rechts onder]
ObjC.import('ImageIO'); ObjC.import('CoreGraphics'); ObjC.import('Foundation');
function run(a) {
  const url = p => $.NSURL.fileURLWithPath(p);
  const src = $.CGImageSourceCreateWithURL(url(a[0]), $());
  const upright = max => $.CGImageSourceCreateThumbnailAtIndex(src, 0, $({
    kCGImageSourceCreateThumbnailFromImageAlways: true,
    kCGImageSourceCreateThumbnailWithTransform: true,
    kCGImageSourceThumbnailMaxPixelSize: max }));
  let img = upright(4200);
  let w = $.CGImageGetWidth(img), h = $.CGImageGetHeight(img);
  if (a.length > 5) {
    const [l, t, r, b] = a.slice(2, 6).map(Number);
    img = $.CGImageCreateWithImageInRect(img, $.CGRectMake(Math.round(l*w), Math.round(t*h), Math.round((r-l)*w), Math.round((b-t)*h)));
    w = $.CGImageGetWidth(img); h = $.CGImageGetHeight(img);
  }
  const size = [];
  for (const [max, end, q] of [[2000, '.jpg', .82], [760, '-s.jpg', .76]]) {
    const k = Math.min(1, max / Math.max(w, h)), W = Math.round(w*k), H = Math.round(h*k);
    const ctx = $.CGBitmapContextCreate($(), W, H, 8, 0, $.CGColorSpaceCreateWithName($.kCGColorSpaceSRGB), 5);
    $.CGContextSetRGBFillColor(ctx, 1, 1, 1, 1);
    $.CGContextFillRect(ctx, $.CGRectMake(0, 0, W, H));
    $.CGContextSetInterpolationQuality(ctx, 3);
    $.CGContextDrawImage(ctx, $.CGRectMake(0, 0, W, H), img);
    const d = $.CGImageDestinationCreateWithURL(url(a[1] + end), $('public.jpeg'), 1, $());
    $.CGImageDestinationAddImage(d, $.CGBitmapContextCreateImage(ctx), $({ kCGImageDestinationLossyCompressionQuality: q }));
    if (!$.CGImageDestinationFinalize(d)) throw new Error('Opslaan lukte niet: ' + a[1]);
    size.push(W, H);
  }
  return size.slice(0, 2).join(' ');
}
