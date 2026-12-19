import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const EMPTY_CART = { items: [], total_items: 0, total_price: '0.00' };

function formatCartItem(item) {
  return {
    ...item,
    id: item.id,
    book_id: item.book_id ?? item.book?.id,
    quantity: Number(item.quantity),
    subtotal: Number(item.subtotal ?? Number(item.book?.price || 0) * Number(item.quantity || 0)),
    book: item.book ? { ...item.book, price: Number(item.book.price) } : item.book,
  };
}

function formatCart(cart) {
  return {
    ...cart,
    items: (cart.items || []).map(formatCartItem),
    total_items: Number(cart.total_items || 0),
    total_price: Number(cart.total_price || 0),
  };
}

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setCartLoading(true);
    try {
      const { data } = await api.get('/cart/');
      setCart(formatCart(data));
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (bookId, quantity = 1) => {
    if (!isAuthenticated) {
      showToast('Please log in to add books to your cart.', 'error');
      return false;
    }
    try {
      const { data } = await api.post('/cart/add/', { book: bookId, quantity });
      setCart(formatCart(data));
      showToast('Book added to your shopping cart!', 'success');
      return true;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Could not add book to cart.';
      showToast(msg, 'error');
      return false;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const { data } = await api.patch(`/cart/items/${itemId}/`, { quantity });
      setCart(formatCart(data));
      return true;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Could not update quantity.';
      showToast(msg, 'error');
      return false;
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      await api.delete(`/cart/items/${itemId}/`);
      await fetchCart();
      showToast('Removed book from cart.', 'info');
      return true;
    } catch {
      showToast('Could not remove item from cart.', 'error');
      return false;
    }
  };

  const clearCart = async () => {
    try {
      const { data } = await api.delete('/cart/clear/');
      setCart(formatCart(data));
    } catch {
      setCart(EMPTY_CART);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        resetLocalCart: () => setCart(EMPTY_CART),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
