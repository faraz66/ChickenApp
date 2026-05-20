import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { strings, Lang, StringKey } from './i18n';
import { api } from './api';

// ---------- Auth ----------
export type User = {
  id: string;
  mobile: string;
  name?: string | null;
  locality?: string | null;
  loyalty_coins: number;
  language: string;
};

type AuthCtx = {
  user: User | null;
  token: string | null;
  ready: boolean;
  setAuth: (u: User | null, t: string | null) => Promise<void>;
  updateUser: (u: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthCtx>({} as AuthCtx);

// ---------- Cart ----------
export type CartItem = {
  product_id: string;
  name_en: string;
  name_hi: string;
  icon: string;
  price_per_kg: number;
  weight_g: number;
  quantity: number;
  butcher_id: string;
};

type CartCtx = {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (product_id: string, weight_g: number) => void;
  updateQty: (product_id: string, weight_g: number, qty: number) => void;
  clear: () => void;
  subtotal: number;
  itemCount: number;
};

const CartContext = createContext<CartCtx>({} as CartCtx);

// ---------- i18n ----------
type I18nCtx = {
  lang: Lang;
  t: (k: StringKey) => string;
  setLang: (l: Lang) => void;
};
const I18nContext = createContext<I18nCtx>({} as I18nCtx);

// ---------- Provider ----------
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    (async () => {
      try {
        const [u, t, c, l] = await Promise.all([
          AsyncStorage.getItem('user'),
          AsyncStorage.getItem('token'),
          AsyncStorage.getItem('cart'),
          AsyncStorage.getItem('lang'),
        ]);
        if (u) setUser(JSON.parse(u));
        if (t) setToken(t);
        if (c) setItems(JSON.parse(c));
        if (l === 'hi' || l === 'en') setLangState(l);
      } catch {}
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem('cart', JSON.stringify(items)).catch(() => {});
  }, [items]);

  const setAuth = useCallback(async (u: User | null, t: string | null) => {
    setUser(u);
    setToken(t);
    if (u) await AsyncStorage.setItem('user', JSON.stringify(u));
    else await AsyncStorage.removeItem('user');
    if (t) await AsyncStorage.setItem('token', t);
    else await AsyncStorage.removeItem('token');
  }, []);

  const updateUser = useCallback(async (patch: Partial<User>) => {
    setUser((prev) => {
      const next = prev ? { ...prev, ...patch } : prev;
      if (next) AsyncStorage.setItem('user', JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    setToken(null);
    setItems([]);
    await AsyncStorage.multiRemove(['user', 'token', 'cart']);
  }, []);

  const add = useCallback((item: CartItem) => {
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.product_id === item.product_id && x.weight_g === item.weight_g);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        return next;
      }
      return [...prev, item];
    });
    if (user) {
      api.addToCart(user.id, { product_id: item.product_id, weight_g: item.weight_g, quantity: item.quantity }).catch(() => {});
    }
  }, [user]);

  const remove = useCallback((product_id: string, weight_g: number) => {
    setItems((prev) => prev.filter((x) => !(x.product_id === product_id && x.weight_g === weight_g)));
    if (user) {
      api.deleteCartItem(user.id, product_id).catch(() => {});
    }
  }, [user]);

  const updateQty = useCallback((product_id: string, weight_g: number, qty: number) => {
    setItems((prev) =>
      prev
        .map((x) =>
          x.product_id === product_id && x.weight_g === weight_g ? { ...x, quantity: qty } : x
        )
        .filter((x) => x.quantity > 0)
    );
    if (user) {
      if (qty <= 0) api.deleteCartItem(user.id, product_id).catch(() => {});
      else api.updateCartItem(user.id, product_id, qty).catch(() => {});
    }
  }, [user]);

  const clear = useCallback(() => {
    setItems([]);
    if (user) {
      api.clearCart(user.id).catch(() => {});
    }
  }, [user]);

  const subtotal = useMemo(
    () => items.reduce((s, it) => s + Math.round((it.price_per_kg * it.weight_g) / 1000) * it.quantity, 0),
    [items]
  );
  const itemCount = useMemo(() => items.reduce((s, it) => s + it.quantity, 0), [items]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem('lang', l).catch(() => {});
  }, []);

  const t = useCallback((k: StringKey) => strings[lang][k] || strings.en[k] || k, [lang]);

  return (
    <AuthContext.Provider value={{ user, token, ready, setAuth, updateUser, logout }}>
      <CartContext.Provider value={{ items, add, remove, updateQty, clear, subtotal, itemCount }}>
        <I18nContext.Provider value={{ lang, t, setLang }}>{children}</I18nContext.Provider>
      </CartContext.Provider>
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
export const useCart = () => useContext(CartContext);
export const useI18n = () => useContext(I18nContext);

export function itemLinePrice(it: CartItem) {
  return Math.round((it.price_per_kg * it.weight_g) / 1000) * it.quantity;
}

export function formatGrams(g: number) {
  if (g >= 1000) return `${g / 1000} kg`;
  return `${g} g`;
}

export function formatINR(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}
