"""ChickenBazaar backend API tests.

Covers: auth (mocked OTP), users, catalog (localities/banners/categories/butchers/products),
coupons, orders (CRUD + advance + status), admin (stats, stock, price, fresh-all).
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://bazaar-deliver-app.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def auth_user(session):
    """Authenticate with mocked OTP and return user dict."""
    r = session.post(f"{API}/auth/send-otp", json={"mobile": "9876543210"})
    assert r.status_code == 200
    r = session.post(f"{API}/auth/verify-otp", json={"mobile": "9876543210", "otp": "123456"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and "user" in data
    return data["user"]


# ---------- Health ----------
def test_root(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ---------- Auth (mocked OTP) ----------
class TestAuth:
    def test_send_otp_valid(self, session):
        r = session.post(f"{API}/auth/send-otp", json={"mobile": "9876543210"})
        assert r.status_code == 200
        body = r.json()
        assert body["success"] is True
        assert body["mock_otp"] == "123456"

    def test_send_otp_invalid_mobile(self, session):
        r = session.post(f"{API}/auth/send-otp", json={"mobile": "12345"})
        assert r.status_code == 400

    def test_verify_otp_invalid(self, session):
        r = session.post(f"{API}/auth/verify-otp", json={"mobile": "9876543210", "otp": "000000"})
        assert r.status_code == 400

    def test_verify_otp_success_returns_user(self, session):
        r = session.post(f"{API}/auth/verify-otp", json={"mobile": "9999911111", "otp": "123456"})
        assert r.status_code == 200
        data = r.json()
        assert data["token"].startswith("mock-token-")
        assert data["user"]["mobile"] == "9999911111"
        assert data["user"]["loyalty_coins"] == 120


# ---------- Users PATCH ----------
class TestUsers:
    def test_patch_user_persists(self, session, auth_user):
        uid = auth_user["id"]
        r = session.patch(f"{API}/users/{uid}", json={"name": "TEST_User", "locality": "loc-bandra", "language": "hi"})
        assert r.status_code == 200
        body = r.json()
        assert body["name"] == "TEST_User"
        assert body["locality"] == "loc-bandra"
        assert body["language"] == "hi"
        # GET to verify persistence
        r = session.get(f"{API}/users/{uid}")
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_User"

    def test_patch_user_not_found(self, session):
        r = session.patch(f"{API}/users/nonexistent-id", json={"name": "X"})
        assert r.status_code == 404


# ---------- Catalog ----------
class TestCatalog:
    def test_localities(self, session):
        r = session.get(f"{API}/localities")
        assert r.status_code == 200
        data = r.json()
        assert len(data) == 6
        assert any(l["id"] == "loc-bandra" for l in data)

    def test_banners(self, session):
        r = session.get(f"{API}/banners")
        assert r.status_code == 200
        assert len(r.json()) >= 3

    def test_categories(self, session):
        r = session.get(f"{API}/categories")
        assert r.status_code == 200
        data = r.json()
        assert len(data) == 5
        ids = {c["id"] for c in data}
        assert {"cat-whole", "cat-breasts", "cat-legs", "cat-mince", "cat-liver"} <= ids

    def test_butchers(self, session):
        r = session.get(f"{API}/butchers")
        assert r.status_code == 200
        assert len(r.json()) >= 4

    def test_butcher_detail(self, session):
        r = session.get(f"{API}/butchers/but-1")
        assert r.status_code == 200
        assert r.json()["name"] == "Halal Fresh Mart"

    def test_butcher_404(self, session):
        r = session.get(f"{API}/butchers/missing")
        assert r.status_code == 404


# ---------- Products ----------
class TestProducts:
    def test_list_all(self, session):
        r = session.get(f"{API}/products")
        assert r.status_code == 200
        data = r.json()
        assert len(data) == 10
        # ensure no _id leaks
        assert all("_id" not in p for p in data)

    def test_filter_category(self, session):
        r = session.get(f"{API}/products", params={"category_id": "cat-breasts"})
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 2
        assert all(p["category_id"] == "cat-breasts" for p in data)

    def test_filter_fresh_today(self, session):
        r = session.get(f"{API}/products", params={"fresh_today": "true"})
        assert r.status_code == 200
        data = r.json()
        assert all(p["fresh_today"] is True for p in data)

    def test_sort_price_asc(self, session):
        r = session.get(f"{API}/products", params={"sort": "price_asc"})
        assert r.status_code == 200
        prices = [p["price_per_kg"] for p in r.json()]
        assert prices == sorted(prices)

    def test_sort_price_desc(self, session):
        r = session.get(f"{API}/products", params={"sort": "price_desc"})
        assert r.status_code == 200
        prices = [p["price_per_kg"] for p in r.json()]
        assert prices == sorted(prices, reverse=True)

    def test_sort_rating(self, session):
        r = session.get(f"{API}/products", params={"sort": "rating"})
        assert r.status_code == 200
        ratings = [p["rating"] for p in r.json()]
        assert ratings == sorted(ratings, reverse=True)

    def test_product_detail_has_butcher_and_reviews(self, session):
        r = session.get(f"{API}/products/p-whole-1")
        assert r.status_code == 200
        body = r.json()
        assert body["id"] == "p-whole-1"
        assert body["butcher"]["id"] == "but-1"
        assert isinstance(body["reviews"], list)

    def test_product_404(self, session):
        r = session.get(f"{API}/products/missing")
        assert r.status_code == 404


# ---------- Coupons ----------
class TestCoupons:
    def test_fresh20_valid(self, session):
        r = session.post(f"{API}/coupons/validate", json={"code": "FRESH20", "subtotal": 500})
        assert r.status_code == 200
        body = r.json()
        assert body["valid"] is True
        assert body["discount"] == 100  # 20% of 500=100, capped at 100

    def test_fresh20_below_min(self, session):
        r = session.post(f"{API}/coupons/validate", json={"code": "FRESH20", "subtotal": 100})
        assert r.status_code == 200
        assert r.json()["valid"] is False

    def test_new50_flat(self, session):
        r = session.post(f"{API}/coupons/validate", json={"code": "NEW50", "subtotal": 300})
        assert r.status_code == 200
        body = r.json()
        assert body["valid"] is True
        assert body["discount"] == 50

    def test_weekend100_min_order(self, session):
        r = session.post(f"{API}/coupons/validate", json={"code": "WEEKEND100", "subtotal": 600})
        assert r.status_code == 200
        body = r.json()
        assert body["valid"] is True
        assert body["discount"] == 100

    def test_invalid_code(self, session):
        r = session.post(f"{API}/coupons/validate", json={"code": "BOGUS", "subtotal": 500})
        assert r.status_code == 200
        assert r.json()["valid"] is False

    def test_lowercase_code(self, session):
        r = session.post(f"{API}/coupons/validate", json={"code": "fresh20", "subtotal": 500})
        assert r.status_code == 200
        assert r.json()["valid"] is True


# ---------- Orders ----------
class TestOrders:
    @pytest.fixture(scope="class")
    def created_order(self, session, auth_user):
        payload = {
            "user_id": auth_user["id"],
            "items": [
                {"product_id": "p-whole-1", "weight_g": 1000, "quantity": 1},
                {"product_id": "p-breast-1", "weight_g": 500, "quantity": 2},
            ],
            "subtotal": 598,
            "discount": 0,
            "delivery_fee": 29,
            "total": 627,
            "delivery_slot": "morning",
            "address": {
                "full_name": "TEST_User", "mobile": "9876543210",
                "flat": "A-101", "building": "Test Tower",
                "locality": "Bandra West", "landmark": "Near park",
                "pincode": "400050",
            },
            "payment_method": "UPI",
        }
        r = session.post(f"{API}/orders", json=payload)
        assert r.status_code == 200, r.text
        return r.json()

    def test_create_order_fields(self, created_order):
        assert created_order["status"] == "PACKED"
        assert created_order["payment_status"] == "PAID"
        assert created_order["short_id"].startswith("CB")
        assert len(created_order["items"]) == 2
        assert created_order["agent_name"]
        assert 25 <= created_order["eta_minutes"] <= 45

    def test_get_order(self, session, created_order):
        r = session.get(f"{API}/orders/{created_order['id']}")
        assert r.status_code == 200
        assert r.json()["id"] == created_order["id"]

    def test_list_orders_by_user(self, session, auth_user, created_order):
        r = session.get(f"{API}/orders", params={"user_id": auth_user["id"]})
        assert r.status_code == 200
        ids = [o["id"] for o in r.json()]
        assert created_order["id"] in ids

    def test_advance_order_cycle(self, session, created_order):
        order_id = created_order["id"]
        seq = ["PICKED", "ON_WAY", "DELIVERED", "DELIVERED"]  # last clamps
        for expected in seq:
            r = session.post(f"{API}/orders/{order_id}/advance")
            assert r.status_code == 200
            assert r.json()["status"] == expected

    def test_update_order_status(self, session, auth_user):
        # create another order to mutate
        payload = {
            "user_id": auth_user["id"],
            "items": [{"product_id": "p-legs-1", "weight_g": 500, "quantity": 1}],
            "subtotal": 115, "discount": 0, "delivery_fee": 29, "total": 144,
            "delivery_slot": "evening",
            "address": {"full_name": "T", "mobile": "9876543210", "flat": "1", "building": "B", "locality": "Bandra", "landmark": "", "pincode": "400050"},
            "payment_method": "COD",
        }
        r = session.post(f"{API}/orders", json=payload)
        assert r.status_code == 200
        oid = r.json()["id"]
        assert r.json()["payment_status"] == "PENDING"  # COD => pending
        r = session.patch(f"{API}/orders/{oid}/status", json={"status": "ON_WAY"})
        assert r.status_code == 200
        assert r.json()["status"] == "ON_WAY"

    def test_order_invalid_product(self, session, auth_user):
        payload = {
            "user_id": auth_user["id"],
            "items": [{"product_id": "missing", "weight_g": 500, "quantity": 1}],
            "subtotal": 100, "discount": 0, "delivery_fee": 29, "total": 129,
            "delivery_slot": "morning",
            "address": {"full_name": "T", "mobile": "9876543210", "flat": "1", "building": "B", "locality": "B", "landmark": "", "pincode": "400050"},
            "payment_method": "CARD",
        }
        r = session.post(f"{API}/orders", json=payload)
        assert r.status_code == 400

    def test_order_404(self, session):
        r = session.get(f"{API}/orders/missing-id")
        assert r.status_code == 404


# ---------- Admin ----------
class TestAdmin:
    def test_stats(self, session):
        r = session.get(f"{API}/admin/stats")
        assert r.status_code == 200
        body = r.json()
        for k in ["total_orders", "delivered", "revenue", "products", "in_stock"]:
            assert k in body
        assert body["products"] >= 10

    def test_toggle_stock(self, session):
        r = session.patch(f"{API}/admin/products/p-liver-1/stock", json={"in_stock": False})
        assert r.status_code == 200
        assert r.json()["in_stock"] is False
        # verify
        r = session.get(f"{API}/products/p-liver-1")
        assert r.json()["in_stock"] is False
        # restore
        r = session.patch(f"{API}/admin/products/p-liver-1/stock", json={"in_stock": True})
        assert r.json()["in_stock"] is True

    def test_toggle_stock_404(self, session):
        r = session.patch(f"{API}/admin/products/missing/stock", json={"in_stock": True})
        assert r.status_code == 404

    def test_update_price(self, session):
        # capture original
        original = session.get(f"{API}/products/p-mince-2").json()["price_per_kg"]
        r = session.patch(f"{API}/admin/products/p-mince-2/price", json={"price_per_kg": 275})
        assert r.status_code == 200
        assert r.json()["price_per_kg"] == 275
        # verify
        assert session.get(f"{API}/products/p-mince-2").json()["price_per_kg"] == 275
        # restore
        session.patch(f"{API}/admin/products/p-mince-2/price", json={"price_per_kg": original})

    def test_update_price_404(self, session):
        r = session.patch(f"{API}/admin/products/missing/price", json={"price_per_kg": 100})
        assert r.status_code == 404

    def test_fresh_all_toggle(self, session):
        r = session.post(f"{API}/admin/fresh-stock/toggle-all", params={"fresh": "false"})
        assert r.status_code == 200
        assert r.json()["fresh_today"] is False
        # verify a product
        assert session.get(f"{API}/products/p-whole-1").json()["fresh_today"] is False
        # restore
        r = session.post(f"{API}/admin/fresh-stock/toggle-all", params={"fresh": "true"})
        assert r.json()["fresh_today"] is True
        assert session.get(f"{API}/products/p-whole-1").json()["fresh_today"] is True
