import CartItemMixin from '@ecomplus/storefront-components/src/js/CartItem.js'
import { gridTitle as getGridTitle } from '@ecomplus/utils'
import { getProgressiveDiscount } from './helpers/parseProgressiveDiscount'
import unidadeDeVenda from './helpers/unidadeDeVenda'
import { buscarRegrasDeProdutos, faixasDoItem } from '../checkout-empresa/regrasDeProdutos'

export default {
  ...CartItemMixin,

  data () {
    return {
      ...CartItemMixin.data.call(this),
      regras: {}
    }
  },

  computed: {
    ...CartItemMixin.computed,

    faixas () {
      return faixasDoItem(this.item, this.regras)
    },

    // só o texto depois do preço: "/un", "/kg", "/par"
    siglaUnidade () {
      const { um, varios, curta, ehPeca } = unidadeDeVenda(this.item)
      return ehPeca ? 'un' : curta === varios ? um : curta
    },

    progressiveDiscount () {
      const flags = this.faixas
      if (!flags || !this.quantity) return 0
      const discount = getProgressiveDiscount(flags, this.quantity)
      if (!discount) return 0
      // Retorna a porcentagem de desconto para exibição
      if (discount.type === '%') {
        return discount.value
      }
      return 0
    },

    discountRule () {
      const flags = this.faixas
      if (!flags) return null
      const discount = getProgressiveDiscount(flags, this.quantity)
      if (!discount) return null
      
      if (discount.type === '%') {
        return `${discount.value}% OFF`
      } else if (discount.type === '$') {
        return `R$ ${discount.value.toFixed(2)} OFF/un`
      }
      return null
    },

    totalDiscount () {
      const flags = this.faixas
      if (!flags || !this.quantity) return 0
      const discount = getProgressiveDiscount(flags, this.quantity)
      if (!discount) return 0
      
      if (discount.type === '%') {
        const discountPerUnit = this.price * (discount.value / 100)
        return discountPerUnit * this.quantity
      } else if (discount.type === '$') {
        return discount.value * this.quantity
      }
      return 0
    },

    finalPrice () {
      return this.price
    },

    discountedUnitPrice () {
      if (!this.discountRule || !this.quantity) return this.price
      return this.price - this.totalDiscount / this.quantity
    },

    parsedFlags () {
      const flags = this.faixas
      if (!flags || !Array.isArray(flags)) return []
      return flags
        .map(flag => {
          const parts = flag.split('|')
          if (parts.length !== 3) return null
          const quantity = parseInt(parts[0], 10)
          const type = parts[1]
          const value = parseFloat(parts[2])
          if (isNaN(quantity) || (type !== '%' && type !== '$') || isNaN(value)) return null
          let price = this.price
          if (type === '%') {
            price = this.price * (1 - value / 100)
          } else if (type === '$') {
            price = Math.max(0, this.price - value)
          }
          return { quantity, type, value, price: parseFloat(price.toFixed(2)) }
        })
        .filter(Boolean)
        .sort((a, b) => a.quantity - b.quantity)
    }
  },

  watch: {
    ...CartItemMixin.watch,
    'item.sku': {
      handler (sku) {
        buscarRegrasDeProdutos([sku]).then(regras => { this.regras = regras })
      },
      immediate: true
    }
  },

  methods: {
    ...CartItemMixin.methods,

    getGridTitle (gridId) {
      const grids = (window.storefront && window.storefront.data && window.storefront.data.grids) || []
      return getGridTitle(gridId, grids)
    }
  }
}
