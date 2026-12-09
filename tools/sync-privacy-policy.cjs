const {readFileSync, writeFileSync} = require('node:fs');
const {resolve} = require('node:path');

const publicPage = readFileSync(resolve(__dirname, '../privacy.html'), 'utf8');
const indexPath = resolve(__dirname, '../index.html');
const index = readFileSync(indexPath, 'utf8');
const article = publicPage.match(/^    <article class="privacy-content">[\s\S]*?^    <\/article>$/m)?.[0];
const template = /<template id="privacy-policy-content">[\s\S]*?<\/template>/;

if (!article || !template.test(index)) throw new Error('The privacy policy article or app template is missing.');

const updated = index.replace(template, () => `<template id="privacy-policy-content">\n${article}\n</template>`);
if (updated !== index) {
  if (process.argv.includes('--check')) {
    console.error('Run node tools/sync-privacy-policy.cjs to update the in-app privacy policy.');
    process.exitCode = 1;
  } else {
    writeFileSync(indexPath, updated);
  }
}
