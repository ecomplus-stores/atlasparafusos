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

// polegada e milímetro não ficam na mesma faixa
const porUnidade = options => {
  const polegada = options.filter(text => /"$/.test(text))
  const outras = options.filter(text => !/"$/.test(text))
  return [polegada, outras].filter(lista => lista.length)
}

export default options => {
  if (options.length <= MAXIMO_JUNTAS) return []
  return porUnidade(options).reduce((faixas, lista) => {
    const total = Math.ceil(lista.length / POR_FAIXA)
    for (let i = 0; i < total; i++) {
      const parte = lista.slice(Math.round(i * lista.length / total), Math.round((i + 1) * lista.length / total))
      faixas.push({ label: rotulo(parte[0], parte[parte.length - 1]), options: parte })
    }
    return faixas
  }, [])
}
