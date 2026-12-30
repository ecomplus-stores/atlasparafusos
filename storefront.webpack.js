const path = require('path')

module.exports = () => ({
  resolve: {
    alias: {
      
      './html/SearchEngine.html': path.resolve(__dirname, 'template/atlas/SearchEngine.html'),   
      './js/SearchEngine.js': path.resolve(__dirname, 'template/atlas/SearchEngine.js'), 
     './html/APrices.html': path.resolve(__dirname, 'template/atlas/APrices.html'),
      './js/APrices.js': path.resolve(__dirname, 'template/atlas/APrices.js'),
      './html/LoginBlock.html': path.resolve(__dirname, 'template/atlas/LoginBlock.html'),
      './js/ShippingCalculator.js': path.resolve(__dirname, 'template/atlas/ShippingCalculator.js'),
      './html/TheProduct.html': path.resolve(__dirname, 'template/atlas/TheProduct.html'),
        './js/TheProduct.js': path.resolve(__dirname, 'template/atlas/TheProduct.js'),
        './html/CartItem.html': path.resolve(__dirname, 'template/atlas/CartItem.html'),
        './js/CartItem.js': path.resolve(__dirname, 'template/atlas/CartItem.js'),
        './html/QuantitySelector.html': path.resolve(__dirname, 'template/atlas/QuantitySelector.html'),
        './js/QuantitySelector.js': path.resolve(__dirname, 'template/atlas/QuantitySelector.js'),
        './html/CartQuickview.html': path.resolve(__dirname, 'template/atlas/CartQuickview.html'),
        './js/CartQuickview.js': path.resolve(__dirname, 'template/atlas/CartQuickview.js'),
         './html/ProductCard.html': path.resolve(__dirname, 'template/atlas/ProductCard.html'),
        './js/ProductCard.js': path.resolve(__dirname, 'template/atlas/ProductCard.js'),
        './html/ProductVariations.html': path.resolve(__dirname, 'template/atlas/ProductVariations.html'),
         './html/InstantSearch.html': path.resolve(__dirname, 'template/atlas/InstantSearch.html'),
        './js/InstantSearch.js': path.resolve(__dirname, 'template/atlas/InstantSearch.js'),
        './html/EcCheckout.html': path.resolve(__dirname, 'template/checkout-empresa/EcCheckout.html'),
        './js/EcCheckout.js': path.resolve(__dirname, 'template/checkout-empresa/EcCheckout.js'),
        './html/TheCart.html': path.resolve(__dirname, 'template/checkout-empresa/TheCart.html'),
        './js/TheCart.js': path.resolve(__dirname, 'template/checkout-empresa/TheCart.js'),
        './html/EcSummary.html': path.resolve(__dirname, 'template/atlas/EcSummary.html'),
        // './js/EcSummary.js': path.resolve(__dirname, 'template/atlas/EcSummary.js'),
        // './html/EcCheckout.html': path.resolve(__dirname, 'template/atlas/EcCheckout.html'),   
        // './js/EcCheckout.js': path.resolve(__dirname, 'template/atlas/EcCheckout.js'), 
        
    }
  },
})
