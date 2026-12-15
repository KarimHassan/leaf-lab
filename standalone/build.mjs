import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const project = resolve(here, '..')
const output = resolve(project, '..', 'leaf-lab-aog.html')
const read = file => readFile(resolve(project, file), 'utf8')
const data = async (file, type) => `data:${type};base64,${(await readFile(resolve(project, file))).toString('base64')}`

let css = await read('style.css')
for (const [file, value] of await Promise.all([
  'chinese.ttf', 'prompt-cn.ttf', 'silkscreen.ttf', 'space-grotesk-bold.ttf'
].map(async file => [file, await data(file, 'font/ttf')]))) {
  const expression = new RegExp(`url\\(${file.replaceAll('.', '\\.')}([^)]*)\\)`, 'g')
  if (!expression.test(css)) throw new Error(`Missing font reference: ${file}`)
  css = css.replace(expression, () => `url('${value}')`)
}
css += '\n' + await read('standalone/standalone.css')
const script = await read('standalone/game.js')
const notices = await Promise.all(['LICENSE', 'NotoSansSC-LICENSE.txt', 'Silkscreen-LICENSE.txt', 'SpaceGrotesk-LICENSE.txt']
  .map(async file => `\n--- ${file} ---\n${await read(file)}`))
const licences = notices.join('\n')
if (licences.includes('-->')) throw new Error('A license contains an HTML comment terminator')

let html = await read('standalone/template.html')
for (const [marker, content] of [
  ['/*__STYLE__*/', css.replaceAll('</style', '<\\/style')],
  ['/*__LEAF__*/', await data('leaf.svg', 'image/svg+xml')],
  ['<!--__LICENSES__-->', `<!--${licences}\n-->`],
  ['/*__SCRIPT__*/', script.replaceAll('</script', '<\\/script')]
]) {
  if (!html.includes(marker)) throw new Error(`Missing template marker: ${marker}`)
  html = html.replace(marker, () => content)
}
if (Buffer.byteLength(html) > 5 * 1024 * 1024) throw new Error('HTML exceeds the platform’s 5 MB limit')
await writeFile(output, html)
console.log(`Built ${output} (${Buffer.byteLength(html)} bytes)`)
