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

// ?regra=embalagem: uma faixa só, a partir da embalagem escrita na descrição.
// O desconto é um exemplo (10) até haver o preço da tabela da Olist: ?regra=embalagem&desconto=12
const lerFaixas = body => {
  const params = new URLSearchParams(window.location.search)
  if (params.get('regra') !== 'embalagem') return FAIXAS_PREVIA
  const texto = `${body.body_html || ''} ${body.body_text || ''}`.replace(/<[^>]*>|&nbsp;/g, ' ')
  const [, embalagem] = texto.match(/Embalagem:?\s*([\d.]+)\s*pe[çc]as?/i) || []
  const quantidade = Number((embalagem || '').replace(/\./g, ''))
  const desconto = Number(params.get('desconto') || 10)
  return quantidade > 1 && desconto > 0 && desconto < 100 ? [`${quantidade}|%|${desconto}`] : []
}

export const comFaixasDePrevia = body => {
  const ehLocal = typeof window === 'object' && window.location.hostname === 'localhost'
  if (!ehLocal || !body || body._id !== PRODUTO_PREVIA || !Array.isArray(body.variations)) {
    return body
  }
  const faixas = lerFaixas(body)
  return {
    ...body,
    variations: body.variations.map(variation => ({ ...variation, flags: [...faixas] }))
  }
}
