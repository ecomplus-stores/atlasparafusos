<template>
  <div class="variations-table">
    <p v-if="pixDiscount" class="variations-table__pix">
      Pagando {{ pixDiscount }}. Os preços da tabela não incluem esse desconto.
    </p>
    <table>
      <caption class="sr-only">Medidas e preços por quantidade</caption>
      <thead>
        <tr>
          <th scope="col">Código</th>
          <th scope="col">Medida</th>
          <th scope="colgroup" :colspan="maxTiers">Preço por {{ unidade.um }} na compra de</th>
          <th scope="col">Quantidade</th>
          <th scope="col">Total</th>
          <th scope="col"><span class="sr-only">Comprar</span></th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.id"
          :data-sku="row.sku"
          :class="{ 'is-selected': row.id === selectedId }"
        >
          <td class="variations-table__sku"><span class="variations-table__label">Código</span> {{ row.sku }}</td>
          <th scope="row" class="variations-table__name">{{ row.label }}</th>
          <td
            v-for="tier in row.tiers"
            :key="tier.quantity"
            class="variations-table__tier"
          >
            <button
              type="button"
              :class="{ 'is-active': tier.isActive }"
              :aria-pressed="tier.isActive ? 'true' : 'false'"
              :disabled="tier.isOutOfStock"
              @click="setQuantity(row, tier.quantity)"
            >
              <strong>{{ formatMoney(tier.price) }}</strong>
              <small>{{ tier.range }}</small>
              <small v-if="tier.isOutOfStock">estoque insuficiente</small>
            </button>
          </td>
          <td v-if="row.tiers.length < maxTiers" :colspan="maxTiers - row.tiers.length" class="variations-table__empty"></td>
          <td class="variations-table__qty">
            <label>
              <span class="variations-table__label">Quantidade</span>
              <input
                type="number"
                inputmode="numeric"
                step="1"
                :min="row.min"
                :max="row.stock"
                :aria-label="`Quantidade de ${row.label}`"
                :aria-invalid="row.error ? 'true' : 'false'"
                :value="row.typed"
                @input="setQuantity(row, $event.target.value)"
              >
            </label>
          </td>
          <td class="variations-table__total" aria-live="polite">
            <span class="variations-table__label">Total</span>
            <strong>{{ row.error ? '--' : formatMoney(row.total) }}</strong>
          </td>
          <td class="variations-table__buy">
            <button
              type="button"
              class="btn btn-primary"
              :disabled="!!row.error"
              :aria-label="`Comprar ${row.label}`"
              @click="buy(row)"
            >
              <i class="i-shopping-bag"></i>
              <span>Comprar</span>
            </button>
          </td>
          <td class="variations-table__message">
            <div role="status">
              <template v-if="row.error || row.message">{{ row.error || row.message }}</template>
              <button
                v-else-if="row.notice"
                type="button"
                class="tier-notice"
                :class="{ 'tier-notice--cheaper': row.notice.isCheaper }"
                @click="takeNextTier(row, $event)"
              >
                {{ row.notice.text }}
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
import { formatMoney, price as getPrice, inStock as checkInStock } from '@ecomplus/utils'
import ecomCart from '@ecomplus/shopping-cart'
import waitStorefrontInfo from '@ecomplus/storefront-components/src/js/helpers/wait-storefront-info'
import { getDiscountedPrice, getProgressiveTiers, getProgressiveTotal } from './helpers/parseProgressiveDiscount'
import unidadeDeVenda from './helpers/unidadeDeVenda'
import getNextTierNotice from './helpers/getNextTierNotice'

export default {
  name: 'VariationsTable',

  props: {
    product: { type: Object, required: true },
    selectedId: String
  },

  data () {
    return { typed: {}, messages: {}, pixDiscount: '' }
  },

  computed: {
    unidade () {
      return unidadeDeVenda(this.product)
    },

    rows () {
      return this.product.variations.map(variation => {
        const id = variation._id
        // mesma mescla produto + variação feita pelo carrinho (parseProduct)
        const item = { ...this.product, ...variation }
        const price = getPrice(item) || getPrice(this.product)
        const min = item.min_quantity || 1
        const stock = checkInStock(item)
          ? (typeof item.quantity === 'number' ? item.quantity : undefined)
          : 0
        const typed = this.typed[id] === undefined ? min : this.typed[id]
        const quantity = Number(typed)
        const isOver = value => stock !== undefined && value > stock
        let error = ''
        if (!stock && stock !== undefined) error = 'Sem estoque'
        else if (String(typed).trim() === '' || !Number.isInteger(quantity) || quantity < min) error = `Informe um número inteiro (mínimo ${min})`
        else if (isOver(quantity)) error = `Só temos ${stock} em estoque`
        const tiers = getProgressiveTiers(price, item.flags, min)
        const list = tiers.length ? tiers : [{ quantity: min, maxQuantity: null, price }]
        return {
          id,
          sku: variation.sku,
          label: this.getLabel(variation),
          price,
          min,
          stock,
          typed,
          quantity,
          error,
          message: this.messages[id],
          unitPrice: error ? price : getDiscountedPrice(price, item.flags, quantity),
          total: error ? 0 : getProgressiveTotal(price, item.flags, quantity),
          notice: error ? null : getNextTierNotice({ price, flags: item.flags, quantity, minQuantity: min, stock }),
          tiers: list.map(tier => ({
            ...tier,
            range: tier.maxQuantity ? `${tier.quantity} a ${tier.maxQuantity}` : `${tier.quantity} ou mais`,
            isActive: !error && quantity >= tier.quantity && (!tier.maxQuantity || quantity <= tier.maxQuantity),
            isOutOfStock: isOver(tier.quantity)
          }))
        }
      })
    },

    maxTiers () {
      return Math.max(...this.rows.map(({ tiers }) => tiers.length))
    }
  },

  methods: {
    formatMoney,

    getLabel ({ specifications, name, sku }) {
      const label = Object.values(specifications || {})
        .map(specs => specs.map(({ text }) => text).join(', '))
        .join(' / ')
      return label || name || sku
    },

    setQuantity ({ id }, quantity) {
      this.$set(this.typed, id, quantity)
      this.$set(this.messages, id, '')
      const row = this.rows.find(row => row.id === id)
      if (!row.error) {
        this.$emit('select', { variationId: id, quantity: row.quantity, price: row.unitPrice })
      }
    },

    takeNextTier (row, { target }) {
      const line = target.closest('tr')
      this.setQuantity(row, row.notice.quantity)
      // o aviso some ao ser usado: leva o foco do teclado para a faixa escolhida
      this.$nextTick(() => {
        const tier = line.querySelector('.variations-table__tier .is-active')
        if (tier) tier.focus({ preventScroll: true })
      })
    },

    buy ({ id }) {
      const row = this.rows.find(row => row.id === id)
      if (row.error) return
      const onCart = ecomCart.data.items.reduce((sum, item) => {
        return item.variation_id === id && !item.kit_product ? sum + item.quantity : sum
      }, 0)
      if (row.stock !== undefined && onCart + row.quantity > row.stock) {
        this.$set(this.messages, id, `Você já tem ${onCart} no carrinho e só temos ${row.stock} em estoque`)
        return
      }
      this.$emit('buy', { variationId: id, quantity: row.quantity })
    }
  },

  created () {
    waitStorefrontInfo('list_payments', 'discount_option').then(discount => {
      if (discount.type === 'percentage' && discount.value > 0) {
        this.pixDiscount = `com ${discount.label || 'Pix'}: ${discount.value}% de desconto`
      }
    })
  },

  mounted () {
    // dá mais largura à coluna de compra (a galeria fica menor); estilos em _styles.scss
    const actions = document.getElementById('product-actions')
    const row = actions && actions.closest('.row')
    if (row) {
      row.classList.add('has-variations-table')
      // a galeria só recalcula a largura das fotos no evento de resize
      this.$nextTick(() => window.dispatchEvent(new Event('resize')))
    }
  }
}
</script>
