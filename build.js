// node build.js  ->  index.html (one self-contained file)
const SRC = 'src', OUT = 'index.html';
const fs = require('fs'), es = require('esbuild');
const js = es.buildSync({entryPoints: [SRC + '/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2021', charset: 'ascii'}).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const f = (n, p, w) => `@font-face{font-family:'${n}';font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`, 'base64')})}`;
const css = [f('Berkshire Swash', 'berkshire-swash', 400), f('Kalam', 'kalam', 400), f('Figtree', 'figtree', 500), f('Figtree', 'figtree', 700)].join('\n');
fs.writeFileSync(OUT, fs.readFileSync(SRC + '/page.html', 'utf8').replaceAll('/*ICON*/', () => 'data:image/png;base64,' + fs.readFileSync('icon.png', 'base64')).replace('/*FONTS*/', () => css).replace('/*PHOTOS*/', () => { const u = n => 'data:image/webp;base64,' + fs.readFileSync('photos/' + n + '.webp', 'base64'); return `window.MAIN=${JSON.stringify(u('main'))};window.SIDE=${JSON.stringify(u('side'))};window.BOOK=${JSON.stringify([1, 2, 3, 4, 5].map(i => u('book' + i)))};window.LEAVES=${JSON.stringify(Array.from({length: 11}, (_, i) => u('leaf' + (i + 1))))}`; }).replace('/*JS*/', () => js));
