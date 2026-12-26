/**
 * Lista comprida vira botões por faixa: "8 a 24 mm", "25 a 42 mm"... e só as medidas da faixa aberta.
 * Até 45 opções cabem todas na tela e não há faixas.
 */
const MAXIMO_JUNTAS = 45
const POR_FAIXA = 16

const rotulo = (primeira, ultima) => {
  if (primeira === ultima) return primeira
  const [, unidade = ''] = primeira.match(/( mm|")$/) || []
  return `${unidade && ultima.endsWith(unidade) ? primeira.slice(0, -unidade.length) : primeira} a ${ultima}`
}

export default options => {
  if (options.length <= MAXIMO_JUNTAS) return []
  const total = Math.ceil(options.length / POR_FAIXA)
  return Array.from({ length: total }, (_, i) => {
    const parte = options.slice(Math.round(i * options.length / total), Math.round((i + 1) * options.length / total))
    return { label: rotulo(parte[0], parte[parte.length - 1]), options: parte }
  })
}
