import { contactEnabled } from '../api/contact.js';
import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');
const pages = ['index.html', 'platform', 'onboarding', 'approach', 'capabilities', 'company', 'contact', 'terms', 'privacy'];
const entries = [...pages, 'styles.css', 'script.js', 'assets'];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const entry of entries) {
  await cp(join(root, entry), join(dist, entry), { recursive: true });
}

// Keep unavailable forms out of the static HTML, including before JS loads.
if (!contactEnabled()) {
  // When no inbox is configured, send prospects to preparation and clients to sign-in.
  for (const entry of pages) {
    const file = entry === 'index.html' ? join(dist, entry) : join(dist, entry, 'index.html');
    const html = await readFile(file, 'utf8');
    const ready = html
      .replace(/<a href="\/contact" class="button">Get in touch[\s\S]*?<\/a>/g, '')
      .replace('<div class="actions"><a class="login"', '<div class="actions"><a class="button"')
      .replace(/<a class="(button|inline)" href="\/contact"\s*>(?:Get in touch|Start a conversation)/g, '<a class="$1" href="/onboarding">Get started');
    if (!ready.includes('<div class="actions"><a class="button" href="https://delaro-systems-platform.vercel.app/login"'))
      throw new Error('Missing client sign-in on ' + entry);
    await writeFile(file, ready);
  }
  const page = join(dist, 'contact', 'index.html');
  const source = await readFile(page, 'utf8');
  const disabled = source.replace(/<form[^>]+data-contact-form[\s\S]*?<\/form>/, `
    <section class="inquiry-form" aria-labelledby="contact-title">
      <div class="form-heading"><h2 id="contact-title">Planning your first call?</h2></div>
      <p class="form-note"><a href="/onboarding">Start client onboarding</a> to prepare for a conversation or open your workspace.</p>
      <p class="form-note">We can’t receive inquiries or privacy requests here yet. If you’re a client, you can send a private request from the <a href="https://delaro-systems-platform.vercel.app/account/legal">Legal Center</a>.</p>
      <p class="form-note"><a href="/privacy">Read the Privacy Notice</a></p>
    </section>`);
  if (disabled === source || disabled.includes('data-contact-form')) throw new Error('Failed to disable contact form');
  await writeFile(page, disabled);
}

console.log(`Built ${entries.length} source entries into dist/.`);
