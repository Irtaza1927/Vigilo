// stops the microsoft store build early if the partner center values are still placeholders.
// the store rejects a package whose identity does not match the reserved app, so this saves a wasted upload.

import { readFileSync } from 'node:fs';

/** reads the appx block from package.json and lists any field that still holds a placeholder. */
function main() {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const appx = pkg.build?.appx ?? {};
  const fields = ['identityName', 'publisher', 'publisherDisplayName'];
  const missing = fields.filter((key) => typeof appx[key] !== 'string' || appx[key].includes('PASTE_'));
  if (missing.length) {
    console.error('Store build stopped. Copy these values from Partner Center > Product identity into package.json > build > appx:');
    for (const key of missing) console.error(`  - ${key}`);
    process.exit(1);
  }
  if (!/^CN=/.test(appx.publisher)) {
    console.error('Store build stopped. The publisher value must start with CN= exactly as Partner Center shows it.');
    process.exit(1);
  }
  console.log('Store identity looks complete.');
}

main();
