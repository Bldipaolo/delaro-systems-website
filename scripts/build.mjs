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
      .replace('<a href="/contact">Contact</a>', '<a href="https://delaro-systems-platform.vercel.app/help">Client support</a>')
      .replace('<a href="/contact">Get in touch</a>', '<a href="/contact">Contact options</a>')
      .replace('>contact Delaro Systems</a>', '>see contact options</a>')
      .replace('>Send a privacy request to Delaro Systems</a>', '>See privacy contact options</a>')
      .replace('<h2 id="collection-title">What we collect and why</h2>',
        '$&<p>The public form is currently closed. The following descriptions of inquiries and privacy requests apply when the form is available.</p>')
      .replace(/<a href="\/contact" class="button">Get in touch[\s\S]*?<\/a>/g, '')
      .replace('<div class="actions"><a class="login"', '<div class="actions"><a class="button"')
      .replace(/<a class="(button|inline)" href="\/contact"\s*>(?:Get in touch|Start a conversation)/g, '<a class="$1" href="/onboarding">Get started');
    if (!ready.includes('<div class="actions"><a class="button" href="https://delaro-systems-platform.vercel.app/login"'))
      throw new Error('Missing client sign-in on ' + entry);
    await writeFile(file, ready);
  }
  const page = join(dist, 'contact', 'index.html');
  const source = await readFile(page, 'utf8');
  const disabled = source
    .replaceAll('Tell Delaro Systems which operational challenge is costing your team time, capacity, or revenue.', 'Prepare for your first conversation with Delaro or get help with your client workspace.')
    .replace('Let’s talk<br><em>operations.</em>', 'Contact<br><em>options.</em>')
    .replace(/(<div class="invitation">[\s\S]*?<p>).*?<\/p>/, '$1Our public form is closed. Existing clients can still reach the Delaro team through their workspace.</p>')
    .replace(/<form[^>]+data-contact-form[\s\S]*?<\/form>/, `
    <section class="inquiry-form" aria-labelledby="contact-title">
      <div class="form-heading"><h2 id="contact-title">How can we help?</h2></div>
      <p class="form-note"><a href="/onboarding">Prepare for your first call</a> with our client onboarding guide.</p>
      <p class="form-note"><a href="https://delaro-systems-platform.vercel.app/help">Get client support</a> for a workflow issue or a change request.</p>
      <p class="form-note"><a href="https://delaro-systems-platform.vercel.app/account/legal#requests">Send a private request</a> through the Legal center with your client login.</p>
      <p class="form-note"><a href="/privacy">Read the Privacy Notice</a></p>
    </section>`);
  if (disabled === source || disabled.includes('data-contact-form')) throw new Error('Failed to disable contact form');
  await writeFile(page, disabled);
}

console.log(`Built ${entries.length} source entries into dist/.`);
