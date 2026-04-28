import { minify } from 'html-minifier-terser'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

const SRC = 'index.html'
const OUT_DIR = 'dist'
const OUT_HTML = `${OUT_DIR}/index.min.html`
const OUT_GZ = `${OUT_DIR}/index.min.html.gz`
const OUT_HEADER = `${OUT_DIR}/index_html.h`

await mkdir(OUT_DIR, { recursive: true })

const raw = await readFile(SRC, 'utf8')

const min = await minify(raw, {
  collapseWhitespace: true,
  collapseInlineTagWhitespace: true,
  removeComments: true,
  removeAttributeQuotes: true,
  removeRedundantAttributes: true,
  removeOptionalTags: true,
  minifyCSS: true,
  minifyJS: true,
  useShortDoctype: true,
  sortAttributes: true,
  sortClassName: true,
})

const gz = gzipSync(Buffer.from(min), { level: 9 })

await writeFile(OUT_HTML, min)
await writeFile(OUT_GZ, gz)

let body = ''
for (let i = 0; i < gz.length; i++) {
  if (i % 16 === 0) body += '\n  '
  body += '0x' + gz[i].toString(16).padStart(2, '0') + ','
}

const header = `// auto-generated from ${SRC} — do not edit
#pragma once
#include <pgmspace.h>

const unsigned char INDEX_HTML_GZ[] PROGMEM = {${body}
};
const unsigned int INDEX_HTML_GZ_LEN = ${gz.length};
`

await writeFile(OUT_HEADER, header)

const pct = (n, base) => ((1 - n / base) * 100).toFixed(1) + '%'
console.log(`raw    ${raw.length.toString().padStart(6)} B`)
console.log(`min    ${min.length.toString().padStart(6)} B   (-${pct(min.length, raw.length)})`)
console.log(`gzip   ${gz.length.toString().padStart(6)} B   (-${pct(gz.length, raw.length)})`)
console.log(`\nwrote ${OUT_HTML}`)
console.log(`wrote ${OUT_GZ}`)
console.log(`wrote ${OUT_HEADER}`)
