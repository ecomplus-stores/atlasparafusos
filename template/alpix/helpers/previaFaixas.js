/**
 * SÓ PRÉVIA - não publicar.
 * Acrescenta faixas de desconto de teste às variações do parafuso M7, apenas na
 * memória do navegador e apenas em localhost. Nada é gravado na E-Com Plus.
 * Para remover: apague este arquivo e as linhas marcadas "SÓ PRÉVIA" em
 * TheProduct.js e ProductCard.js.
 */
const PRODUTO_PREVIA = '6b2ac34b568e83312574f471'
const FAIXAS_PREVIA = ['100|%|10', '200|%|15']

// Páginas novas, ainda escondidas na loja (indisponíveis e sem saldo): aqui aparecem como se
// estivessem à venda. Preços, faixas e nomes continuam os da loja.
// Com ?estoque=real a página usa o saldo que está na loja.
const ESTOQUE_PREVIA = 1000

// Correção das fotos preparada em sextavados-loja/corrige-fotos.csv e ainda não importada:
// nestas três páginas a loja usa a foto de rosca inteira também na rosca parcial.
const FOTO_ERRADA = '1797964617652-c1599df11f9b40e3b0d16d1ce04419df.jpg'
const FOTO_POR_ROSCA = {
  Inteira: { _id: 'f00000000000000000000001', url: 'https://cdn.awsli.com.br/1845/1845490/produto/1512927226ece13e3c7.jpg' },
  Parcial: { _id: 'f00000000000000000000002', url: 'https://cdn.awsli.com.br/1845/1845490/produto/1512927228818591cd0.jpg' }
}

const comFotosCorrigidas = body => {
  const [foto] = body.pictures || []
  if (!foto || !foto.zoom || !foto.zoom.url.endsWith(FOTO_ERRADA)) return body
  return {
    ...body,
    pictures: Object.keys(FOTO_POR_ROSCA).map(rosca => {
      const { _id, url } = FOTO_POR_ROSCA[rosca]
      const img = { url, alt: `${body.name} rosca ${rosca.toLowerCase()}` }
      return { _id, normal: img, big: img, zoom: { ...img, size: '1024x1024' } }
    }),
    variations: body.variations.map(variation => variation.picture_id
      ? { ...variation, picture_id: FOTO_POR_ROSCA[variation.specifications.rosca[0].text]._id }
      : variation)
  }
}

// Páginas /exemplo-...: os dados vêm na própria página, não da loja
export const ehPaginaDeExemplo = id => typeof window === 'object' &&
  window.location.hostname === 'localhost' && /^e0{20}/.test(id)

export const comEstoqueDePrevia = body => {
  const ehLocal = typeof window === 'object' && window.location.hostname === 'localhost'
  if (!ehLocal || !body || !/^P(SX|RC|AL|FL|FR|MQ|MD|AT|BR|SB|BA|AG|OU)-/.test(body.sku) || body.visible || !Array.isArray(body.variations)) {
    return body
  }
  // A loja ainda não tem todas as grades (acabamento, chave, bitola, comprimento, grao, conteudo): sem elas o título sai com o código
  const { grids } = (window.storefront && window.storefront.data) || {}
  if (Array.isArray(grids)) {
    [['acabamento', 'Acabamento'], ['chave', 'Chave'], ['bitola', 'Bitola'], ['comprimento', 'Comprimento'], ['grao', 'Grão'], ['conteudo', 'Conteúdo']].forEach(([gridId, title]) => {
      if (!grids.some(({ grid_id: id }) => id === gridId)) grids.push({ grid_id: gridId, title })
    })
  }
  const produto = { ...comFotosCorrigidas(body), available: true, visible: true }
  if (new URLSearchParams(window.location.search).get('estoque') === 'real') {
    return produto
  }
  return {
    ...produto,
    quantity: ESTOQUE_PREVIA * body.variations.length,
    variations: produto.variations.map(variation => ({ ...variation, quantity: ESTOQUE_PREVIA }))
  }
}

// Liga a tabela por medida com ?visual=tabela, só em localhost
export const ehVisualTabela = () => typeof window === 'object' &&
  window.location.hostname === 'localhost' &&
  new URLSearchParams(window.location.search).get('visual') === 'tabela'

export const comFaixasDePrevia = body => {
  const ehLocal = typeof window === 'object' && window.location.hostname === 'localhost'
  if (!ehLocal || !body || body._id !== PRODUTO_PREVIA || !Array.isArray(body.variations)) {
    return body
  }
  return {
    ...body,
    variations: body.variations.map(variation => {
      // As faixas gravadas na loja mandam: só completa a medida que veio sem nenhuma
      return variation.flags && variation.flags.length ? variation : { ...variation, flags: [...FAIXAS_PREVIA] }
    })
  }
}
