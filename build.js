// Build: inlines styles + engine + data + app into one self-contained dist/index.html
// Usage: node build.js
'use strict';
const fs = require('fs');
const path = require('path');
const r = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const html = r('index.template.html')
  .replace('/*__STYLES__*/', () => r('styles.css'))
  .replace('/*__ENGINE__*/', () => r('engine.js'))
  .replace('/*__DATA__*/', () => r('data.js'))
  .replace('/*__APP__*/', () => r('app.js'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('Built dist/index.html (' + Math.round(html.length / 1024) + ' KB)');
