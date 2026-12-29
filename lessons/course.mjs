import { swatch } from './museum/editions.mjs'

// A chronological selection. Turing's two examples share a paper and a date.
export const course = [
  ['01-turing', 1936, 'Turing’s paper machine'],
  ['02-growing', 1936, 'Turing’s second machine'],
  ['03-post', 1936, 'Emil Post’s worker'],
  ['04-shannon', 1937, 'Shannon’s combination lock'],
  ['05-neurons', 1943, 'McCulloch and Pitts’ neuron'],
  ['06-kleene', 1951, 'Kleene’s patterns'],
  ['07-huffman', 1954, 'Huffman’s flow table'],
  ['08-mealy', 1955, 'The Mealy machine'],
  ['09-moore', 1956, 'Moore’s mystery box'],
  ['10-rabin-scott', 1959, 'Rabin and Scott’s paths'],
].map(([id, year, title]) => ({
  file: id + '.html', year, title,
  number: id.slice(0, 2),
  key: id.slice(3),
}))

export const menu = course.map(({ key, file, year, title, number }) =>
  `<a href="${file}"><span style="${swatch(key)}">${number}</span> ${title}<small>${year}</small></a>`
).join('\n')

export function footer(index) {
  const previous = course[index - 1]
  const next = course[index + 1] ?? course[0]
  return `<footer class="next-lesson">
    <a href="${previous.file}" aria-label="Previous lesson, ${previous.title}"><svg class="icon"><use href="#left"/></svg>Lesson ${previous.number}</a>
    <a href="${next.file}"><span>${next === course[0] ? 'Back to ' : ''}Lesson ${next.number}</span>${next.title} <svg class="icon"><use href="#arrow"/></svg></a>
  </footer>`
}
