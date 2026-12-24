/**
 * Põe as medidas em ordem de tamanho, e não de texto: 1/4" antes de 5/16", 1.1/2" antes de 2".
 * Vale para medida, bitola, comprimento e chave; as outras escolhas ficam como vieram.
 */
const GRIDS = ['measure', 'bitola', 'comprimento', 'chave']

const numeros = text => {
  const list = []
  text.replace(/(\d+)[. ](\d+)\/(\d+)|(\d+)\/(\d+)|\d+(?:[.,]\d+)?/g, (all, inteiro, a, b, c, d) => {
    list.push(inteiro ? Number(inteiro) + a / b : c ? c / d : Number(all.replace(',', '.')))
  })
  return list
}

export const ordenarMedidas = options => {
  const list = options.map((text, index) => ({ text, index, n: numeros(text) }))
  if (list.some(({ n }) => !n.length)) return options
  return list.sort((x, y) => {
    for (let i = 0; i < Math.min(x.n.length, y.n.length); i++) {
      if (x.n[i] !== y.n[i]) return x.n[i] - y.n[i]
    }
    return x.n.length - y.n.length || x.index - y.index
  }).map(({ text }) => text)
}

export default grids => Object.keys(grids).reduce((sorted, grid) => {
  sorted[grid] = GRIDS.includes(grid) ? ordenarMedidas(grids[grid]) : grids[grid]
  return sorted
}, {})
