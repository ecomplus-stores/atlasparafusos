/**
 * SÓ PRÉVIA - não publicar.
 * Acrescenta faixas de desconto de teste às variações do parafuso M7, apenas na
 * memória do navegador e apenas em localhost. Nada é gravado na E-Com Plus.
 * Para remover: apague este arquivo e as linhas marcadas "SÓ PRÉVIA" em
 * TheProduct.js e ProductCard.js.
 */
const PRODUTO_PREVIA = '6b2ac34b568e83312574f471'
const FAIXAS_PREVIA = ['100|%|10', '200|%|15']

// Página de teste escondida na loja (indisponível e sem saldo): aqui aparece como se
// estivesse à venda. Preços, faixas e nomes continuam os da loja.
const PRODUTO_ESCONDIDO = '6b2c138a568e8331257572da'
const ESTOQUE_PREVIA = 1000

// Página /exemplo-autoatarraxante-panela: os dados vêm na própria página, não da loja
export const ehPaginaDeExemplo = id => typeof window === 'object' &&
  window.location.hostname === 'localhost' && id === 'e0000000000000000000000f'

export const comEstoqueDePrevia = body => {
  const ehLocal = typeof window === 'object' && window.location.hostname === 'localhost'
  if (!ehLocal || !body || body._id !== PRODUTO_ESCONDIDO || !Array.isArray(body.variations)) {
    return body
  }
  // A loja ainda não tem a grade "acabamento": sem ela o título sai com o código
  const { grids } = (window.storefront && window.storefront.data) || {}
  if (Array.isArray(grids) && !grids.some(({ grid_id: id }) => id === 'acabamento')) {
    grids.push({ grid_id: 'acabamento', title: 'Acabamento' })
  }
  return {
    ...body,
    available: true,
    visible: true,
    quantity: ESTOQUE_PREVIA * body.variations.length,
    variations: body.variations.map(variation => ({ ...variation, quantity: ESTOQUE_PREVIA }))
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
