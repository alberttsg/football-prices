// Genera data/players.json (jugadores de fútbol americano) a partir de la lista de jugadores de nflverse
// (github.com/nflverse/nflverse-data, datos públicos). Se ejecuta a mano de vez en cuando (al empezar cada
// temporada y después del draft, para los rookies nuevos):
//   node players.mjs
// Formato: [[nombre, slug, activo], ...] ordenado por slug
//
// Entran todos los jugadores que han estado en la NFL (también los retirados: las cartas vintage se venden) y los
// elegidos en el draft aunque aún no hayan jugado.
// activo: ha jugado esta temporada o la anterior, o es de uno de los últimos DRAFT_YEARS drafts

import { writeFile } from 'node:fs/promises'
import { slugify } from './cardParser.js'

const PLAYERS_URL = 'https://github.com/nflverse/nflverse-data/releases/download/players/players.csv'
const DRAFT_YEARS = 2

// nflverse empieza en 1974: las leyendas de antes (cartas vintage con mucho mercado) se añaden a mano
const LEGENDS = [
  'Johnny Unitas', 'Jim Brown', 'Bart Starr', 'Dick Butkus', 'Gale Sayers', 'Joe Namath', 'Vince Lombardi',
  'Red Grange', 'Bronko Nagurski', 'Jim Thorpe', 'Sammy Baugh', 'Otto Graham', 'Paul Hornung', 'Frank Gifford',
  'Y.A. Tittle', 'Bobby Layne', 'Norm Van Brocklin', 'Sid Luckman', 'Don Hutson', 'Chuck Bednarik', 'Ray Nitschke',
  'Deacon Jones', 'Dick Lane', 'Lance Alworth', 'Raymond Berry', 'Lenny Moore', 'Jim Taylor', 'Forrest Gregg',
  'Bob Lilly', 'Merlin Olsen', 'Mike Ditka', 'John Mackey', 'Gino Marchetti', 'Sam Huff', 'Tom Landry',
  'Doak Walker', 'Elroy Hirsch', 'Hugh McElhenny', 'Ollie Matson', 'Steve Van Buren', 'Marion Motley',
  'Joe Perry', 'Night Train Lane', 'Willie Davis', 'Herb Adderley', 'Willie Wood', 'Jim Otto', 'Len Dawson',
  'George Blanda', 'Paul Brown', 'Leo Nomellini', 'Fran Tarkenton', 'Sonny Jurgensen', 'Bob Hayes',
  'Brian Piccolo', 'Floyd Little', 'Larry Csonka', 'Alan Page', 'Joe Greene', 'Roger Staubach', 'O.J. Simpson',
  'Terry Bradshaw', 'Franco Harris', 'Jack Lambert', 'Jack Ham', 'Mel Blount', 'Lynn Swann', 'Ken Stabler',
  'Bob Griese', 'Daryle Lamonica', 'John Brodie', 'Roman Gabriel', 'Gene Upshaw', 'Art Shell', 'Fred Biletnikoff',
]

// Temporada actual: la NFL empieza en septiembre
const now = new Date()
const season = now.getUTCMonth() >= 8 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
const lastDraft = now.getUTCMonth() >= 4 ? now.getUTCFullYear() : now.getUTCFullYear() - 1

// CSV con comillas (las URL de las fotos llevan comas)
const parseCsv = (text) => {
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if(quoted){
      if(c === '"' && text[i + 1] === '"'){ field += '"'; i++ }
      else if(c === '"') quoted = false
      else field += c
    } else if(c === '"') quoted = true
    else if(c === ','){ row.push(field); field = '' }
    else if(c === '\n'){ row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = '' }
    else field += c
  }
  if(field || row.length){ row.push(field); rows.push(row) }
  return rows
}

const main = async () => {
  const res = await fetch(PLAYERS_URL)
  if(!res.ok) throw new Error(`${res.status} ${PLAYERS_URL}`)
  const [header, ...rows] = parseCsv(await res.text())
  const col = Object.fromEntries(header.map((name, index) => [name, index]))

  // slug -> { name, active, rank }: con el mismo nombre se queda el que está en activo y después el de la carrera
  // más larga (el más conocido, el de las cartas)
  const bySlug = new Map()
  let drafted = 0

  for (const row of rows) {
    const name = String(row[col.display_name] || '').replace(/\s+/g, ' ').trim()
    const slug = slugify(name)
    if(!slug) continue

    const first = Number(row[col.rookie_season]) || null
    const last = Number(row[col.last_season]) || null
    const draftYear = Number(row[col.draft_year]) || null
    // Sin temporadas en la NFL: solo entran los elegidos en el draft
    if(!first && !draftYear) continue
    if(!first) drafted++

    const active = (last && last >= season - 1) || (draftYear && draftYear > lastDraft - DRAFT_YEARS) ? 1 : 0
    const rank = active * 1e6 + (first && last ? last - first + 1 : 0) * 10 + (Number(row[col.years_of_experience]) || 0)
    const current = bySlug.get(slug)
    if(!current || rank > current.rank) bySlug.set(slug, { name, active, rank })
  }

  // Leyendas que no están en nflverse (las que sí están ya tienen su fila)
  for (const name of LEGENDS) {
    const slug = slugify(name)
    if(!bySlug.has(slug)) bySlug.set(slug, { name, active: 0, rank: 0 })
  }

  const players = [...bySlug.entries()]
    .map(([slug, e]) => [e.name, slug, e.active])
    .sort((a, b) => a[1].localeCompare(b[1]))

  await writeFile('data/players.json', `[\n${players.map(e => JSON.stringify(e)).join(',\n')}\n]\n`)
  console.log(`${players.length} jugadores (${drafted} del draft sin jugar aún; ${players.filter(e => e[2]).length} en activo)`)
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
