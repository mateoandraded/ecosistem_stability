import MarkdownIt from 'markdown-it'
import texmath from 'markdown-it-texmath'
import katex from 'katex'
import { readFileSync } from 'node:fs'

const markdown = new MarkdownIt().use(texmath, {
  engine: katex,
  delimiters: 'dollars',
})
export function renderProject() {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const sections = readme.split(/^## /m)
  const intro = sections[0]
    .replace(/^# EcoValle\s*/, '')
    .split(/^\*\*\[Ver la presentación/m)[0]
  const renderSection = (section) => markdown.render('## ' + section)

  return `
  <header class="masthead">
    <a class="wordmark" href="./">Eco<span>Valle</span></a>
    <a class="play" href="./">Jugar EcoValle</a>
  </header>
  <section class="intro">
    <h1>Aprender a predecir jugando</h1>
    ${markdown.render(intro)}
  </section>
  <section class="spread">
    <iframe title="Video del prototipo de EcoValle de 2024"
      src="https://www.youtube-nocookie.com/embed/RWOF3fjCQJU"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
    <div>${renderSection(sections[1])}</div>
  </section>
  <section class="spread gameplay">
    <div>${renderSection(sections[2].split(/^!\[/m)[0])}</div>
    <div class="photos">
      <figure><img src="/docs/media/ecovalle.jpg" alt="Tablero de EcoValle con animales y cartas"><figcaption>El valle al comienzo de una partida</figcaption></figure>
      <figure><img src="/docs/media/laboratorio.jpg" alt="Laboratorio con la red trófica y las poblaciones"><figcaption>La red y sus poblaciones en el Laboratorio</figcaption></figure>
    </div>
  </section>
  <article>${sections.slice(3).map(renderSection).join('')}</article>
`
}
