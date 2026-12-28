<template>
  <div
    v-if="offer"
    class="company-cart"
  >
    <span>Sua empresa paga</span>
    <strong>{{ formatMoney(offer.empresa) }}</strong>
    <span>
      {{ offer.onde }}<template v-if="offer.outra">, ou {{ formatMoney(offer.outra.valor) }} {{ offer.outra.onde }}</template>
    </span>
    <p>Marque "Quero o preço de empresa" no fechamento da compra.</p>
  </div>
</template>

<script>
import { formatMoney } from '@ecomplus/utils'
import ecomPassport from '@ecomplus/passport-client'
import waitStorefrontInfo from '@ecomplus/storefront-components/src/js/helpers/wait-storefront-info'
import { CODIGO_CIENTE } from './clienteEmpresa'
import { situacaoDoCliente } from './precoEmpresa'
import { buscarDesconto, montarOferta } from './ofertaEmpresa'

const CARTAO = { label: 'Cartão de crédito', payment_method: { code: 'credit_card' } }

export default {
  name: 'CarrinhoEmpresa',

  props: {
    items: { type: Array, required: true },
    subtotal: { type: Number, required: true },
    freight: { type: Number, default: 0 },
    modulesPayload: Object
  },

  data () {
    return {
      customer: {},
      discounts: null,
      descontoPix: null,
      lastRequest: 0
    }
  },

  computed: {
    offer () {
      if (!this.discounts) return null
      const offer = montarOferta({
        amount: { subtotal: this.subtotal, freight: this.freight },
        descontoNormal: this.discounts.normal,
        descontoEmpresa: this.discounts.company,
        formas: this.descontoPix ? [{ label: this.descontoPix.label, discount: this.descontoPix }, CARTAO] : [CARTAO]
      })
      return offer.economia > 0 ? offer : null
    },

    requestKey () {
      const { _id, doc_number: doc, inscription_number: inscription } = this.customer
      return JSON.stringify([_id, doc, inscription, this.items.map(item => [item.product_id, item.variation_id, item.quantity])])
    }
  },

  methods: {
    formatMoney,

    updateCustomer () {
      this.customer = { ...ecomPassport.getCustomer() }
    },

    async updateOffer () {
      const request = ++this.lastRequest
      this.discounts = null
      if (!this.items.length || situacaoDoCliente(this.customer) !== 'empresa') return
      const buscar = coupon => buscarDesconto({
        coupon,
        customer: this.customer,
        items: this.items,
        amount: { subtotal: this.subtotal, freight: this.freight },
        modulesPayload: this.modulesPayload
      })
      try {
        const [normal, company] = await Promise.all([buscar(), buscar(CODIGO_CIENTE)])
        if (request === this.lastRequest) this.discounts = { normal, company }
      } catch (err) {
        // sem os dois valores, o carrinho segue só com o preço normal
        console.error(err)
      }
    }
  },

  watch: {
    requestKey: { handler: 'updateOffer', immediate: true }
  },

  created () {
    this.updateCustomer()
    ;['login', 'logout', 'change'].forEach(event => ecomPassport.on(event, this.updateCustomer))
    waitStorefrontInfo('list_payments').then(info => { this.descontoPix = info.discount_option })
  },

  destroyed () {
    ;['login', 'logout', 'change'].forEach(event => ecomPassport.off(event, this.updateCustomer))
  }
}
</script>
