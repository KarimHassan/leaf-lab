import {readFile, writeFile} from 'node:fs/promises'
const file = path => new URL(path, import.meta.url)
const read = path => readFile(file(path), 'utf8')
const data = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile(file('../../' + path))).toString('base64')

// Reuse the exact deck, solver and scoring rules. The interface is local to this edition.
const engine = await read('../../nohumans/engine.js')
const code = "(() => {\n'use strict'\n" + engine + '\n' + await read('game.js') + '\n})()'
const css = (await read('style.css'))
  .replace('SPACEFONT', await data('space-grotesk-bold.ttf','font/ttf'))
  .replace('PIXELFONT', await data('silkscreen.ttf','font/ttf'))
const licenses = (await Promise.all(['LICENSE','SpaceGrotesk-LICENSE.txt','Silkscreen-LICENSE.txt']
  .map(f => read('../../' + f)))).join('\n')
if (licenses.includes('-->') || /<\/script/i.test(code)) throw Error('Unescaped closing tag')
const html = (await read('page.html'))
  .replaceAll('LEAFIMAGE', await data('leaf.svg','image/svg+xml'))
  .replaceAll('BLOOMIMAGE', await data('bloom.svg','image/svg+xml'))
  .replace('/*STYLE*/', () => css)
  .replace('/*CODE*/', () => code)
  .replace('<!--LICENSES-->', () => '<!--\n' + licenses + '-->')
if (Buffer.byteLength(html) >= 5000000) throw Error('Too large')
await writeFile(file('index.html'), html)
console.log('arcade/five/index.html', Buffer.byteLength(html), 'bytes')
