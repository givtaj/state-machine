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
  ['print-queue', null, 'The print queue'],
].map(([id, year, title]) => ({
  file: id + '.html', year, title,
  number: year ? id.slice(0, 2) : 'Lab',
  key: year ? id.slice(3) : id,
}))

export const menu = course.map(({ file, year, title, number }) =>
  `<a href="${file}"><span>${number}</span> ${title}<small>${year ?? 'Practice'}</small></a>`
).join('\n')

export function footer(index) {
  const previous = course[index - 1]
  const next = course[index + 1]
  return `<footer class="next-lesson">
    <a href="${previous.file}" aria-label="Previous lesson, ${previous.title}"><svg class="icon"><use href="#left"/></svg>Lesson ${previous.number}</a>
    <a href="${next.file}"><span>${next.year ? 'Lesson ' + next.number : 'Practice lab'}</span>${next.title} <svg class="icon"><use href="#arrow"/></svg></a>
  </footer>`
}
