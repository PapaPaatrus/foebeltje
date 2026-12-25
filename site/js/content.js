// Haalt je werk en teksten op. Alles wat je wilt aanpassen staat in de map content/.
const get = name => fetch(`content/${name}.json`, { cache: 'no-cache' }).then(r => r.json());
export const load = async () => {
  const [works, site] = await Promise.all([get('works'), get('site')]);
  return { works: works.filter(w => !w.hidden && w.images.length), site };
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
