import { formatMoney } from '@ecomplus/utils'
import unidadeDeVenda, { contar } from './unidadeDeVenda'
import { getProgressiveDiscount, getProgressiveTiers, getProgressiveTotal } from './parseProgressiveDiscount'

const toCents = value => Math.round(value * 100)

/**
 * Aviso para levar a próxima faixa de quantidade
 * - próxima faixa sai igual ou mais barata que a quantidade atual: "Leve 100 e pague..."
 * - faltam até 20% para a próxima faixa: "Faltam 15 peças para 10% OFF"
 * Compara os totais em centavos, como aparecem na tela
 * @returns {Object|null} { quantity, text, isCheaper }
 */
export default ({ price, flags, quantity, minQuantity = 1, stock, unidade = unidadeDeVenda() }) => {
  const countPieces = n => contar(n, unidade)
  if (!(quantity >= minQuantity)) return null
  const next = getProgressiveTiers(price, flags, minQuantity).find(tier => tier.quantity > quantity)
  if (!next || (typeof stock === 'number' && next.quantity > stock)) return null

  const missing = next.quantity - quantity
  const nextTotal = getProgressiveTotal(price, flags, next.quantity)
  const saving = toCents(getProgressiveTotal(price, flags, quantity)) - toCents(nextTotal)
  if (saving >= 0) {
    const text = saving > 0
      ? `Leve ${next.quantity} e pague ${formatMoney(nextTotal)}. Você economiza ${formatMoney(saving / 100)} e leva ${countPieces(missing)} a mais.`
      : `Leve ${next.quantity} pelos mesmos ${formatMoney(nextTotal)}. ${missing === 1 ? 'É' : 'São'} ${countPieces(missing)} a mais.`
    return { quantity: next.quantity, text, isCheaper: true }
  }

  if (missing * 5 > next.quantity) return null
  const { type, value } = getProgressiveDiscount(flags, next.quantity)
  const label = type === '%' ? `${value}% OFF` : `${formatMoney(value)} OFF por ${unidade.um}`
  return {
    quantity: next.quantity,
    text: `${missing === 1 ? 'Falta' : 'Faltam'} ${countPieces(missing)} para ${label}`,
    isCheaper: false
  }
}
