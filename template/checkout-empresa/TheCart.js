// Carrinho padrão da loja, com o preço de empresa abaixo do total.
import TheCart from '@ecomplus/storefront-components/src/js/TheCart.js'
import CarrinhoEmpresa from './CarrinhoEmpresa.vue'

export default {
  ...TheCart,
  components: { ...TheCart.components, CarrinhoEmpresa }
}
