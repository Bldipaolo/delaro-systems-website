import { contactEnabled } from '../api/contact.js';
import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');
const entries = ['index.html', 'styles.css', 'script.js', 'assets', 'approach', 'capabilities', 'company', 'contact', 'terms', 'privacy'];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const entry of entries) {
  await cp(join(root, entry), join(dist, entry), { recursive: true });
}

// Keep unavailable forms out of the static HTML, including before JS loads.
if (!contactEnabled()) {
  const page = join(dist, 'contact', 'index.html');
  const source = await readFile(page, 'utf8');
  const disabled = source.replace(/<form[^>]+data-contact-form[\s\S]*?<\/form>/, `
    <section class="inquiry-form" aria-labelledby="contact-title">
      <div class="form-heading"><h2 id="contact-title">Contact form unavailable</h2></div>
      <p class="form-note">We can’t receive inquiries or privacy requests here yet. If you’re a client, you can send a private request from the <a href="https://delaro-systems-platform.vercel.app/account/legal">Legal Center</a>.</p>
      <p class="form-note"><a href="/privacy">Read the Privacy Notice</a></p>
    </section>`);
  if (disabled === source || disabled.includes('data-contact-form')) throw new Error('Failed to disable contact form');
  await writeFile(page, disabled);
}

console.log(`Built ${entries.length} source entries into dist/.`);
