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

  // ---------- Cart ----------
  getCart: (userId: string) => req(`/users/${userId}/cart`),
  addToCart: (userId: string, body: any) => req(`/users/${userId}/cart`, { method: 'POST', body: JSON.stringify(body) }),
  updateCartItem: (userId: string, productId: string, quantity: number) => req(`/users/${userId}/cart/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  deleteCartItem: (userId: string, productId: string) => req(`/users/${userId}/cart/${productId}`, { method: 'DELETE' }),
  clearCart: (userId: string) => req(`/users/${userId}/cart/clear`, { method: 'DELETE' }),

  // ---------- Addresses ----------
  getAddresses: (userId: string) => req(`/users/${userId}/addresses`),
  addAddress: (userId: string, body: any) => req(`/users/${userId}/addresses`, { method: 'POST', body: JSON.stringify(body) }),
  deleteAddress: (userId: string, addressId: string) => req(`/users/${userId}/addresses/${addressId}`, { method: 'DELETE' }),

  // ---------- Favorites ----------
  getFavorites: (userId: string) => req(`/users/${userId}/favorites`),
  addFavorite: (userId: string, productId: string) => req(`/users/${userId}/favorites`, { method: 'POST', body: JSON.stringify({ product_id: productId }) }),
  removeFavorite: (userId: string, productId: string) => req(`/users/${userId}/favorites/${productId}`, { method: 'DELETE' }),

  // ---------- Payments ----------
  createPaymentOrder: (amount: number) => req('/payments/create-order', { method: 'POST', body: JSON.stringify({ amount }) }),
  verifyPayment: (paymentId: string, orderId: string) => req(`/payments/verify?payment_id=${paymentId}&order_id=${orderId}`, { method: 'POST' }),

  // ---------- Reviews ----------
  submitReview: (orderId: string, body: any) => req(`/orders/${orderId}/reviews`, { method: 'POST', body: JSON.stringify(body) }),

  // ---------- Tracking & Support ----------
  getTracking: (orderId: string) => req(`/orders/${orderId}/tracking`),
  createTicket: (userId: string, body: any) => req(`/support/tickets?user_id=${userId}`, { method: 'POST', body: JSON.stringify(body) }),
  getFaqs: () => req('/support/faqs'),
  savePushToken: (userId: string, token: string) => req(`/users/${userId}/push-token`, { method: 'POST', body: JSON.stringify({ token }) }),
  getNotifications: (userId: string) => req(`/users/${userId}/notifications`),
};
