import {
  i19addToFavorites,
  i19buy,
  i19close,
  i19days,
  i19discountOf,
  i19endsIn,
  i19freeShippingFrom,
  i19loadProductErrorMsg,
  i19offer,
  i19only,
  i19outOfStock,
  i19paymentOptions,
  i19perUnit,
  i19productionDeadline,
  i19removeFromFavorites,
  i19retry,
  i19selectVariationMsg,
  i19unavailable,
  i19units,
  i19unitsInStock,
  i19workingDays
} from '@ecomplus/i18n'

import {
  i18n,
  randomObjectId as genRandomObjectId,
  name as getName,
  inStock as checkInStock,
  onPromotion as checkOnPromotion,
  price as getPrice,
  img as getImg,
  variationsGrids as getVariationsGrids,
  specTextValue as getSpecTextValue,
  specValueByText as getSpecValueByText,
  formatMoney,
  $ecomConfig
} from '@ecomplus/utils'

import { store, modules } from '@ecomplus/client'
import EcomSearch from '@ecomplus/search-engine'
import ecomCart from '@ecomplus/shopping-cart'
import { isMobile } from '@ecomplus/storefront-twbs'
import lozad from 'lozad'
import sortApps from '@ecomplus/storefront-components/src/js/helpers/sort-apps'
import addIdleCallback from '@ecomplus/storefront-components/src/js/helpers/add-idle-callback'
import scrollToElement from '@ecomplus/storefront-components/src/js/helpers/scroll-to-element'
import {
  getProgressiveDiscount,
  getProgressiveTiers,
  getProgressiveTotal
} from './helpers/parseProgressiveDiscount'
import getNextTierNotice from './helpers/getNextTierNotice'
import faixasDeMedida from './helpers/faixasDeMedida'
import unidadeDeVenda, { contar, contarCurto } from './helpers/unidadeDeVenda'
import medidaPrimeiro from './helpers/medidaPrimeiro'
import ordemMedidas from './helpers/ordemMedidas'
import { comEstoqueDePrevia, comFaixasDePrevia, ehPaginaDeExemplo, ehVisualTabela } from './helpers/previaFaixas' // SÓ PRÉVIA
import VariationsTable from './VariationsTable.vue'
import { Portal } from '@linusborg/vue-simple-portal'
import ALink from '@ecomplus/storefront-components/src/ALink.vue'
import AAlert from '@ecomplus/storefront-components/src/AAlert.vue'
import APicture from '@ecomplus/storefront-components/src/APicture.vue'
import APrices from '@ecomplus/storefront-components/src/APrices.vue'
import AShare from '@ecomplus/storefront-components/src/AShare.vue'
import ProductVariationsBase from '@ecomplus/storefront-components/src/ProductVariations.vue'
import KitProductVariations from '@ecomplus/storefront-components/src/KitProductVariations.vue'
import ProductGallery from '@ecomplus/storefront-components/src/ProductGallery.vue'
import QuantitySelector from '@ecomplus/storefront-components/src/QuantitySelector.vue'
import ShippingCalculator from '@ecomplus/storefront-components/src/ShippingCalculator.vue'
import PaymentOption from '@ecomplus/storefront-components/src/PaymentOption.vue'
import ecomPassport from '@ecomplus/passport-client'
import { toggleFavorite, checkFavorite } from '@ecomplus/storefront-components/src/js/helpers/favorite-products'

// Quadro neutro para a opção que ainda não tem foto própria na loja
const FOTO_EM_BREVE = { url: '/img/foto-em-breve.svg', alt: 'Foto desta opção em breve' }
const SEM_FOTO = { _id: 'sem-foto', normal: FOTO_EM_BREVE, big: FOTO_EM_BREVE }

const storefront = (typeof window === 'object' && window.storefront) || {}
const getContextBody = () => (storefront.context && storefront.context.body) || {}
const getContextId = () => getContextBody()._id

const sanitizeProductBody = body => {
  const product = Object.assign({}, body)
  delete product.body_html
  delete product.body_text
  delete product.specifications
  delete product.inventory_records
  delete product.price_change_records
  return product
}

// As opções de medida aparecem em ordem de tamanho
const ProductVariations = {
  ...ProductVariationsBase,
  data () {
    return {
      ...ProductVariationsBase.data.call(this),
      faixas: {}
    }
  },
  methods: {
    ...ProductVariationsBase.methods,
    faixasDe: faixasDeMedida,
    // a faixa clicada; sem clique, a da medida escolhida; no começo, a primeira
    faixaAberta (grid, options) {
      if (this.faixas[grid] !== undefined) return this.faixas[grid]
      const escolhida = this.selectedOptions[grid]
      return Math.max(0, faixasDeMedida(options).findIndex(faixa => faixa.options.includes(escolhida)))
    },
    opcoesVisiveis (grid, options) {
      const faixas = faixasDeMedida(options)
      return faixas.length ? faixas[this.faixaAberta(grid, options)].options : options
    }
  },
  computed: {
    ...ProductVariationsBase.computed,
    variationsGrids () {
      return ordemMedidas(getVariationsGrids(this.product))
    }
  }
}

export default {
  name: 'TheProduct',

  components: {
    Portal,
    ALink,
    AAlert,
    APicture,
    APrices,
    AShare,
    KitProductVariations,
    ProductVariations,
    VariationsTable,
    ProductGallery,
    QuantitySelector,
    ShippingCalculator,
    PaymentOption
  },

  props: {
    productId: {
      type: String,
      default () {
        return getContextId()
      }
    },
    product: Object,
    headingTag: {
      type: String,
      default: 'h1'
    },
    buyText: String,
    galleryColClassName: {
      type: String,
      default: 'col-12 col-md-6'
    },
    hasPromotionTimer: Boolean,
    hasStickyBuyButton: {
      type: Boolean,
      default: true
    },
    hasQuantitySelector: Boolean,
    canAddToCart: {
      type: Boolean,
      default: true
    },
    hasBuyButton: {
      type: Boolean,
      default: true
    },
    lowQuantityToWarn: {
      type: Number,
      default: 12
    },
    maxVariationOptionsBtns: Number,
    isQuickview: Boolean,
    paymentAppsSort: {
      type: Array,
      default () {
        return window.ecomPaymentApps || []
      }
    },
    quoteLink: String,
    isSSR: Boolean,
    ecomPassport: {
      type: Object,
      default () {
        return ecomPassport
      }
    },
    accountUrl: {
      type: String,
      default: '/app/#/account/'
    }
  },

  data () {
    return {
      body: {},
      fixedPrice: null,
      selectedVariationId: null,
      chosenOptions: {},
      autoGrids: [],
      isAutoSelecting: false,
      currentGalleyImg: 1,
      isOnCart: false,
      qntToBuy: 1,
      isStickyBuyVisible: false,
      isFavorite: false,
      hasClickedBuy: false,
      hasLoadError: false,
      paymentOptions: [],
      customizations: [],
      kitItems: [],
      localHasQuantitySelector: false,
      currentTimer: null,
      hasMaxQuantityAlert: false,
      isTableView: ehVisualTabela() // SÓ PRÉVIA
    }
  },

  computed: {
    unidade () {
      return unidadeDeVenda(this.body)
    },

    // Com fotos ligadas às variações, a galeria mostra só as da opção escolhida (antes, as da primeira):
    // a foto ligada e as outras do mesmo acabamento, que têm o mesmo texto alternativo
    linkedPictures () {
      const { pictures, variations } = this.body
      if (!pictures || !pictures.length || !(variations || []).some(item => item.picture_id)) {
        return undefined
      }
      const alt = ({ normal }) => normal && normal.alt
      const doMesmoAcabamento = picture => [
        picture,
        ...pictures.filter(item => item !== picture && alt(item) && alt(item) === alt(picture) &&
          !variations.some(variation => variation.picture_id === item._id))
      ]
      if (!this.selectedVariationId && !Object.keys(this.chosenOptions).length) {
        return doMesmoAcabamento(pictures[0])
      }
      const options = this.selectedVariationId ? [this.selectedVariation] : this.candidateVariations
      const picture = pictures.find(({ _id }) => options.some(item => item.picture_id === _id))
      return picture ? doMesmoAcabamento(picture) : [SEM_FOTO]
    },

    // Muda junto com a foto única, para a galeria recomeçar com ela
    galleryKey () {
      const picture = this.linkedPictures && this.linkedPictures[0]
      return picture && picture._id !== this.htmlPictureId ? picture._id : ''
    },

    galleryGlideOptions () {
      const options = { type: 'slider', autoplay: false, rewind: false }
      return this.linkedPictures && this.linkedPictures.length === 1 ? { ...options, swipeThreshold: false, dragThreshold: false } : options
    },

    i19addToFavorites: () => i18n(i19addToFavorites),
    i19close: () => i18n(i19close),
    i19days: () => i18n(i19days),
    i19discountOf: () => i18n(i19discountOf),
    i19endsIn: () => i18n(i19endsIn),
    i19freeShippingFrom: () => i18n(i19freeShippingFrom),
    i19loadProductErrorMsg: () => i18n(i19loadProductErrorMsg),
    i19offer: () => i18n(i19offer),
    i19only: () => i18n(i19only),
    i19outOfStock: () => i18n(i19outOfStock),
    i19paymentOptions: () => i18n(i19paymentOptions),
    i19perUnit: () => i18n(i19perUnit),
    i19productionDeadline: () => i18n(i19productionDeadline),
    i19removeFromFavorites: () => i18n(i19removeFromFavorites),
    i19retry: () => i18n(i19retry),
    i19selectVariationMsg: () => i18n(i19selectVariationMsg),
    i19unavailable: () => i18n(i19unavailable),
    i19quoteProduct: () => 'Cotar produto',
    i19units: () => i18n(i19units).toLowerCase(),
    i19unitsInStock: () => i18n(i19unitsInStock),
    i19workingDays: () => i18n(i19workingDays),

    selectedVariation () {
      return this.selectedVariationId
        ? this.body.variations.find(({ _id }) => _id === this.selectedVariationId)
        : {}
    },

    name () {
      return this.selectedVariation.name || getName(this.body)
    },

    selectedSku () {
      return this.selectedVariation.sku || this.body.sku
    },

    isInStock () {
      return checkInStock(this.body)
    },

    // Página toda sem estoque: as medidas continuam à vista, para o cliente
    // conferir medida e preço; quem avisa "Sem estoque" é só o botão
    productForVariations () {
      if (this.isInStock || !this.hasVariations) return this.body
      return {
        ...this.body,
        variations: this.body.variations.map(({ quantity, ...variation }) => variation)
      }
    },

    isWithoutPrice () {
      return !getPrice(this.body)
    },

    // Variações que ainda cabem no que já foi escolhido; sem escolha, todas
    candidateVariations () {
      const grids = Object.keys(this.chosenOptions)
      return this.body.variations.filter(variation => {
        return grids.every(grid => getSpecTextValue(variation, grid) === this.chosenOptions[grid])
      })
    },

    pendingChoiceText () {
      const grids = Object.keys(getVariationsGrids(this.body))
      const index = grids.findIndex(grid => !this.chosenOptions[grid])
      const label = { bitola: 'a bitola', comprimento: 'o comprimento', acabamento: 'o acabamento', chave: 'a chave', colors: 'a cor', grao: 'o grão', conteudo: 'o conteúdo', voltage: 'a voltagem', capacidade: 'a capacidade', marca: 'a marca' }[grids[index]]
      return `Escolha ${label || (index > 0 ? 'as outras opções' : 'a medida')}`
    },

    minVariationPrice () {
      if (!this.hasVariations) return 0
      return this.candidateVariations.reduce((min, variation) => {
        const price = variation.price
        if (price > 0 && (min === 0 || price < min)) {
          return price
        }
        return min
      }, 0)
    },

    isFromPrice () {
      return this.isWithoutPrice && !!this.hasVariations && !this.selectedVariationId && this.minVariationPrice > 0
    },

    isVariationInStock () {
      return checkInStock(this.selectedVariationId ? this.selectedVariation : this.body)
    },

    isLogged () {
      return ecomPassport.checkAuthorization()
    },

    thumbnail () {
      return getImg(this.body, null, 'small')
    },

    productQuantity () {
      if (this.selectedVariation.quantity) {
        return this.selectedVariation.quantity
      } else if (this.body.quantity) {
        return this.body.quantity
      }
    },

    isLowQuantity () {
      return this.productQuantity > 0 && this.lowQuantityToWarn > 0 &&
        this.productQuantity <= this.lowQuantityToWarn
    },

    strBuy () {
      return this.buyText || i18n(i19buy)
    },

    discount () {
      const { body } = this
      const priceValue = this.fixedPrice || getPrice(body)
      return checkOnPromotion(body) || (body.price > priceValue)
        ? Math.round(((body.base_price - priceValue) * 100) / body.base_price)
        : 0
    },

    isOnSale () {
      const { body } = this
      return this.hasPromotionTimer &&
        checkOnPromotion(body) &&
        body.price_effective_date &&
        body.price_effective_date.end &&
        Date.now() < new Date(body.price_effective_date.end).getTime()
    },

    ghostProductForPrices () {
      const prices = {}
      ;['price', 'base_price'].forEach(field => {
        let price = this.selectedVariation[field] || this.body[field]
        if (!price && field === 'price' && this.isFromPrice) {
          price = this.minVariationPrice
        }
        if (price !== undefined) {
          this.customizations.forEach(customization => {
            if (customization.add_to_price) {
              price += this.getAdditionalPrice(customization.add_to_price)
            }
          })
        }
        prices[field] = price
      })
      const ghostProduct = { ...this.body }
      if (this.selectedVariationId) {
        Object.assign(ghostProduct, this.selectedVariation)
        delete ghostProduct.variations
      } else if (Object.keys(this.chosenOptions).length) {
        ghostProduct.variations = this.candidateVariations
      }
      return {
        ...ghostProduct,
        ...prices
      }
    },

    hasVariations () {
      return this.body.variations && this.body.variations.length
    },

    isKit () {
      return this.body.kit_composition && this.body.kit_composition.length
    },

    isKitWithVariations () {
      return this.kitItems.some(item => item.variations && item.variations.length)
    },

    progressiveDiscount () {
      // Pega os flags do produto ou da variação selecionada
      const flags = this.selectedVariationId 
        ? (this.selectedVariation.flags || this.body.flags)
        : this.body.flags
      
      if (!flags || !this.qntToBuy) return 0
      const discount = getProgressiveDiscount(flags, this.qntToBuy)
      if (!discount) return 0
      
      // Para cálculos internos, retorna a porcentagem ou converte para porcentagem equivalente
      if (discount.type === '%') {
        return discount.value
      } else if (discount.type === '$') {
        // Se é desconto em valor, tenta calcular equivalente em percentualif (getPrice(this.body) > 0) {
          return Math.round((discount.value * 100) / getPrice(this.body))
        
      }
      return false
    },

    progressiveDiscountData () {
      // Retorna os dados brutos do desconto progressivo para uso no template
      const flags = this.selectedVariationId 
        ? (this.selectedVariation.flags || this.body.flags)
        : this.body.flags
      
      if (!flags || !this.qntToBuy) return null
      return getProgressiveDiscount(flags, this.qntToBuy)
    },

    hasVariationsTable () {
      return this.isTableView && !this.isQuickview && !this.isKit && !!this.hasVariations &&
        !this.body.customizations &&
        this.body.variations.some(variation => {
          return getProgressiveTiers(getPrice(variation), variation.flags || this.body.flags).length
        })
    },

    minQuantity () {
      return this.body.min_quantity || 1
    },

    hasBuyBar () {
      return !this.isQuickview && !this.isKit && !this.hasVariationsTable && this.hasBuyButton &&
        !!this.body.available && this.isInStock && this.isVariationInStock &&
        !(this.isWithoutPrice && !this.hasVariations)
    },

    isWaitingVariationForTiers () {
      return !!this.hasVariations && !this.selectedVariationId && this.body.variations.some(variation => {
        const item = { ...this.body, ...variation }
        return getProgressiveTiers(getPrice(item), item.flags, this.minQuantity).length
      })
    },

    stockLimit () {
      // Saldo da variação escolhida (o do produto é a soma de todas as variações)
      const { quantity } = this.selectedVariation
      return typeof quantity === 'number' ? quantity : this.body.quantity
    },

    progressiveTiers () {
      const { flags } = this.ghostProductForPrices
      const tiers = getProgressiveTiers(getPrice(this.ghostProductForPrices), flags, this.minQuantity)
      return tiers.map(tier => ({
        ...tier,
        discountLabel: this.getTierDiscountLabel(flags, tier.quantity),
        isActive: this.qntToBuy >= tier.quantity &&
          (!tier.maxQuantity || this.qntToBuy <= tier.maxQuantity),
        isOutOfStock: typeof this.stockLimit === 'number' && tier.quantity > this.stockLimit
      }))
    },

    nextTierNotice () {
      if (this.hasVariations && !this.selectedVariationId) return null
      return getNextTierNotice({
        price: getPrice(this.ghostProductForPrices),
        flags: this.ghostProductForPrices.flags,
        quantity: this.qntToBuy,
        minQuantity: this.minQuantity,
        stock: this.stockLimit,
        unidade: this.unidade
      })
    },

    amountToBuy () {
      if (!(this.qntToBuy > 0) || (this.hasVariations && !this.selectedVariationId)) return 0
      const { flags } = this.ghostProductForPrices
      return getProgressiveTotal(getPrice(this.ghostProductForPrices), flags, this.qntToBuy)
    }
  },

  methods: {
    contar,
    contarCurto,
    getVariationsGrids,
    getSpecValueByText,
    formatMoney,

    setBody (data) {
      data = medidaPrimeiro(comEstoqueDePrevia(comFaixasDePrevia(data))) // SÓ PRÉVIA: os dois de dentro
      this.body = {
        ...data,
        
        
        inventory_records: []
      }
      this.$emit('update:product', data)
    },

    fetchProduct (isRetry = false) {
      const { productId } = this
      if (ehPaginaDeExemplo(productId)) { // SÓ PRÉVIA
        this.setBody(getContextBody())
        return Promise.resolve()
      }
      return store({
        url: `/products/${productId}.json`,
        axiosConfig: {
          timeout: isRetry ? 2500 : 6000
        }
      })
        .then(({ data }) => {
          this.setBody(data)
          if (getContextId() === productId) {
            storefront.context.body = this.body
          }
          this.hasLoadError = false
        })
        .catch(err => {
          console.error(err)
          const { response } = err
          if (!response || !(response.status >= 400 && response.status < 500)) {
            if (!isRetry) {
              this.fetchProduct(true)
            } else {
              this.setBody(getContextBody())
              if (!this.body.name || !this.body.price || !this.body.pictures) {
                this.hasLoadError = true
              }
            }
          }
        })
    },

    getAdditionalPrice ({ type, addition }) {
      return type === 'fixed'
        ? addition
        : getPrice(this.body) * addition / 100
    },

    formatAdditionalPrice (addToPrice) {
      if (addToPrice && addToPrice.addition) {
        return formatMoney(this.getAdditionalPrice(addToPrice))
      }
      return ''
    },

    setCustomizationOption (customization, text) {
      const index = this.customizations.findIndex(({ _id }) => _id === customization._id)
      if (text) {
        if (index > -1) {
          this.customizations[index].option = { text }
        } else {
          this.customizations.push({
            _id: customization._id,
            label: customization.label,
            add_to_price: customization.add_to_price,
            option: { text }
          })
        }
      } else if (index > -1) {
        this.customizations.splice(index, 1)
      }
    },

    handleGridOption ({ gridId, gridIndex }) {
      if (this.isAutoSelecting) return
      // clique do cliente: vale também para as próximas escolhas
      this.autoGrids = this.autoGrids.filter(grid => grid !== gridId)
      this.clearAutoOptions(gridIndex)
      this.$nextTick(() => this.completeOptions(gridIndex))
    },

    // Desmarca o que a página marcou sozinha depois da escolha que mudou
    clearAutoOptions (gridIndex) {
      const { variations } = this.$refs
      if (!variations) return
      this.autoGrids = this.autoGrids.filter(grid => {
        if (variations.orderedGrids.indexOf(grid) <= gridIndex) return true
        variations.$set(variations.selectedOptions, grid, undefined)
        return false
      })
    },

    // Marca sozinho o que só tem uma opção e reaplica o que o cliente já tinha escolhido
    completeOptions (gridIndex) {
      const { variations } = this.$refs
      if (!variations) return
      const { orderedGrids, filteredGrids, selectedOptions } = variations
      const isValid = grid => variations.variationsGrids[grid].includes(selectedOptions[grid])
      this.isAutoSelecting = true
      if (isValid(orderedGrids[0])) {
        orderedGrids.forEach((grid, index) => {
          if (index <= gridIndex) return
          const options = filteredGrids[grid] || []
          if (selectedOptions[grid]) {
            variations.selectOption(selectedOptions[grid], grid, index)
          } else if (options.length === 1 && orderedGrids.slice(0, index).every(isValid)) {
            this.autoGrids.push(grid)
            variations.selectOption(options[0], grid, index)
          }
        })
      }
      this.isAutoSelecting = false
      const chosen = {}
      orderedGrids.filter(isValid).forEach(grid => { chosen[grid] = selectedOptions[grid] })
      this.chosenOptions = chosen
    },

    getTierDiscountLabel (flags, quantity) {
      const discount = getProgressiveDiscount(flags, quantity)
      if (!discount) return 'sem desconto'
      return discount.type === '%' ? `${discount.value}% OFF` : `${formatMoney(discount.value)} OFF`
    },

    setQuantity (quantity) {
      const { minQuantity, stockLimit } = this
      this.hasMaxQuantityAlert = stockLimit > 0 && quantity > stockLimit
      this.qntToBuy = this.hasMaxQuantityAlert ? stockLimit : Math.max(quantity, minQuantity)
    },

    takeNextTier ({ target }) {
      const { quantity } = this.nextTierNotice
      const index = this.progressiveTiers.findIndex(tier => tier.quantity === quantity)
      const tier = target.closest('.product__tiers').querySelectorAll('.product__tier')[index]
      this.setQuantity(quantity)
      // o aviso some ao ser usado: leva o foco do teclado para a faixa escolhida
      this.$nextTick(() => {
        if (tier) tier.focus({ preventScroll: true })
      })
    },

    typeQuantity ({ target }) {
      const quantity = Number(target.value)
      // vazio, decimal ou abaixo do mínimo: espera terminar de digitar
      if (Number.isInteger(quantity) && quantity >= this.minQuantity) {
        this.setQuantity(quantity)
        if (this.qntToBuy !== quantity) {
          target.value = this.qntToBuy
        }
      }
    },

    endTypingQuantity ({ target }) {
      target.value = this.qntToBuy
    },

    toggleFavorite () {
      if (this.isLogged) {
        this.isFavorite = toggleFavorite(this.body._id, this.ecomPassport)
      }
    },

    buy () {
      this.hasClickedBuy = true
      const product = sanitizeProductBody(this.body)
      let variationId
      if (this.hasVariations) {
        if (this.selectedVariationId) {
          variationId = this.selectedVariationId
        } else {
          const { variations } = this.$refs
          if (variations && variations.$el.getBoundingClientRect().top < 0) {
            variations.$el.scrollIntoView({ block: 'center', behavior: 'smooth' })
          }
          return
        }
      }
      const customizations = [...this.customizations]
      this.$emit('buy', { product, variationId, customizations })
      // if (this.canAddToCart) {
      //   ecomCart.addProduct({ ...product, customizations }, variationId, this.qntToBuy)
      // }
      // DEPOIS
      if (this.canAddToCart) {
        const productToCart = { ...product, customizations }
        const discount = this.progressiveDiscountData
        if (discount) {
          const basePrice = (variationId && this.selectedVariation.price) || product.price
          if (basePrice) {
            if (!productToCart.base_price) {
              productToCart.base_price = basePrice
            }
            let finalPrice = basePrice
            if (discount.type === '%') {
              finalPrice = basePrice * (1 - discount.value / 100)
            } else if (discount.type === '$') {
              finalPrice = Math.max(0, basePrice - discount.value)
            }
            productToCart.price = parseFloat(finalPrice.toFixed(2))
          }
        }
        console.log(`apx`,productToCart)
        ecomCart.addProduct(productToCart, variationId, this.qntToBuy)
      }
      this.isOnCart = true
    },

    selectTableRow ({ variationId, quantity, price }) {
      this.selectedVariationId = variationId
      this.qntToBuy = quantity
      this.fixedPrice = price
    },

    buyTableRow ({ variationId, quantity }) {
      const product = sanitizeProductBody(this.body)
      this.$emit('buy', { product, variationId, customizations: [] })
      if (this.canAddToCart) {
        // o preço cheio vai para o carrinho, que aplica a faixa pelas flags da variação
        ecomCart.addProduct(product, variationId, quantity)
      }
      this.isOnCart = true
    },

    buyOrScroll () {
      if (this.hasVariations || this.isKit) {
        scrollToElement(this.$refs.actions)
      } else {
        this.buy()
      }
    }
  },

  watch: {
    selectedVariationId (variationId) {
      if (variationId) {
        if (this.hasClickedBuy) {
          this.hasClickedBuy = false
        }
        const { pathname } = window.location
        const searchParams = new URLSearchParams(window.location.search)
        searchParams.set('variation_id', variationId)
        window.history.pushState({
          pathname,
          params: searchParams.toString()
        }, '', `${pathname}?${searchParams.toString()}`)
        this.setQuantity(this.stockLimit > 0 ? Math.min(this.qntToBuy, this.stockLimit) : this.qntToBuy)
      }
    },

    // Outra foto no lugar da que veio no HTML: tira a do HTML, senão ficam as duas
    galleryKey: {
      handler (key) {
        const $picture = key && this.isSSR && document.querySelector('#product-gallery > .product__picture')
        if ($picture) {
          $picture.remove()
        }
      },
      immediate: true
    },

    // Na página do produto o código fica no HTML pronto, fora do componente
    selectedSku (sku) {
      const $sku = this.isSSR && document.querySelector('#product .product__sku')
      if ($sku && sku) {
        $sku.textContent = `COD: ${sku}`
      }
    },

    fixedPrice (price) {
      if (price > 0 && !this.isQuickview) {
        addIdleCallback(() => {
          modules({
            url: '/list_payments.json',
            method: 'POST',
            data: {
              amount: {
                total: price
              },
              items: [{
                ...sanitizeProductBody(this.body),
                product_id: this.body._id
              }],
              currency_id: this.body.currency_id || $ecomConfig.get('currency'),
              currency_symbol: this.body.currency_symbol || $ecomConfig.get('currency_symbol')
            }
          })
            .then(({ data }) => {
              if (Array.isArray(this.paymentAppsSort) && this.paymentAppsSort.length) {
                sortApps(data.result, this.paymentAppsSort)
              }
              this.paymentOptions = data.result
                .reduce((paymentOptions, appResult) => {
                  if (appResult.validated) {
                    paymentOptions.push({
                      app_id: appResult.app_id,
                      ...appResult.response
                    })
                  }
                  return paymentOptions
                }, [])
                .sort((a, b) => {
                  return a.discount_option && a.discount_option.value &&
                    !(b.discount_option && b.discount_option.value)
                    ? -1
                    : 1
                })
            })
            .catch(console.error)
        })
      }
    },

    hasBuyBar: {
      handler (hasBuyBar) {
        if (!this.isQuickview) {
          document.body.classList.toggle('has-buy-bar', hasBuyBar)
        }
      },
      immediate: true
    },

    isKit: {
      handler (isKit) {
        if (isKit && !this.kitItems.length) {
          const kitComposition = this.body.kit_composition
          const ecomSearch = new EcomSearch()
          ecomSearch
            .setPageSize(kitComposition.length)
            .setProductIds(kitComposition.map(({ _id }) => _id))
            .fetch(true)
            .then(() => {
              ecomSearch.getItems().forEach(product => {
                const { quantity } = kitComposition.find(({ _id }) => _id === product._id)
                const addKitItem = variationId => {
                  const item = ecomCart.parseProduct(product, variationId, quantity)
                  if (quantity) {
                    item.min_quantity = item.max_quantity = quantity
                  } else {
                    item.quantity = 0
                  }
                  this.kitItems.push({
                    ...item,
                    _id: genRandomObjectId()
                  })
                }
                addKitItem()
              })
            })
            .catch(console.error)
        }
      },
      immediate: true
    }
  },

  created () {
    // a foto que já veio no HTML da página
    const [htmlPicture] = getContextBody().pictures || []
    this.htmlPictureId = htmlPicture && htmlPicture._id
    const presetQntToBuy = () => {
      // mantém a quantidade já escolhida se o produto terminar de carregar depois
      this.qntToBuy = Math.max(this.qntToBuy, this.minQuantity)
    }
    if (this.product) {
      this.body = medidaPrimeiro(comEstoqueDePrevia(comFaixasDePrevia(this.product))) // SÓ PRÉVIA: os dois de dentro
      if (this.isSSR) {
        this.fetchProduct().then(presetQntToBuy)
      } else {
        presetQntToBuy()
      }
    } else {
      this.fetchProduct().then(presetQntToBuy)
    }
    this.isFavorite = checkFavorite(this.body._id || this.productId, this.ecomPassport)
  },

  mounted () {
    if (this.$refs.sticky && !this.isWithoutPrice) {
      let isBodyPaddingSet = false
      const setStickyBuyObserver = (isToVisible = true) => {
        const $anchor = this.$refs[isToVisible ? 'sticky' : 'buy']
        if (!$anchor) {
          return
        }
        const $tmpDiv = document.createElement('div')
        $anchor.parentNode.insertBefore($tmpDiv, $anchor)
        if (isToVisible) {
          $tmpDiv.style.position = 'absolute'
          $tmpDiv.style.bottom = isMobile ? '-1600px' : '-1000px'
        }
        const obs = lozad($tmpDiv, {
          rootMargin: '100px',
          threshold: 0,
          load: () => {
            this.isStickyBuyVisible = isToVisible
            if (isToVisible && !isBodyPaddingSet) {
              this.$nextTick(() => {
                const stickyHeight = this.$refs.sticky.offsetHeight
                document.body.style.paddingBottom = `${(stickyHeight + 4)}px`
                isBodyPaddingSet = true
              })
            }
            $tmpDiv.remove()
            setTimeout(() => {
              const createObserver = function () {
                setStickyBuyObserver(!isToVisible)
                document.removeEventListener('scroll', createObserver)
              }
              document.addEventListener('scroll', createObserver)
            }, 100)
          }
        })
        obs.observe()
      }
      setStickyBuyObserver()
    }
    if (this.isOnSale) {
      const promotionDate = new Date(this.body.price_effective_date.end)
      const now = Date.now()
      if (promotionDate.getTime() > now) {
        let targetDate
        const dayMs = 24 * 60 * 60 * 1000
        const daysBetween = Math.floor((promotionDate.getTime() - now) / dayMs)
        if (daysBetween > 2) {
          targetDate = new Date()
          targetDate.setHours(23, 59, 59, 999)
        } else {
          targetDate = promotionDate
        }
        const formatTime = (number) => number < 10 ? `0${number}` : number
        const getRemainingTime = () => {
          const distance = targetDate.getTime() - Date.now()
          const days = Math.floor(distance / dayMs)
          const hours = Math.floor((distance % dayMs) / (1000 * 60 * 60))
          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))
          const seconds = Math.floor((distance % (1000 * 60)) / 1000)
          return (days > 0 ? `${formatTime(days)}:` : '') +
            `${formatTime(hours)}:${formatTime(minutes)}:${formatTime(seconds)}`
        }
        this.currentTimer = setInterval(() => {
          this.$refs.timer.innerHTML = getRemainingTime()
        }, 1000)
      }
    }
    this.localHasQuantitySelector = true
  },

  destroyed () {
    if (this.currentTimer) {
      clearInterval(this.currentTimer)
    }
  }
}