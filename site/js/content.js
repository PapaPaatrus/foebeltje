// Haalt je werk en teksten op. Alles wat je wilt aanpassen staat in de map content/.
const get = name => fetch(`content/${name}.json`).then(r => r.json());
// Kan deze browser het zuinige beeldformaat (avif) aan? Anders gewoon jpg
let ext = '.jpg';
const light = () => new Promise(ok => {
  const i = new Image(); i.onload = () => { if (i.width) ext = '.avif'; ok(); }; i.onerror = ok;
  i.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAE1pUHJhdmlmbWlhZm1pZjEAAAFebWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAAOcGl0bQAAAAAAAQAAADhpaW5mAAAAAAACAAAAFWluZmUCAAAAAAEAAGF2MDEAAAAAFWluZmUCAAABAAIAAEV4aWYAAAAAGmlyZWYAAAAAAAAADmNkc2MAAgABAAEAAACBaXBycAAAAGBpcGNvAAAAE2NvbHJuY2x4AAIAAgAGgAAAAAxjbGxpAMsAQAAAABRpc3BlAAAAAAAAAAIAAAACAAAACWlyb3QAAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABlpcG1hAAAAAAAAAAEAAQaBAgMFhoQAAAAsaWxvYwAAAABEAAACAAEAAAABAAAB3AAAAB8AAgAAAAEAAAGOAAAATgAAAAFtZGF0AAAAAAAAAH0AAAAGRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAC0KADAAQAAAABAAAB3wAAAAASAAoMAAAAAAZ//AgQEDQgMg0QAdgA0000IAD/bSKA';
});
export const small = im => `${im.src}-s${ext}`;
export const large = im => `${im.src}${ext}`;
// De voorpagina haalt alles vers op; de andere pagina's gebruiken wat er al is en staan er dan meteen
export const load = async fresh => {
  const kept = !fresh && JSON.parse(sessionStorage.getItem('data') || 'null');
  if (kept) { ext = kept.ext; return kept; }
  const [works, site] = await Promise.all([get('works'), get('site'), light()]);
  const data = { works: works.filter(w => !w.hidden && w.images.length), site, ext };
  try { sessionStorage.setItem('data', JSON.stringify(data)); } catch {}
  return data;
};
export const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
export const kindName = (site, k) => site.kinds[k] ?? k;
export const workUrl = w => `work.html?w=${encodeURIComponent(w.slug)}`;

// Volgorde. Kleur: rood, oranje, geel, groen, blauw, paars, donker, licht, en dan weer rood. Een cirkel zonder einde.
const tone = ({ color: c }) => !c ? 900 : c[1] < 9 ? 400 + c[2] : (c[0] + 25) % 360;
export const orders = {
  Colour: works => [...works].sort((a, b) => tone(a) - tone(b)),
  Year: works => [...works].sort((a, b) => b.year - a.year),
};

export const contactLinks = site => {
  const { email, instagram, linkedin } = site.contact, out = [];
  if (email) out.push(el('a', { href: `mailto:${email}`, textContent: email }));
  if (instagram) out.push(el('a', { href: `https://instagram.com/${instagram}`, textContent: 'Instagram' }));
  if (linkedin) out.push(el('a', { href: `https://www.linkedin.com/in/${linkedin}/`, textContent: 'LinkedIn' }));
  return out;
};
