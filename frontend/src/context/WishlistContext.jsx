import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistItems([]);
      return;
    }
    setWishlistLoading(true);
    try {
      const { data } = await api.get('/wishlist/');
      setWishlistItems(data);
    } catch {
      setWishlistItems([]);
    } finally {
      setWishlistLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const getWishlistItem = (bookId) =>
    wishlistItems.find((item) => item.book?.id === bookId);

  const isInWishlist = (bookId) => Boolean(getWishlistItem(bookId));

  const toggleWishlist = async (book) => {
    if (!isAuthenticated) {
      showToast('Please log in to save books to your wishlist.', 'error');
      return false;
    }

    const existing = getWishlistItem(book.id);
    if (existing) {
      try {
        await api.delete(`/wishlist/${existing.id}/`);
        setWishlistItems((prev) => prev.filter((item) => item.id !== existing.id));
        showToast(`Removed "${book.title}" from wishlist.`, 'info');
        return false;
      } catch {
        showToast('Could not update wishlist.', 'error');
        return true;
      }
    } else {
      try {
        const { data } = await api.post('/wishlist/', { book_id: book.id });
        setWishlistItems((prev) => [data, ...prev.filter((i) => i.id !== data.id)]);
        showToast(`Saved "${book.title}" to wishlist!`, 'success');
        return true;
      } catch {
        showToast('Could not save to wishlist.', 'error');
        return false;
      }
    }
  };

  const removeFromWishlist = async (wishlistItemId) => {
    try {
      await api.delete(`/wishlist/${wishlistItemId}/`);
      setWishlistItems((prev) => prev.filter((item) => item.id !== wishlistItemId));
      showToast('Removed from wishlist.', 'info');
    } catch {
      showToast('Could not remove item from wishlist.', 'error');
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistLoading,
        fetchWishlist,
        isInWishlist,
        getWishlistItem,
        toggleWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
