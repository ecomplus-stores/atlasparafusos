/**
 * Unidade em que o produto é vendido, com a mesma sigla da Olist (UN, KG, MT, CT...).
 * Fica no produto da loja em metafields: { namespace: 'atlas', field: 'unidade_venda', value: 'KG' }
 * Sem esse campo, ou com sigla que não está aqui, vale "peça".
 */
const PECA = { um: 'peça', varios: 'peças', curta: 'un.', ehPeca: true }
const QUILO = { um: 'quilo', varios: 'quilos', curta: 'kg' }
const METRO = { um: 'metro', varios: 'metros', curta: 'm' }
const CENTO = { um: 'cento', varios: 'centos', curta: 'centos' }
const PAR = { um: 'par', varios: 'pares', curta: 'pares' }
const PACOTE = { um: 'pacote', varios: 'pacotes', curta: 'pacotes' }
const UNIDADES = {
  KG: QUILO,
  MT: METRO,
  M: METRO,
  CT: CENTO,
  CTO: CENTO,
  CENTO,
  ML: { um: 'milheiro', varios: 'milheiros', curta: 'milheiros' },
  JG: { um: 'jogo', varios: 'jogos', curta: 'jogos' },
  CJ: { um: 'conjunto', varios: 'conjuntos', curta: 'conjuntos' },
  KT: { um: 'kit', varios: 'kits', curta: 'kits' },
  PR: PAR,
  PAR,
  PT: PACOTE,
  PCT: PACOTE,
  CX: { um: 'caixa', varios: 'caixas', curta: 'caixas' },
  RL: { um: 'rolo', varios: 'rolos', curta: 'rolos' },
  LT: { um: 'lata', varios: 'latas', curta: 'latas' }
}

export const contar = (n, unidade) => `${n} ${n === 1 ? unidade.um : unidade.varios}`

// "1 rolo", "3 rolos", mas sempre "kg", "m" e "un."
export const contarCurto = (n, { um, varios, curta }) => `${n} ${n === 1 && curta === varios ? um : curta}`

export default product => {
  const campo = ((product && product.metafields) || [])
    .find(({ namespace, field }) => namespace === 'atlas' && field === 'unidade_venda')
  return (campo && UNIDADES[String(campo.value).trim().toUpperCase()]) || PECA
}
