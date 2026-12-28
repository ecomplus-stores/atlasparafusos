// Tela de fechamento padrão da E-Com Plus, mais a ciência do cliente que compra com CNPJ.
import padrao from '@ecomplus/storefront-app/src/components/js/EcCheckout.js'
import {
  TEXTO_CIENTE,
  ehEmpresa,
  temInscricaoEstadual,
  chaveDaEmpresa,
  semCiencia,
  comCiencia
} from './clienteEmpresa'

export default {
  ...padrao,

  data () {
    return {
      ...padrao.data.call(this),
      isCompanyAware: false
    }
  },

  computed: {
    ...padrao.computed,

    companyAwareText: () => TEXTO_CIENTE,

    isCompany () {
      return ehEmpresa(this.customer)
    },

    mustAcceptCompanyTerms () {
      return temInscricaoEstadual(this.customer)
    },

    canPay () {
      return !this.mustAcceptCompanyTerms || this.isCompanyAware
    },

    companyKey () {
      return chaveDaEmpresa(this.customer)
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

    checkout (transaction) {
      if (!this.canPay) {
        return
      }
      const notes = this.mustAcceptCompanyTerms ? comCiencia(this.notes) : semCiencia(this.notes)
      if (notes !== (this.notes || '')) {
        this.$emit('update:notes', notes)
      }
      padrao.methods.checkout.call(this, transaction)
    }
  },

  watch: {
    ...padrao.watch,

    companyKey () {
      this.isCompanyAware = false
    }
  }
}
