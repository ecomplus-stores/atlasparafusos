import { i19discount } from '@ecomplus/i18n'
import { i18n } from '@ecomplus/utils'
import CartQuickviewMixin from '@ecomplus/storefront-components/src/js/CartQuickview.js'
import CarrinhoEmpresa from '../checkout-empresa/CarrinhoEmpresa.vue'
import { getProgressiveDiscount } from './helpers/parseProgressiveDiscount'
import { buscarRegrasDeProdutos, faixasDoItem } from '../checkout-empresa/regrasDeProdutos'

export default {
  ...CartQuickviewMixin,

  components: {
    ...CartQuickviewMixin.components,
    CarrinhoEmpresa
  },

  data () {
    return {
      ...CartQuickviewMixin.data.call(this),
      regras: {}
    }
  },

  computed: {
    ...CartQuickviewMixin.computed,

    skusDoCarrinho () {
      return (this.cart.items || []).map(({ sku }) => sku).join()
    },

    i19discount: () => i18n(i19discount),

    totalProgressiveDiscount () {
      const items = this.cart.items
      if (!items || !items.length) return 0
      return items.reduce((acc, item) => {
        const flags = faixasDoItem(item, this.regras)
        const quantity = item.quantity
        if (!flags || !quantity) return acc
        const price = item.final_price || item.price
        const discount = getProgressiveDiscount(flags, quantity)
        if (!discount) return acc
        if (discount.type === '%') {
          return acc + price * (discount.value / 100) * quantity
        } else if (discount.type === '$') {
          return acc + discount.value * quantity
        }
        return acc
      }, 0)
    },

    totalAfterDiscount () {
      return this.total - this.totalProgressiveDiscount
    }
  },

  watch: {
    ...CartQuickviewMixin.watch,
    skusDoCarrinho: {
      handler (skus) {
        buscarRegrasDeProdutos(skus.split(',')).then(regras => { this.regras = regras })
      },
      immediate: true
    }
  }
}
