import { TERMS_VERSION } from '../api/contact.js';
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const routes = ['index.html', 'platform/index.html', 'onboarding/index.html', 'approach/index.html', 'capabilities/index.html', 'company/index.html', 'contact/index.html', 'terms/index.html', 'privacy/index.html'];
const failures = [];
const titles = new Map();
const descriptions = new Map();

const recordUnique = (collection, value, route, label) => {
  if (!value) return;
  if (collection.has(value)) failures.push(`${route}: duplicate ${label} also used by ${collection.get(value)}`);
  else collection.set(value, route);
};

const verifyLocalReference = async (value, pageUrl, route) => {
  if (!value || /^(?:https?:|mailto:|tel:|data:|#)/.test(value) || value.startsWith('/api/')) return;
  const target = value.startsWith('/') ? new URL(value.slice(1), root) : new URL(value, pageUrl);
  const fragment = target.hash.slice(1);
  target.hash = '';
  target.search = '';
  try {
    await access(fileURLToPath(target));
    if (fragment) {
      const page = target.pathname.endsWith('.html') ? target : new URL(target.href.replace(/\/?$/, '/index.html'));
      const html = await readFile(page, 'utf8');
      if (!html.includes(`id="${fragment}"`)) failures.push(`${route}: broken destination ${value}`);
    }
  } catch {
    failures.push(`${route}: missing local reference ${value}`);
  }
};

for (const route of routes) {
  const url = new URL(route, root);
  const html = await readFile(url, 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  const duplicateIds = [...ids].filter((id) => html.match(new RegExp(`\\sid="${id}"`, 'g'))?.length > 1);
  if (duplicateIds.length) failures.push(`${route}: duplicate IDs ${duplicateIds.join(', ')}`);
  if (!/<html lang="en">/.test(html)) failures.push(`${route}: missing language`);
  if (!/<meta name="description"/.test(html)) failures.push(`${route}: missing description`);
  if (!/<meta name="viewport"/.test(html)) failures.push(`${route}: missing viewport metadata`);
  if (!/<meta property="og:title"/.test(html)) failures.push(`${route}: missing Open Graph title`);
  if (!/<meta property="og:description"/.test(html)) failures.push(`${route}: missing Open Graph description`);
  if (!/<meta property="og:type" content="website"/.test(html)) failures.push(`${route}: missing Open Graph type`);
  if (!/<link rel="icon"/.test(html)) failures.push(`${route}: missing favicon`);
  if (!/<main[^>]+id="main"/.test(html)) failures.push(`${route}: missing main landmark`);
  if (!/class="skip-link"/.test(html)) failures.push(`${route}: missing skip link`);
  if (!html.split('</header>')[0].includes('href="/onboarding"')) failures.push(route + ' needs onboarding in navigation');
  if (route === 'onboarding/index.html' && (!html.includes('href="https://delaro-systems-platform.vercel.app/overview"') || html.includes('<form')))
    failures.push('Onboarding must link to the private portal and avoid collecting information');
  if (!html.split('</header>')[0].includes('href="/platform"')) failures.push(route + ' needs platform in navigation');
  const footer = html.split('<footer')[1] ?? '';
  for (const link of ['/privacy', '/terms', '/onboarding', '/platform']) {
    if (!footer.includes(`href="${link}"`)) failures.push(`${route}: missing footer link to ${link}`);
  }
  if (route === 'terms/index.html' && !html.includes(`datetime="${TERMS_VERSION}"`))
    failures.push('Terms page and endpoint versions differ');
  if (route === 'contact/index.html') {
    const form = html.match(/<form[^>]+data-contact-form[\s\S]*?<\/form>/)?.[0] ?? '';
    const checkbox = form.match(/<input[^>]*name="termsVersion"[^>]*>/)?.[0] ?? '';
    if (!checkbox.includes(`value="${TERMS_VERSION}"`) || !checkbox.includes('required') ||
        !checkbox.includes('type="checkbox"') || checkbox.includes('checked')) failures.push('Invalid terms acceptance');
    if (!form.includes('href="/terms"') || !form.includes('href="/privacy#collection"'))
      failures.push('The inquiry form needs both notices');
  }

  const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.trim();
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1]?.trim();
  if (!title) failures.push(`${route}: missing title`);
  recordUnique(titles, title, route, 'title');
  recordUnique(descriptions, description, route, 'description');

  for (const match of html.matchAll(/href="#([^"]+)"/g)) {
    if (!ids.has(match[1])) failures.push(`${route}: broken fragment #${match[1]}`);
  }

  for (const image of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="[^"]*"/.test(image[0])) failures.push(`${route}: image missing alt attribute`);
    if (!/\bwidth="\d+"/.test(image[0]) || !/\bheight="\d+"/.test(image[0])) failures.push(`${route}: image missing intrinsic dimensions`);
  }

  const references = [
    ...[...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((match) => match[1]),
    ...[...html.matchAll(/\bsrcset="([^"]+)"/g)].flatMap((match) => match[1].split(',').map((candidate) => candidate.trim().split(/\s+/)[0])),
  ];
  await Promise.all(references.map((reference) => verifyLocalReference(reference, url, route)));
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log(`Linted ${routes.length} public routes.`);
