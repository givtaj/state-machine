// The swatches link labels in the collection and the exhibit picker.
// Only the current exhibit's display face travels with a lesson.
export const editions = {
  turing:        { font: 'eb-garamond',      weight: 500, ink: '#812d26', paper: '#f5efdf' },
  growing:       { font: 'josefin-sans',     weight: 700, ink: '#074546', paper: '#f3d392' },
  post:          { font: 'archivo-black',    weight: 400, ink: '#ac301e', paper: '#ffdfa2' },
  shannon:       { font: 'barlow-condensed', weight: 600, ink: '#143f73', paper: '#def1f7' },
  neurons:       { font: 'ibm-plex-mono',    weight: 500, ink: '#102d29', paper: '#9ff3bb' },
  kleene:        { font: 'special-elite',    weight: 400, ink: '#173e62', paper: '#fff2cd' },
  huffman:       { font: 'oswald',           weight: 600, ink: '#112c30', paper: '#ffce43' },
  mealy:         { font: 'fraunces',         weight: 700, ink: '#77223a', paper: '#ffdcce' },
  moore:         { font: 'jost',             weight: 500, ink: '#2c514a', paper: '#d9ebe1' },
  'rabin-scott': { font: 'libre-franklin',   weight: 800, ink: '#bc2b1d', paper: '#fffdfa' },
}

export function swatch(key) {
  const { ink, paper } = editions[key]
  return `--jacket:${ink};--label:${paper}`
}
