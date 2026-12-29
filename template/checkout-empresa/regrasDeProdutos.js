// Descontos mudados no portal, produto a produto. O portal não mexe no cadastro da loja:
// a regra própria vem do aplicativo de descontos e entra no lugar das faixas gravadas no produto.
const URL_REGRAS = 'https://descontos.atlasparafusos.com.br/regras'
const POR_PEDIDO = 200

const guardadas = {}
let naFila = []
let envio

const buscar = skus => fetch(`${URL_REGRAS}?skus=${skus.map(encodeURIComponent).join(',')}`)
  .then(resposta => {
    if (!resposta.ok) throw new Error(`Regras de produtos: ${resposta.status}`)
    return resposta.json()
  })
  .then(({ produtos = {} }) => {
    skus.forEach(sku => { guardadas[sku] = produtos[sku] || null })
  })

// Junta num pedido só o que as várias partes da página precisam. Sem resposta, valem as faixas da loja.
const enviarFila = () => {
  const skus = [...new Set(naFila)]
  naFila = []
  envio = null
  const pedidos = []
  for (let i = 0; i < skus.length; i += POR_PEDIDO) {
    pedidos.push(buscar(skus.slice(i, i + POR_PEDIDO)).catch(console.error))
  }
  return Promise.all(pedidos)
}

const buscarRegrasDeProdutos = async lista => {
  const skus = [...new Set(lista.filter(Boolean).map(String))]
  const faltam = skus.filter(sku => guardadas[sku] === undefined)
  if (faltam.length) {
    naFila.push(...faltam)
    if (!envio) envio = new Promise(resolve => setTimeout(resolve, 30)).then(enviarFila)
    await envio
  }
  return skus.reduce((regras, sku) => {
    if (guardadas[sku]) regras[sku] = guardadas[sku]
    return regras
  }, {})
}

const faixasDoItem = ({ sku, flags }, regras) => {
  const regra = regras && regras[sku]
  if (!regra || !regra.meia) return flags
  return [
    // as outras marcas do produto, que não são faixa de quantidade, continuam
    ...(flags || []).filter(flag => !/^\d+\|[%$]\|/.test(flag)),
    ...[regra.meia, regra.inteira]
      .filter(({ percentual }) => percentual > 0)
      .map(({ quantidade, percentual }) => `${quantidade}|%|${percentual}`)
  ]
}

const skusDoProduto = ({ sku, variations }) => [sku, ...(variations || []).map(variation => variation.sku)]

// Mesmo produto quando nenhuma medida tem regra própria.
const aplicarRegras = (produto, regras) => {
  if (!skusDoProduto(produto).some(sku => regras[sku])) return produto
  const novo = { ...produto, flags: faixasDoItem(produto, regras) }
  if (produto.variations) {
    novo.variations = produto.variations.map(variation => {
      return regras[variation.sku] ? { ...variation, flags: faixasDoItem(variation, regras) } : variation
    })
  }
  return novo
}

export { buscarRegrasDeProdutos, faixasDoItem, aplicarRegras, skusDoProduto }
