<template>
  <section
    v-if="isLoading || offer"
    class="company-offer"
    :class="{ 'company-offer--accepted': isAware }"
    aria-label="Preço para empresa"
  >
    <p v-if="!offer" class="company-offer__loading">
      Calculando o preço da sua empresa...
    </p>

    <template v-else>
      <div class="company-offer__company">
        <span>Sua empresa paga</span>
        <strong>{{ formatMoney(offer.empresa) }}</strong>
        <span>
          {{ offer.onde }}<template v-if="offer.outra">, ou {{ formatMoney(offer.outra.valor) }} {{ offer.outra.onde }}</template>
        </span>
        <em>{{ formatMoney(offer.descontoTotal) }} de desconto</em>
      </div>

      <dl class="company-offer__steps">
        <div
          v-for="linha in offer.linhas"
          :key="linha.tipo"
          :class="`company-offer__step company-offer__step--${linha.tipo}`"
        >
          <dt>{{ linha.nome }}</dt>
          <dd>{{ linha.valor < 0 ? '- ' : '' }}{{ formatMoney(Math.abs(linha.valor)) }}</dd>
        </div>
      </dl>

      <div class="company-offer__accept custom-control custom-checkbox">
        <input
          type="checkbox"
          class="custom-control-input"
          id="checkout-company-aware"
          :checked="isAware"
          @change="$emit('update:is-aware', $event.target.checked)"
        >
        <label class="custom-control-label" for="checkout-company-aware">
          <strong>{{ isAware ? 'Preço de empresa aplicado' : 'Quero o preço de empresa' }}</strong>
          <span>{{ awareText }}</span>
          <span v-if="!isAware" class="company-offer__skip">
            Sem marcar, você paga <b>{{ formatMoney(offer.normal) }}</b> {{ offer.onde }}.
          </span>
        </label>
      </div>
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
