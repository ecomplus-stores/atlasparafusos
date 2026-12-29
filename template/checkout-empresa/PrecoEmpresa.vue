<template>
  <section
    v-if="isVisible"
    class="company-price"
    aria-label="Preço para empresa"
  >
    <div class="company-price__value">
      <span class="company-price__title">
        {{ situacao === 'empresa' ? 'Sua empresa paga' : 'Empresa com CNPJ paga' }}
        <em>{{ percentual }}% a menos</em>
      </span>
      <template v-if="preco">
        <span v-if="ehPrincipal" class="company-price__normal">
          Preço normal: <s>{{ formatMoney(amount / quantity) }}</s>
        </span>
        <strong>{{ formatMoney(preco.unidade) }} <small>por {{ unidade.um }}</small></strong>
        <span v-if="quantity > 1" class="company-price__total">
          {{ contarCurto(quantity, unidade) }} = <b>{{ formatMoney(preco.total) }}</b><template v-if="preco.pix">, ou <span><b>{{ formatMoney(preco.pix) }}</b> no Pix</span></template>
        </span>
      </template>
    </div>

    <p class="company-price__how">
      <template v-if="situacao === 'empresa'">
        <template v-if="preco && preco.economia >= 1">Economia de <b>{{ formatMoney(preco.economia) }}</b>. </template>Confirme o preço de empresa no fechamento da compra.
      </template>
      <template v-else-if="situacao === 'falta-inscricao'">
        <a :href="accountUrl">Complete seu cadastro</a> com a inscrição estadual para comprar por esse preço.
      </template>
      <template v-else>
        <a :href="accountUrl">Entre ou cadastre sua empresa</a> com CNPJ e inscrição estadual.
      </template>
    </p>
  </section>
</template>

<script>
import { formatMoney } from '@ecomplus/utils'
import waitStorefrontInfo from '@ecomplus/storefront-components/src/js/helpers/wait-storefront-info'
import { contarCurto } from '../alpix/helpers/unidadeDeVenda'
import { buscarRegras, temPrecoDeEmpresa, situacaoDoCliente, montarPreco } from './precoEmpresa'

export default {
  name: 'PrecoEmpresa',

  props: {
    product: { type: Object, required: true },
    sku: String,
    // total normal da quantidade escolhida; zero enquanto falta escolher a medida
    amount: { type: Number, default: 0 },
    quantity: { type: Number, default: 1 },
    unidade: { type: Object, required: true },
    ecomPassport: { type: Object, required: true },
    accountUrl: String
  },

  data () {
    return {
      situacao: 'visitante',
      regras: null,
      descontoPix: null
    }
  },

  computed: {
    percentual () {
      return this.regras ? this.regras.percentual_empresa : 0
    },

    isVisible () {
      return this.situacao !== 'cpf' && temPrecoDeEmpresa(this.product, this.sku, this.regras)
    },

    preco () {
      return this.isVisible && this.amount > 0
        ? montarPreco({ normal: this.amount, quantidade: this.quantity, percentual: this.percentual, descontoPix: this.descontoPix })
        : null
    },

    // Empresa já cadastrada: este vira o preço principal da página.
    ehPrincipal () {
      return this.isVisible && this.situacao === 'empresa' && Boolean(this.preco)
    },

    totalPrincipal () {
      return this.ehPrincipal ? this.preco.total : 0
    }
  },

  watch: {
    totalPrincipal: {
      handler (total) {
        this.$emit('total-principal', total)
      },
      immediate: true
    }
  },

  methods: {
    formatMoney,
    contarCurto,

    updateCustomer () {
      this.situacao = situacaoDoCliente(this.ecomPassport.getCustomer())
    }
  },

  created () {
    this.updateCustomer()
    ;['login', 'logout', 'change'].forEach(event => this.ecomPassport.on(event, this.updateCustomer))
    buscarRegras().then(regras => { this.regras = regras }).catch(console.error)
    waitStorefrontInfo('list_payments').then(info => { this.descontoPix = info.discount_option })
  },

  destroyed () {
    ;['login', 'logout', 'change'].forEach(event => this.ecomPassport.off(event, this.updateCustomer))
  }
}
</script>
