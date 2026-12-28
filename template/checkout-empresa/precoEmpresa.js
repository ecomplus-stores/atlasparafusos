// Preço de empresa na página do produto. É só a apresentação: quem dá o desconto é o servidor, no fechamento.
import { ehEmpresa, temInscricaoEstadual } from './clienteEmpresa'

// Têm de ser iguais a "percentual_empresa", "categorias" e "skus_fora" na configuração do aplicativo de desconto.
const PERCENTUAL_EMPRESA = 7
const CATEGORIAS_EMPRESA = [
  '6a10d425568e833125eaddd5', // parafusos
  '6a10d428568e833125eadddc', // porcas
  '6a10d429568e833125eaddde', // arruelas
  '6a10d426568e833125eaddd8' // fixadores
]
const SKUS_FORA = [
  '432', '729', '799', '1102', '1121', '1324', '1431', '1436', '1437', '1439',
  '1440', '1441', '1448', '1757', '1946', '2135', '2559', '6300', '6331', '6779',
  '7278', '10492', '16622', '20424', '20519', '20521', '20522', '20605', '20606'
]

const centavos = valor => Math.round((valor + Number.EPSILON) * 100) / 100

const temPrecoDeEmpresa = (produto, sku) => !SKUS_FORA.includes(String(sku)) &&
  ((produto && produto.categories) || []).some(({ _id }) => CATEGORIAS_EMPRESA.includes(_id))

// CPF não vê a oferta; sem identificação, ela convida a entrar com o CNPJ.
const situacaoDoCliente = cliente => {
  if (ehEmpresa(cliente)) return temInscricaoEstadual(cliente) ? 'empresa' : 'falta-inscricao'
  return cliente && cliente.registry_type === 'p' ? 'cpf' : 'visitante'
}

// normal: total da quantidade escolhida, já com o desconto por quantidade.
const montarPreco = ({ normal, quantidade, descontoPix }) => {
  const total = centavos(normal * (1 - PERCENTUAL_EMPRESA / 100))
  const { type, value, min_amount: minimo } = descontoPix || {}
  const temPix = value > 0 && type === 'percentage' && !(minimo > total)
  return {
    unidade: normal * (1 - PERCENTUAL_EMPRESA / 100) / quantidade,
    total,
    economia: centavos(centavos(normal) - total),
    pix: temPix ? centavos(total - centavos(total * value / 100)) : null
  }
}

export { PERCENTUAL_EMPRESA, temPrecoDeEmpresa, situacaoDoCliente, montarPreco }
