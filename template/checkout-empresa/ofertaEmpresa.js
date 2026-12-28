// Compara o total da compra com e sem o desconto de empresa.
// Os dois descontos vêm do servidor; aqui só se repete a soma que a loja faz no fechamento.

const centavos = valor => Math.round(valor * 100) / 100

const descontoDaResposta = (resultado = []) => resultado.reduce((maior, { validated, error, response }) => {
  const regra = validated && !error && response && response.discount_rule
  const valor = regra && regra.extra_discount ? regra.extra_discount.value : 0
  return valor > maior ? valor : maior
}, 0)

const totalComDesconto = (amount, desconto, forma) => {
  const total = centavos((amount.subtotal || 0) + (amount.freight || 0) - desconto)
  const regra = forma && forma.discount
  if (!regra || !(regra.value > 0)) return Math.max(total, 0)
  const aplicaEm = regra.apply_at || 'total'
  const base = aplicaEm === 'total' ? total : (amount[aplicaEm] || 0)
  const valor = regra.type === 'percentage' ? base * regra.value / 100 : Math.min(regra.value, base)
  return Math.max(centavos(total - centavos(valor)), 0)
}

const temDesconto = forma => Boolean(forma && forma.discount && forma.discount.value > 0)

const nomeDaForma = forma => {
  if (!forma) return ''
  if (/pix/i.test(forma.label || '')) return 'no Pix'
  const codigo = forma.payment_method && forma.payment_method.code
  return codigo === 'credit_card' ? 'no cartão' : `com ${forma.label}`
}

// Com uma forma escolhida, mostra o preço dela. Sem escolha, mostra o menor preço e, ao lado, o do cartão.
const montarOferta = ({ amount, descontoNormal, descontoEmpresa, formas = [], escolhida }) => {
  const daEmpresa = forma => totalComDesconto(amount, descontoEmpresa, forma)
  const forma = escolhida || formas.filter(temDesconto).sort((a, b) => daEmpresa(a) - daEmpresa(b))[0]
  const empresa = daEmpresa(forma)
  const normal = totalComDesconto(amount, descontoNormal, forma)
  const outra = !escolhida && forma && formas.find(f => !temDesconto(f))
  return {
    empresa,
    normal,
    economia: centavos(normal - empresa),
    onde: nomeDaForma(forma),
    outra: outra ? { valor: daEmpresa(outra), onde: nomeDaForma(outra) } : null
  }
}

export { descontoDaResposta, montarOferta }
