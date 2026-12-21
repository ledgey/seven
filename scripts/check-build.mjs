import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = 'https://seven-coffee.com';
const routes = ['/', '/belfast/', '/our-story/', '/uphall/'];
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]).sort(),
  routes.map(route => base + route));
assert((await readFile('dist/robots.txt', 'utf8')).includes('Sitemap: ' + base + '/sitemap.xml'));

const html = await readFile('dist/index.html', 'utf8');
const titles = new Set();
const descriptions = new Set();
for (const route of routes) {
  const page = await readFile('dist' + route + 'index.html', 'utf8');
  assert(!page.includes('{%'), 'Unconverted Django template tag');
  const ids = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  for (const [, value] of page.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    if (value.startsWith('/#')) {
      assert(html.includes('id="' + value.slice(2) + '"'), 'Missing homepage anchor ' + value);
    } else if (value.startsWith('#') && value.length > 1) {
      assert(ids.has(value.slice(1)), 'Missing anchor ' + value);
    } else if (value.startsWith('/')) {
      await access(resolve('dist', value.slice(1) + (value.endsWith('/') ? 'index.html' : '')));
    }
  }
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  titles.add(page.match(/<title>(.+?)<\/title>/)[1]);
  descriptions.add(page.match(/<meta name="description" content="([^"]+)"/)[1]);
  assert(page.includes('<link rel="canonical" href="' + base + route + '"'));
  const data = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.url, base + route);
  if (route === '/') continue;
  if (route === '/our-story/') {
    assert.equal(data['@type'], 'AboutPage');
    assert(page.includes('Good coffee.<br>Happy days.'));
    assert(html.includes('href="/our-story/"'));
    continue;
  }

  assert(html.includes('href="' + route + '"'));
  assert.equal(data['@type'], 'CafeOrCoffeeShop');
  assert.equal(data.address.addressLocality.toLowerCase(), route.slice(1, -1));
  const {streetAddress, addressLocality, postalCode} = data.address;
  const address = '<address>' + streetAddress + '<br>' + addressLocality + ', ' + postalCode + '</address>';
  assert.deepEqual(data.openingHoursSpecification.map(h => [h.dayOfWeek, h.opens, h.closes]), [
    [['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], '07:30', '15:00'],
    [['Sunday'], '08:30', '15:00']
  ]);
  assert.equal(data.sameAs.length, 2);
  for (const document of [html, page]) {
    const body = document.split('<body>')[1];
    assert(body.includes(address), 'Check address for ' + route);
    assert(body.includes('Monday–Saturday <span>7.30am–3pm</span><br>Sunday <span>8.30am–3pm</span>'));
    for (const url of [...data.sameAs, data.hasMap]) {
      assert(body.includes('href="' + url.replaceAll('&', '&amp;') + '"'), 'Missing link ' + url);
    }
  }
}
assert.equal(titles.size, routes.length);
assert.equal(descriptions.size, routes.length);
assert(html.includes('27 West Main Street') && html.includes('EH52 5DN'));
assert.equal((html.match(/7\.30am–3pm/g) || []).length, 2);
assert.equal((html.match(/8\.30am–3pm/g) || []).length, 2);
for (const profile of ['seven_belfast/', 'sevencoffeebelfast', 'seven_coffee_west_lothian/', 'facebook.com/profile.php?id=61595368988527']) {
  assert(html.includes(profile), `Missing social profile ${profile}`);
}
assert(html.includes('Always dog friendly.'));
assert(html.includes('Irish and local suppliers'));
console.log('PASS: sitemap, metadata, shop structured data, built assets, section links, both locations, hours and social profiles');
