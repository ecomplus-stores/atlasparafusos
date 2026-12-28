// Tela de fechamento padrão da E-Com Plus, mais a ciência do cliente que compra com CNPJ.
import padrao from '@ecomplus/storefront-app/src/components/js/EcCheckout.js'
import {
  CODIGO_CIENTE,
  ehEmpresa,
  temInscricaoEstadual,
  chaveDaEmpresa,
  semCiencia,
  comCiencia
} from './clienteEmpresa'
import OfertaEmpresa from './OfertaEmpresa.vue'

export default {
  ...padrao,

  components: {
    ...padrao.components,
    OfertaEmpresa
  },

  computed: {
    ...padrao.computed,

    isCompany () {
      return ehEmpresa(this.customer)
    },

    canAcceptCompanyTerms () {
      return temInscricaoEstadual(this.customer)
    },

    isCompanyAware: {
      get () {
        return this.discountCoupon === CODIGO_CIENTE
      },
      set (isAware) {
        this.$emit('update:discount-coupon', isAware ? CODIGO_CIENTE : '')
      }
    },

    companyKey () {
      return chaveDaEmpresa(this.customer)
    },

    paymentsListKey () {
      // Sem isto, marcar a caixa desfaz a forma de pagamento já escolhida.
      return padrao.computed.paymentsListKey.call(this).replace(`-${CODIGO_CIENTE}`, '')
    },

    localNotes: {
      get () {
        return semCiencia(this.notes)
      },
      set (notes) {
        this.$emit('update:notes', notes)
      }
    }
  },

  methods: {
    ...padrao.methods,

    clearCompanyAware () {
      if (this.isCompanyAware) {
        this.isCompanyAware = false
      }
    },

    checkout (transaction) {
      const isAccepted = this.canAcceptCompanyTerms && this.isCompanyAware
      const notes = isAccepted ? comCiencia(this.notes) : semCiencia(this.notes)
      if (notes !== (this.notes || '')) {
        this.$emit('update:notes', notes)
      }
      padrao.methods.checkout.call(this, transaction)
    }
  },

  watch: {
    ...padrao.watch,

    companyKey () {
      this.clearCompanyAware()
    }
  },

  created () {
    // A loja guarda o último cupom na sessão; o aceite precisa ser dado em cada compra.
    this.clearCompanyAware()
    padrao.created.call(this)
  }
}
