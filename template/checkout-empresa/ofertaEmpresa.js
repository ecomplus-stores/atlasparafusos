import { modules } from '@ecomplus/client'

// Compara o total da compra com e sem o desconto de empresa.
// Os dois descontos vêm do servidor; aqui só se repete a soma que a loja faz no fechamento.

const centavos = valor => Math.round(valor * 100) / 100

const descontoDaResposta = (resultado = []) => resultado.reduce((maior, { validated, error, response }) => {
  const regra = validated && !error && response && response.discount_rule
  const valor = regra && regra.extra_discount ? regra.extra_discount.value : 0
  return valor > maior ? valor : maior
}, 0)

// Com o código de aceite, o servidor soma o desconto de empresa; sem ele, só o de quantidade.
const buscarDesconto = ({ coupon, customer, items, amount, modulesPayload }) => {
  const { _id, display_name: name, doc_number: doc } = customer
  const comprador = { doc_number: doc }
  if (_id) comprador._id = _id
  if (name) comprador.display_name = name
  const { subtotal, freight } = amount
  const data = {
    ...modulesPayload,
    amount: { subtotal, freight, total: subtotal + freight },
    items,
    customer: comprador
  }
  if (coupon) data.discount_coupon = coupon
  return modules({ url: '/apply_discount.json', method: 'POST', data })
    .then(({ data }) => descontoDaResposta(data.result))
}

const totalComDesconto = (amount, desconto, forma) => {
  const { subtotal = 0, freight = 0 } = amount
  const regra = forma && forma.discount
  const cheio = centavos(subtotal + freight)
  if (!regra || !(regra.value > 0)) return Math.max(centavos(cheio - desconto), 0)
  const aplicaEm = regra.apply_at || 'total'
  const base = aplicaEm === 'total' ? centavos(cheio - desconto) : (amount[aplicaEm] || 0)
  const valor = centavos(regra.type === 'percentage' ? base * regra.value / 100 : Math.min(regra.value, base))
  // O Pix sai do preço cheio dos produtos; o servidor reduz os outros descontos na mesma proporção.
  // Assim embalagem, CNPJ e Pix ficam em sequência, e o frete entra inteiro no fim.
  const emSequencia = aplicaEm === 'subtotal' && valor < subtotal
  const outros = emSequencia ? centavos(desconto * (1 - valor / subtotal)) : desconto
  return Math.max(centavos(cheio - outros - valor), 0)
}

const temDesconto = forma => Boolean(forma && forma.discount && forma.discount.value > 0)

const nomeDaForma = forma => {
  if (!forma) return ''
  if (/pix/i.test(forma.label || '')) return 'no Pix'
  const codigo = forma.payment_method && forma.payment_method.code
  return codigo === 'credit_card' ? 'no cartão' : `com ${forma.label}`
}

// Passo a passo do preço cheio até o preço de empresa. A soma das linhas é o total mostrado.
const montarLinhas = ({ amount, descontoNormal, descontoEmpresa, forma, total }) => {
  const { subtotal = 0, freight = 0 } = amount
  const regra = forma && forma.discount
  const percentual = regra && regra.type === 'percentage' ? ` (${String(regra.value).replace('.', ',')}%)` : ''
  return [
    { tipo: 'cheio', nome: 'Preço cheio', valor: subtotal },
    { tipo: 'quantidade', nome: 'Desconto por quantidade', valor: -descontoNormal },
    { tipo: 'empresa', nome: 'Desconto de empresa', valor: -centavos(descontoEmpresa - descontoNormal) },
    { tipo: 'pagamento', nome: `Desconto ${nomeDaForma(forma)}${percentual}`, valor: -centavos(subtotal + freight - descontoEmpresa - total) },
    { tipo: 'frete', nome: 'Frete', valor: freight }
  ].filter(({ valor }) => valor)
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
    descontoTotal: centavos((amount.subtotal || 0) + (amount.freight || 0) - empresa),
    linhas: montarLinhas({ amount, descontoNormal, descontoEmpresa, forma, total: empresa }),
    onde: nomeDaForma(forma),
    outra: outra ? { valor: daEmpresa(outra), onde: nomeDaForma(outra) } : null
  }
}

export { buscarDesconto, descontoDaResposta, montarOferta }
