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
export const picture = im => el('img', {
  src: `${im.src}-s.jpg`, width: im.w, height: im.h, alt: '',
  className: im.w >= im.h ? 'lying' : 'standing',
});
export const tile = (w, site) => {
  const a = el('a', { className: 'tile', href: workUrl(w) },
    el('div', { className: 'frame' }, picture(w.images[0])),
    el('div', { className: 'cap' }, el('b', { textContent: w.title }),
      el('span', { textContent: `${kindName(site, w.kind)}, ${w.year}` })));
  a.dataset.kind = w.kind;
  return a;
};
export const contactLinks = site => {
  const { email, instagram } = site.contact, out = [];
  if (email) out.push(el('a', { href: `mailto:${email}`, textContent: email }));
  if (instagram) out.push(el('a', { href: `https://instagram.com/${instagram}`, textContent: 'Instagram' }));
  return out;
};
