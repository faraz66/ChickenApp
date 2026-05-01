const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || '';

async function req(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  sendOtp: (mobile: string) => req('/auth/send-otp', { method: 'POST', body: JSON.stringify({ mobile }) }),
  verifyOtp: (mobile: string, otp: string) => req('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ mobile, otp }) }),
  updateUser: (userId: string, data: any) => req(`/users/${userId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  getLocalities: () => req('/localities'),
  getBanners: () => req('/banners'),
  getCategories: () => req('/categories'),
  getButchers: () => req('/butchers'),
  getButcher: (id: string) => req(`/butchers/${id}`),
  getProducts: (params: Record<string, any> = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') q.append(k, String(v));
    });
    const qs = q.toString();
    return req(`/products${qs ? '?' + qs : ''}`);
  },
  getProduct: (id: string) => req(`/products/${id}`),
  validateCoupon: (code: string, subtotal: number) =>
    req('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),
  createOrder: (body: any) => req('/orders', { method: 'POST', body: JSON.stringify(body) }),
  listOrders: (userId?: string) => req(`/orders${userId ? '?user_id=' + userId : ''}`),
  getOrder: (id: string) => req(`/orders/${id}`),
  advanceOrder: (id: string) => req(`/orders/${id}/advance`, { method: 'POST' }),
  adminStats: () => req('/admin/stats'),
  adminToggleStock: (id: string, in_stock: boolean) =>
    req(`/admin/products/${id}/stock`, { method: 'PATCH', body: JSON.stringify({ in_stock }) }),
  adminUpdatePrice: (id: string, price_per_kg: number) =>
    req(`/admin/products/${id}/price`, { method: 'PATCH', body: JSON.stringify({ price_per_kg }) }),
  adminFreshAll: (fresh: boolean) => req(`/admin/fresh-stock/toggle-all?fresh=${fresh}`, { method: 'POST' }),
};
