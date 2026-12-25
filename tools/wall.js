// Maakt één klein vel van 54 werken (site/art/wall.jpg): dat zie je in de jongen op de voorpagina.
// Gebruik: osascript -l JavaScript wall.js doel beeld1 beeld2 ...
ObjC.import('ImageIO'); ObjC.import('CoreGraphics'); ObjC.import('Foundation');
function run(a) {
  const W = 204, H = 136, N = 6, M = 9, url = p => $.NSURL.fileURLWithPath(p);
  const ctx = $.CGBitmapContextCreate($(), W * N, H * M, 8, 0, $.CGColorSpaceCreateWithName($.kCGColorSpaceSRGB), 5);
  $.CGContextSetInterpolationQuality(ctx, 3);
  a.slice(1).forEach((p, k) => {
    const im = $.CGImageSourceCreateImageAtIndex($.CGImageSourceCreateWithURL(url(p), $()), 0, $());
    const iw = $.CGImageGetWidth(im), ih = $.CGImageGetHeight(im), x = k % N * W, y = (M - 1 - Math.floor(k / N)) * H;
    const z = Math.max(W / (iw * .84), H / (ih * .84));                 // rand eraf, dan blijft er kleur over
    $.CGContextSaveGState(ctx); $.CGContextClipToRect(ctx, $.CGRectMake(x, y, W, H));
    $.CGContextDrawImage(ctx, $.CGRectMake(x + W / 2 - iw * z / 2, y + H / 2 - ih * z / 2, iw * z, ih * z), im);
    $.CGContextRestoreGState(ctx);
  });
  const d = $.CGImageDestinationCreateWithURL(url(a[0]), $('public.jpeg'), 1, $());
  $.CGImageDestinationAddImage(d, $.CGBitmapContextCreateImage(ctx), $({ kCGImageDestinationLossyCompressionQuality: .36 }));
  if (!$.CGImageDestinationFinalize(d)) throw new Error('Opslaan lukte niet');
}
