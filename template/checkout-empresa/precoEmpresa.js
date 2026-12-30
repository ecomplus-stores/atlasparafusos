// Preço de empresa na página do produto. É só a apresentação: quem dá o desconto é o servidor, no fechamento.
import { ehEmpresa, temInscricaoEstadual } from './clienteEmpresa'

const URL_REGRAS = 'https://descontos.atlasparafusos.com.br/regras'

// Percentual, categorias e códigos fora vêm do aplicativo de descontos, que segue o portal de gestão.
// Sem resposta não há oferta na página: com o aplicativo fora do ar, o desconto também não sairia no fechamento.
let pedido
const buscarRegras = () => {
  if (!pedido) {
    pedido = fetch(URL_REGRAS)
      .then(resposta => {
        if (!resposta.ok) throw new Error(`Regras de empresa: ${resposta.status}`)
        return resposta.json()
      })
      .catch(err => {
        pedido = null
        throw err
      })
  }
  return pedido
}

const centavos = valor => Math.round((valor + Number.EPSILON) * 100) / 100

// Percentual de empresa deste código. O próprio dele, mudado no portal, vale mais que o geral e que a lista de fora.
const percentualDeEmpresa = (produto, sku, regras, regraDoProduto) => {
  if (!regras || !regras.ativo_empresa) return 0
  if (regraDoProduto && regraDoProduto.cnpj !== undefined) return regraDoProduto.cnpj
  const participa = !regras.skus_fora.includes(String(sku)) &&
    ((produto && produto.categories) || []).some(({ _id }) => regras.categorias.includes(_id))
  return participa ? regras.percentual_empresa : 0
}

// CPF não vê a oferta; sem identificação, ela convida a entrar com o CNPJ.
const situacaoDoCliente = cliente => {
  if (ehEmpresa(cliente)) return temInscricaoEstadual(cliente) ? 'empresa' : 'falta-inscricao'
  return cliente && cliente.registry_type === 'p' ? 'cpf' : 'visitante'
}

// normal: total da quantidade escolhida, já com o desconto por quantidade. cheio: o mesmo total sem ele.
const montarPreco = ({ normal, cheio, quantidade, percentual, descontoPix }) => {
  const total = centavos(normal * (1 - percentual / 100))
  const { type, value, min_amount: minimo, apply_at: aplicaEm } = descontoPix || {}
  const temPix = value > 0 && type === 'percentage' && !(minimo > total)
  // no subtotal, a loja calcula o Pix sobre o preço cheio dos produtos, sem o frete
  const basePix = aplicaEm === 'subtotal' ? cheio : total
  return {
    unidade: normal * (1 - percentual / 100) / quantidade,
    total,
    economia: centavos(centavos(normal) - total),
    pix: temPix ? centavos(total - centavos(basePix * value / 100)) : null
  }
}

export { buscarRegras, percentualDeEmpresa, situacaoDoCliente, montarPreco }
