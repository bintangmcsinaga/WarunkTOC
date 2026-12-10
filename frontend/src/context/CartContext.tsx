import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product } from '../types';

const CART_STORAGE_KEY = 'warung_toc_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  addItem: (product: Product, qty?: number) => { ok: boolean; message?: string };
  updateQuantity: (productId: string, quantity: number) => { ok: boolean; message?: string };
  removeItem: (productId: string) => void;
  clearCart: () => void;
  syncWithProducts: (latestProducts: Product[]) => void;
  getItemQuantity: (productId: string) => number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.productId === 'string' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = (product: Product, qty = 1): { ok: boolean; message?: string } => {
    if (!product.isActive || product.stock <= 0) {
      return { ok: false, message: `Stok ${product.name} sedang habis.` };
    }

    const existing = items.find((i) => i.productId === product.id);
    const nextQty = (existing?.quantity || 0) + qty;

    if (nextQty > product.stock) {
      return {
        ok: false,
        message: `Maksimal pesanan untuk ${product.name} adalah ${product.stock} (sesuai stok tersedia).`,
      };
    }

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = {
          ...clone[idx],
          name: product.name,
          price: product.price,
          image: product.image,
          stock: product.stock,
          categoryName: product.categoryName,
          quantity: clone[idx].quantity + qty,
        };
        return clone;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          stock: product.stock,
          categoryName: product.categoryName,
          quantity: qty,
        },
      ];
    });

    return { ok: true };
  };

  const updateQuantity = (productId: string, quantity: number): { ok: boolean; message?: string } => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return { ok: true };
    }

    const target = items.find((i) => i.productId === productId);
    if (!target) return { ok: false, message: 'Produk tidak ada di keranjang.' };

    if (quantity > target.stock) {
      return {
        ok: false,
        message: `Stok ${target.name} hanya tersisa ${target.stock}.`,
      };
    }

    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
    );
    return { ok: true };
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const syncWithProducts = (latestProducts: Product[]) => {
    const map = new Map(latestProducts.map((p) => [p.id, p]));
    setItems((prev) =>
      prev
        .map((item) => {
          const latest = map.get(item.productId);
          if (!latest) return item;
          if (!latest.isActive || latest.stock <= 0) return null;
          return {
            ...item,
            name: latest.name,
            price: latest.price,
            image: latest.image,
            stock: latest.stock,
            categoryName: latest.categoryName,
            quantity: Math.min(item.quantity, latest.stock),
          };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const getItemQuantity = (productId: string) =>
    items.find((i) => i.productId === productId)?.quantity || 0;

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        totalPrice,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        syncWithProducts,
        getItemQuantity,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
