# ChickenBazaar — Product Requirements Document

## Overview
Hyperlocal fresh chicken delivery app for Indian cities (Mumbai-first). Consumer Expo mobile app + web-accessible butcher admin panel.

## Stack
- Frontend: Expo (SDK 54) + React Native + expo-router + @expo/vector-icons
- Backend: FastAPI + Motor (MongoDB)
- Storage: AsyncStorage (cart, user, language) — offline-capable catalog by caching last API response implicitly through component state

## User-Facing Flows (Mobile)
1. **Splash → Login**: OTP auth (MOCKED — any mobile, OTP `123456`)
2. **Locality**: Choose from 6 Mumbai localities (Bandra West, Andheri West, Powai, Juhu, Worli, Dadar)
3. **Home (tab)**: Location pill + Hindi/EN toggle, 3 promo banners, 5 category pills, 4 featured butchers, top-selling products with animated Fresh badge + FSSAI chip
4. **Product Listing**: Category pills, Fresh-today toggle, sort by rating / price asc / price desc
5. **Product Detail**: Large vector icon hero, pulsing Fresh badge, FSSAI, weight selector (500g/1kg/2kg/etc.) with live price calc, nutrition chips, butcher profile, reviews, haptic Add-to-Cart
6. **Cart (tab)**: qty steppers, remove, coupon (FRESH20 / NEW50 / WEEKEND100), slot selector (7–9 AM / 5–7 PM), order summary
7. **Checkout**: Indian address form (flat/building/landmark/pincode), payment radio (UPI / Card / COD — all MOCKED), place order
8. **Order Tracking**: Animated map with bouncing delivery pin, ETA countdown, 4-step progress tracker (Packed → Picked → On way → Delivered), agent card with call button, demo "Advance status" button
9. **Orders (tab)**: past orders with 1-tap Reorder
10. **Profile (tab)**: loyalty coins card, subscription teaser, WhatsApp support + share, admin panel link, logout

## Web Admin Panel (`/admin`)
- Stats: Revenue, total orders, delivered, in-stock count (KPI cards)
- Orders: full queue with address + "Advance" action per order
- Inventory: per-product price edit + in-stock toggle
- Top bar: master "Fresh stock today" toggle (applies to all products)

## Design System
- Primary terracotta `#D85A30`, cream `#FAF6F0`, saffron accent `#F4B942`
- Icon-only product cards (MaterialCommunityIcons: food-turkey, food-steak, food-drumstick, bowl-mix, heart-outline)
- Animated Fresh badge (scale pulse), bouncing delivery pin, haptic on Add-to-Cart

## Localisation
- Hindi + English toggle everywhere (stored in AsyncStorage)
- INR formatting with `en-IN` locale
- Indian address format

## Backend Endpoints
- `POST /api/auth/send-otp`, `POST /api/auth/verify-otp`
- `GET /api/users/{id}`, `PATCH /api/users/{id}`
- `GET /api/localities`, `/banners`, `/categories`, `/butchers`, `/butchers/{id}`
- `GET /api/products` (filter: category_id, fresh_today, sort=rating|price_asc|price_desc), `GET /api/products/{id}`
- `POST /api/coupons/validate`
- `POST /api/orders`, `GET /api/orders?user_id=`, `GET /api/orders/{id}`, `PATCH /api/orders/{id}/status`, `POST /api/orders/{id}/advance`
- Admin: `GET /api/admin/stats`, `PATCH /api/admin/products/{id}/stock`, `PATCH /api/admin/products/{id}/price`, `POST /api/admin/fresh-stock/toggle-all`

## MOCKED Integrations (per user's choice)
- **OTP**: any 10-digit mobile → OTP is `123456`
- **Payment (UPI/Card/COD)**: order created with `payment_status = PAID` for UPI/CARD, `PENDING` for COD. No real gateway calls.
- **Live map**: CSS grid + static path + animated emoji pin (no Google Maps key needed)

## Non-functionals shipped
- FSSAI badge on every product card & detail screen
- Animated fresh-today badge (Animated API, 1s pulse loop)
- Haptic feedback on Add to Cart (expo-haptics)
- Offline-capable cart persisted via AsyncStorage
- WhatsApp referral share via `Linking.openURL('whatsapp://send?text=...')`
- Hindi + English toggle persisted
