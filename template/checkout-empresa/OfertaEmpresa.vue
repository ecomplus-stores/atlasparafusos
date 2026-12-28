<template>
  <section
    v-if="isLoading || offer"
    class="company-offer"
    :class="{ 'company-offer--accepted': isAware, 'company-offer--wide': isWide }"
    aria-label="Preço para empresa"
  >
    <p v-if="!offer" class="company-offer__loading">
      Calculando o preço da sua empresa...
    </p>

    <template v-else>
      <header class="company-offer__header">
        <strong>{{ isAware ? 'Preço de empresa aplicado' : 'Sua empresa paga menos' }}</strong>
        <span>7% de desconto em parafusos e fixadores</span>
      </header>

      <div class="company-offer__prices">
        <div class="company-offer__normal">
          <span>Preço normal</span>
          <s>{{ formatMoney(offer.normal) }}</s>
        </div>
        <div class="company-offer__company">
          <span>Preço de empresa</span>
          <strong>{{ formatMoney(offer.empresa) }}</strong>
          <small>
            {{ offer.onde }}
            <template v-if="offer.outra">
              ou {{ formatMoney(offer.outra.valor) }} {{ offer.outra.onde }}
            </template>
          </small>
        </div>
        <div class="company-offer__saving">
          {{ isAware ? 'Você está economizando' : 'Você economiza' }}
          <strong>{{ formatMoney(offer.economia) }}</strong>
        </div>
      </div>

      <div class="company-offer__accept custom-control custom-checkbox">
        <input
          type="checkbox"
          class="custom-control-input"
          id="checkout-company-aware"
          :checked="isAware"
          @change="$emit('update:is-aware', $event.target.checked)"
        >
        <label class="custom-control-label" for="checkout-company-aware">
          <strong>
            Quero o preço de empresa: {{ formatMoney(offer.empresa) }} {{ offer.onde }}
            <template v-if="offer.outra">
              ou {{ formatMoney(offer.outra.valor) }} {{ offer.outra.onde }}
            </template>
          </strong>
          <span>{{ awareText }}</span>
        </label>
      </div>
      <p v-if="!isAware" class="company-offer__skip">
        Sem marcar, você paga {{ formatMoney(offer.normal) }} {{ offer.onde }}.
      </p>
    </template>
  </section>
</template>

<script>
import { formatMoney } from '@ecomplus/utils'
import { modules } from '@ecomplus/client'
import { CODIGO_CIENTE, TEXTO_CIENTE } from './clienteEmpresa'
import { descontoDaResposta, montarOferta } from './ofertaEmpresa'

export default {
  name: 'OfertaEmpresa',

  props: {
    isAware: Boolean,
    isWide: Boolean,
    amount: { type: Object, required: true },
    items: { type: Array, required: true },
    customer: { type: Object, required: true },
    paymentGateways: { type: Array, default: () => [] },
    paymentGateway: Object,
    modulesPayload: Object
  },

  data () {
    return {
      isLoading: false,
      discounts: null,
      lastRequest: 0
    }
  },

  computed: {
    awareText: () => TEXTO_CIENTE,

    offer () {
      if (!this.discounts) return null
      const offer = montarOferta({
        amount: this.amount,
        descontoNormal: this.discounts.normal,
        descontoEmpresa: this.discounts.company,
        formas: this.paymentGateways,
        escolhida: this.paymentGateway && this.paymentGateway.payment_method ? this.paymentGateway : null
      })
      return offer.economia > 0 ? offer : null
    },

    requestKey () {
      const items = this.items.map(({ product_id: id, variation_id: variation, quantity }) => [id, variation, quantity])
      return JSON.stringify([this.customer._id, this.customer.doc_number, this.customer.inscription_number, items])
    }
  },

  methods: {
    formatMoney,

    fetchDiscount (coupon) {
      const { _id, display_name: name, doc_number: doc } = this.customer
      const customer = { doc_number: doc }
      if (_id) customer._id = _id
      if (name) customer.display_name = name
      const { subtotal, freight } = this.amount
      const data = {
        ...this.modulesPayload,
        amount: { subtotal, freight, total: subtotal + freight },
        items: this.items,
        customer
      }
      if (coupon) data.discount_coupon = coupon
      return modules({ url: '/apply_discount.json', method: 'POST', data })
        .then(({ data }) => descontoDaResposta(data.result))
    },

    async updateOffer () {
      const request = ++this.lastRequest
      this.discounts = null
      this.isLoading = true
      try {
        const [normal, company] = await Promise.all([this.fetchDiscount(), this.fetchDiscount(CODIGO_CIENTE)])
        if (request !== this.lastRequest) return
        this.discounts = { normal, company }
        if (this.isAware && !(company > normal)) {
          this.$emit('update:is-aware', false)
        }
      } catch (err) {
        console.error(err)
        // Sem os dois valores não há oferta, e o aceite não pode ficar escondido.
        if (request === this.lastRequest && this.isAware) {
          this.$emit('update:is-aware', false)
        }
      } finally {
        if (request === this.lastRequest) this.isLoading = false
      }
    }
  },

  watch: {
    requestKey: { handler: 'updateOffer', immediate: true }
  }
}
</script>
