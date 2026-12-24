import ShippingCalculator from '@ecomplus/storefront-components/src/js/ShippingCalculator'

/**
 * Igual ao original, menos num ponto: clicar no botão com o CEP vazio gravava a palavra
 * "null" no navegador, e ela aparecia no campo em todas as páginas seguintes.
 */
const zipStorageKey = 'shipping-to-zip'

export default {
  ...ShippingCalculator,

  methods: {
    ...ShippingCalculator.methods,

    submitZipCode () {
      if (this.localZipCode && /\d/.test(this.localZipCode)) {
        ShippingCalculator.methods.submitZipCode.call(this)
      }
    }
  },

  created () {
    // limpa o que o defeito antigo já deixou gravado no navegador do cliente
    if (typeof window === 'object' && !/\d/.test(window.localStorage.getItem(zipStorageKey) || '')) {
      window.localStorage.removeItem(zipStorageKey)
    }
    ShippingCalculator.created.call(this)
  }
}
