/**
 * SÓ PRÉVIA - não publicar.
 * Acrescenta faixas de desconto de teste às variações do parafuso M7, apenas na
 * memória do navegador e apenas em localhost. Nada é gravado na E-Com Plus.
 * Para remover: apague este arquivo e as linhas marcadas "SÓ PRÉVIA" em
 * TheProduct.js e ProductCard.js.
 */
const PRODUTO_PREVIA = '6b2ac34b568e83312574f471'
const FAIXAS_PREVIA = ['100|%|10', '200|%|15']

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
