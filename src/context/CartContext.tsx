import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Product } from '../types/models';
import { marketplaceFacade } from '../patterns/facade/MarketplaceFacade';
import { CartSyncObserver, LiveBannerObserver } from '../patterns/observer/MarketplaceObserver';

interface CartContextValue {
  cartItems: Product[];
  lastBanner: string | null;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  dismissBanner: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [lastBanner, setLastBanner] = useState<string | null>(null);

  const removeFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product_id !== productId));
  };

  // Register custom OOP Observers on the MarketplaceEventSubject
  useEffect(() => {
    const cartSyncObserver = new CartSyncObserver((soldProductId) => {
      removeFromCart(soldProductId);
    });
    const bannerObserver = new LiveBannerObserver((msg) => {
      setLastBanner(msg);
    });

    marketplaceFacade.eventSubject.registerObserver(cartSyncObserver);
    marketplaceFacade.eventSubject.registerObserver(bannerObserver);

    return () => {
      marketplaceFacade.eventSubject.unregisterObserver(cartSyncObserver);
      marketplaceFacade.eventSubject.unregisterObserver(bannerObserver);
    };
  }, []);

  const addToCart = (product: Product) => {
    if (product.availability_status !== 'available') {
      Alert.alert('Unavailable', 'This product is no longer available for purchase.');
      return;
    }
    setCartItems((prev) => {
      if (prev.some((item) => item.product_id === product.product_id)) {
        Alert.alert('Already in Cart', `${product.title} is already in your shopping cart.`);
        return prev;
      }
      Alert.alert('Added to Cart', `${product.title} added to your cart.`);
      return [...prev, product];
    });
  };

  const clearCart = () => setCartItems([]);
  const dismissBanner = () => setLastBanner(null);

  return (
    <CartContext.Provider
      value={{ cartItems, lastBanner, addToCart, removeFromCart, clearCart, dismissBanner }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};