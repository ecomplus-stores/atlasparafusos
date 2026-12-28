// Regras da compra com CNPJ na tela de fechamento.
// O desconto em si é decidido no servidor; aqui é só o aviso e a ciência do cliente.

// Vai no campo de cupom do pedido: é o único caminho para o aceite chegar ao servidor que faz a conta.
// Tem de ser igual a "codigo_ciente" na configuração do aplicativo de desconto.
const CODIGO_CIENTE = 'CIENTE-EMPRESA'

const TEXTO_CIENTE = 'Quero o desconto e estou ciente de que, se o CNPJ ou a inscrição estadual não forem válidos e ativos, a compra será cancelada e o valor pago será devolvido.'

const MARCA = '[Ciente CNPJ/IE'
const LIMITE_OBSERVACAO = 255

const soNumeros = valor => String(valor || '').replace(/\D/g, '')

const ehEmpresa = cliente => Boolean(cliente) && cliente.registry_type === 'j'

const temInscricaoEstadual = cliente => {
  if (!ehEmpresa(cliente) || cliente.inscription_type === 'Municipal') return false
  const inscricao = String(cliente.inscription_number || '').trim()
  return /^[\d.\-/ ]+$/.test(inscricao) &&
    /^\d{8,14}$/.test(soNumeros(inscricao)) &&
    !/^0+$/.test(soNumeros(inscricao))
}

// Muda quando o cliente troca de documento: a ciência antiga deixa de valer.
const chaveDaEmpresa = cliente => ehEmpresa(cliente)
  ? `${soNumeros(cliente.doc_number)}:${soNumeros(cliente.inscription_number)}`
  : ''

const semCiencia = observacao => {
  const texto = observacao || ''
  const inicio = texto.indexOf(MARCA)
  return inicio === -1 ? texto : texto.slice(0, inicio).trimEnd()
}

// Registra a ciência na observação do pedido, sem passar do limite da loja.
const comCiencia = (observacao, data = new Date()) => {
  const quando = data.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short'
  })
  const registro = `${MARCA} ${quando}: compra cancelada se inválidos ou inativos]`
  const livre = LIMITE_OBSERVACAO - registro.length - 1
  return `${semCiencia(observacao).slice(0, livre)} ${registro}`.trim()
}

export {
  CODIGO_CIENTE,
  TEXTO_CIENTE,
  ehEmpresa,
  temInscricaoEstadual,
  chaveDaEmpresa,
  semCiencia,
  comCiencia
}
