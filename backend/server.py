from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import random
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="ChickenBazaar API")
api_router = APIRouter(prefix="/api")

logger = logging.getLogger("chickenbazaar")
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')


# ---------- Utils ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


# ---------- Models ----------
class OTPSendIn(BaseModel):
    mobile: str


class OTPVerifyIn(BaseModel):
    mobile: str
    otp: str


class User(BaseModel):
    id: str
    mobile: str
    name: Optional[str] = None
    locality: Optional[str] = None
    loyalty_coins: int = 120
    language: str = "en"


class AuthOut(BaseModel):
    token: str
    user: User


class Locality(BaseModel):
    id: str
    name: str
    city: str
    pincode: str


class Banner(BaseModel):
    id: str
    title: str
    subtitle: str
    discount: str
    bg_color: str
    icon: str


class Category(BaseModel):
    id: str
    name_en: str
    name_hi: str
    icon: str


class Butcher(BaseModel):
    id: str
    name: str
    area: str
    rating: float
    reviews_count: int
    years: int
    fssai: str
    avatar_emoji: str
    about: str


class Review(BaseModel):
    id: str
    user_name: str
    rating: int
    comment: str
    created_at: str


class Product(BaseModel):
    id: str
    name_en: str
    name_hi: str
    category_id: str
    butcher_id: str
    price_per_kg: int
    mrp_per_kg: int
    weights: List[int]  # grams
    fresh_today: bool
    rating: float
    reviews_count: int
    nutrition: dict
    about: str
    icon: str
    fssai: str
    sold_today: int
    in_stock: bool = True


class CouponValidateIn(BaseModel):
    code: str
    subtotal: int


class CouponValidateOut(BaseModel):
    valid: bool
    discount: int = 0
    message: str = ""


class CartItemIn(BaseModel):
    product_id: str
    weight_g: int
    quantity: int


class Address(BaseModel):
    full_name: str
    mobile: str
    flat: str
    building: str
    locality: str
    landmark: Optional[str] = ""
    pincode: str


class OrderCreateIn(BaseModel):
    user_id: str
    items: List[CartItemIn]
    subtotal: int
    discount: int = 0
    delivery_fee: int = 29
    total: int
    coupon_code: Optional[str] = None
    delivery_slot: str
    address: Address
    payment_method: Literal["UPI", "CARD", "COD"]


class OrderItem(BaseModel):
    product_id: str
    name_en: str
    icon: str
    weight_g: int
    quantity: int
    price: int


class Order(BaseModel):
    id: str
    short_id: str
    user_id: str
    items: List[OrderItem]
    subtotal: int
    discount: int
    delivery_fee: int
    total: int
    coupon_code: Optional[str] = None
    delivery_slot: str
    address: Address
    payment_method: str
    payment_status: str
    status: str  # PACKED, PICKED, ON_WAY, DELIVERED
    agent_name: str
    agent_phone: str
    agent_emoji: str
    eta_minutes: int
    created_at: str


class OrderStatusIn(BaseModel):
    status: Literal["PACKED", "PICKED", "ON_WAY", "DELIVERED"]


class ProductStockIn(BaseModel):
    in_stock: bool


class ProductPriceIn(BaseModel):
    price_per_kg: int


class AddressCreateIn(Address):
    is_default: bool = False


class AddressOut(Address):
    id: str
    is_default: bool = False


class FavoriteIn(BaseModel):
    product_id: str


class PushTokenIn(BaseModel):
    token: str


class ReviewCreateIn(BaseModel):
    product_id: str
    rating: int = Field(..., ge=1, le=5)
    comment: str


class TicketCreateIn(BaseModel):
    subject: str
    description: str


class CartUpdateIn(BaseModel):
    quantity: int


class PaymentCreateIn(BaseModel):
    amount: int


# ---------- Seed Data ----------
SEED_LOCALITIES = [
    {"id": "loc-bandra", "name": "Bandra West", "city": "Mumbai", "pincode": "400050"},
    {"id": "loc-andheri", "name": "Andheri West", "city": "Mumbai", "pincode": "400058"},
    {"id": "loc-powai", "name": "Powai", "city": "Mumbai", "pincode": "400076"},
    {"id": "loc-juhu", "name": "Juhu", "city": "Mumbai", "pincode": "400049"},
    {"id": "loc-worli", "name": "Worli", "city": "Mumbai", "pincode": "400018"},
    {"id": "loc-dadar", "name": "Dadar", "city": "Mumbai", "pincode": "400014"},
]

SEED_BANNERS = [
    {"id": "b1", "title": "Fresh Morning Cuts", "subtitle": "Flat 20% off on Whole Birds", "discount": "20% OFF", "bg_color": "#D85A30", "icon": "food-turkey"},
    {"id": "b2", "title": "Weekend Feast", "subtitle": "Buy 1kg Breasts, get 250g Free", "discount": "BUY 1 GET 1", "bg_color": "#F4B942", "icon": "food-steak"},
    {"id": "b3", "title": "Monsoon Soup Special", "subtitle": "Bone-in Cuts at ₹199/kg", "discount": "₹199/kg", "bg_color": "#A64220", "icon": "food-drumstick"},
]

SEED_CATEGORIES = [
    {"id": "cat-whole", "name_en": "Whole Bird", "name_hi": "साबुत चिकन", "icon": "food-turkey"},
    {"id": "cat-breasts", "name_en": "Breasts", "name_hi": "ब्रेस्ट", "icon": "food-steak"},
    {"id": "cat-legs", "name_en": "Legs", "name_hi": "टांग", "icon": "food-drumstick"},
    {"id": "cat-mince", "name_en": "Mince (Keema)", "name_hi": "कीमा", "icon": "bowl-mix"},
    {"id": "cat-liver", "name_en": "Liver & Curry Cut", "name_hi": "कलेजी", "icon": "heart-outline"},
]

SEED_BUTCHERS = [
    {"id": "but-1", "name": "Halal Fresh Mart", "area": "Bandra West", "rating": 4.7, "reviews_count": 1284, "years": 12, "fssai": "FSSAI 11521998000345", "avatar_emoji": "🏪", "about": "Family-run since 2012. Hand-cut, antibiotic-free chicken sourced daily from Karjat farms."},
    {"id": "but-2", "name": "Aziz Bhai Chicken Centre", "area": "Andheri West", "rating": 4.6, "reviews_count": 892, "years": 18, "fssai": "FSSAI 11521998000567", "avatar_emoji": "🍗", "about": "Three generations of butchers. Known for clean cuts and fair weights across West Mumbai."},
    {"id": "but-3", "name": "Green Farm Poultry", "area": "Powai", "rating": 4.8, "reviews_count": 456, "years": 6, "fssai": "FSSAI 11521998000789", "avatar_emoji": "🐔", "about": "Grain-fed, free-range chicken. FSSAI certified cold chain from farm to door."},
    {"id": "but-4", "name": "Juhu Halal House", "area": "Juhu", "rating": 4.5, "reviews_count": 678, "years": 9, "fssai": "FSSAI 11521998000912", "avatar_emoji": "🥩", "about": "Premium tender cuts, vacuum-packed freshness. Popular with Juhu & Vile Parle residents."},
]

SEED_PRODUCTS = [
    {"id": "p-whole-1", "name_en": "Whole Chicken (Skinless)", "name_hi": "पूरा चिकन (बिना चमड़ी)", "category_id": "cat-whole", "butcher_id": "but-1", "price_per_kg": 249, "mrp_per_kg": 299, "weights": [500, 1000, 1500, 2000], "fresh_today": True, "rating": 4.7, "reviews_count": 412, "icon": "food-turkey", "about": "Whole dressed chicken, skinless, cleaned and ready to cook. Perfect for roasts and biryani.", "nutrition": {"calories": 165, "protein": 31, "fat": 3.6, "carbs": 0}, "fssai": "FSSAI 11521998000345", "sold_today": 87, "in_stock": True},
    {"id": "p-whole-2", "name_en": "Whole Chicken (With Skin)", "name_hi": "पूरा चिकन (चमड़ी सहित)", "category_id": "cat-whole", "butcher_id": "but-2", "price_per_kg": 219, "mrp_per_kg": 260, "weights": [1000, 1500, 2000], "fresh_today": True, "rating": 4.6, "reviews_count": 298, "icon": "food-turkey", "about": "Whole chicken with skin on, gives richer flavor when roasted or grilled.", "nutrition": {"calories": 239, "protein": 27, "fat": 14, "carbs": 0}, "fssai": "FSSAI 11521998000567", "sold_today": 54, "in_stock": True},
    {"id": "p-breast-1", "name_en": "Boneless Breast Cubes", "name_hi": "बोनलेस ब्रेस्ट क्यूब्स", "category_id": "cat-breasts", "butcher_id": "but-1", "price_per_kg": 349, "mrp_per_kg": 399, "weights": [250, 500, 1000], "fresh_today": True, "rating": 4.8, "reviews_count": 523, "icon": "food-steak", "about": "Lean breast meat cut into 1-inch cubes. Great for tikka and stir-fries.", "nutrition": {"calories": 165, "protein": 31, "fat": 3.6, "carbs": 0}, "fssai": "FSSAI 11521998000345", "sold_today": 142, "in_stock": True},
    {"id": "p-breast-2", "name_en": "Breast Fillets", "name_hi": "ब्रेस्ट फिलेट", "category_id": "cat-breasts", "butcher_id": "but-3", "price_per_kg": 379, "mrp_per_kg": 440, "weights": [500, 1000], "fresh_today": True, "rating": 4.7, "reviews_count": 211, "icon": "food-steak", "about": "Butterflied boneless breast fillets, even thickness, ideal for pan-searing.", "nutrition": {"calories": 165, "protein": 31, "fat": 3.6, "carbs": 0}, "fssai": "FSSAI 11521998000789", "sold_today": 76, "in_stock": True},
    {"id": "p-legs-1", "name_en": "Chicken Drumsticks", "name_hi": "ड्रमस्टिक", "category_id": "cat-legs", "butcher_id": "but-2", "price_per_kg": 229, "mrp_per_kg": 280, "weights": [500, 1000, 1500], "fresh_today": True, "rating": 4.6, "reviews_count": 389, "icon": "food-drumstick", "about": "Juicy bone-in drumsticks. Kids' favorite, perfect for fry and tandoori.", "nutrition": {"calories": 172, "protein": 28, "fat": 5.7, "carbs": 0}, "fssai": "FSSAI 11521998000567", "sold_today": 98, "in_stock": True},
    {"id": "p-legs-2", "name_en": "Thigh (Boneless)", "name_hi": "जांघ (बोनलेस)", "category_id": "cat-legs", "butcher_id": "but-4", "price_per_kg": 289, "mrp_per_kg": 330, "weights": [500, 1000], "fresh_today": False, "rating": 4.5, "reviews_count": 167, "icon": "food-drumstick", "about": "Boneless thigh meat, richer in flavor than breast. Great for curries.", "nutrition": {"calories": 209, "protein": 26, "fat": 10.9, "carbs": 0}, "fssai": "FSSAI 11521998000912", "sold_today": 33, "in_stock": True},
    {"id": "p-mince-1", "name_en": "Chicken Keema (Fine)", "name_hi": "चिकन कीमा", "category_id": "cat-mince", "butcher_id": "but-1", "price_per_kg": 269, "mrp_per_kg": 320, "weights": [250, 500, 1000], "fresh_today": True, "rating": 4.7, "reviews_count": 445, "icon": "bowl-mix", "about": "Freshly minced breast & leg mix. Ideal for keema pav, kebabs and kofta.", "nutrition": {"calories": 143, "protein": 17, "fat": 8, "carbs": 0}, "fssai": "FSSAI 11521998000345", "sold_today": 112, "in_stock": True},
    {"id": "p-mince-2", "name_en": "Chicken Keema (Coarse)", "name_hi": "मोटा कीमा", "category_id": "cat-mince", "butcher_id": "but-3", "price_per_kg": 259, "mrp_per_kg": 310, "weights": [500, 1000], "fresh_today": True, "rating": 4.5, "reviews_count": 189, "icon": "bowl-mix", "about": "Coarse ground keema, holds shape well for patties and samosas.", "nutrition": {"calories": 143, "protein": 17, "fat": 8, "carbs": 0}, "fssai": "FSSAI 11521998000789", "sold_today": 48, "in_stock": True},
    {"id": "p-liver-1", "name_en": "Chicken Liver", "name_hi": "चिकन कलेजी", "category_id": "cat-liver", "butcher_id": "but-2", "price_per_kg": 199, "mrp_per_kg": 240, "weights": [250, 500], "fresh_today": True, "rating": 4.6, "reviews_count": 278, "icon": "heart-outline", "about": "Cleaned chicken liver, high in iron. Ready for masala fry.", "nutrition": {"calories": 119, "protein": 17, "fat": 4.8, "carbs": 0.7}, "fssai": "FSSAI 11521998000567", "sold_today": 62, "in_stock": True},
    {"id": "p-curry-1", "name_en": "Curry Cut (With Bone)", "name_hi": "करी कट (हड्डी सहित)", "category_id": "cat-liver", "butcher_id": "but-4", "price_per_kg": 209, "mrp_per_kg": 260, "weights": [500, 1000, 1500], "fresh_today": True, "rating": 4.7, "reviews_count": 602, "icon": "food-drumstick", "about": "Mixed bone-in pieces. Classic for chicken curry, korma and biryani.", "nutrition": {"calories": 215, "protein": 25, "fat": 12, "carbs": 0}, "fssai": "FSSAI 11521998000912", "sold_today": 231, "in_stock": True},
]

SEED_COUPONS = [
    {"code": "FRESH20", "type": "percent", "value": 20, "min_order": 299, "max_discount": 100, "message": "20% off up to ₹100"},
    {"code": "NEW50", "type": "flat", "value": 50, "min_order": 199, "max_discount": 50, "message": "₹50 off your first order"},
    {"code": "WEEKEND100", "type": "flat", "value": 100, "min_order": 599, "max_discount": 100, "message": "₹100 off on orders above ₹599"},
]

DELIVERY_AGENTS = [
    {"name": "Rahul Yadav", "phone": "+91 98765 43210", "emoji": "🛵"},
    {"name": "Imran Sheikh", "phone": "+91 98765 11234", "emoji": "🏍️"},
    {"name": "Prakash Kale", "phone": "+91 98765 55667", "emoji": "🚴"},
]

SEED_REVIEWS = {
    "p-whole-1": [
        {"id": "r1", "user_name": "Priya S.", "rating": 5, "comment": "Super fresh, delivered in cold pack. Cleaned perfectly.", "created_at": "2026-02-10T09:00:00Z"},
        {"id": "r2", "user_name": "Arjun M.", "rating": 4, "comment": "Good cut, slight delay but fresh.", "created_at": "2026-02-09T18:30:00Z"},
    ],
    "p-breast-1": [
        {"id": "r3", "user_name": "Neha K.", "rating": 5, "comment": "Perfect cubes, no extra fat. Tikka turned out great.", "created_at": "2026-02-11T11:00:00Z"},
    ],
    "p-legs-1": [
        {"id": "r4", "user_name": "Rohit D.", "rating": 5, "comment": "Drumsticks were meaty. Kids loved it.", "created_at": "2026-02-11T14:15:00Z"},
    ],
}


async def seed_db():
    # Only seed if empty
    if await db.products.count_documents({}) == 0:
        await db.products.insert_many([{**p} for p in SEED_PRODUCTS])
    if await db.butchers.count_documents({}) == 0:
        await db.butchers.insert_many([{**b} for b in SEED_BUTCHERS])
    if await db.localities.count_documents({}) == 0:
        await db.localities.insert_many([{**l} for l in SEED_LOCALITIES])
    if await db.banners.count_documents({}) == 0:
        await db.banners.insert_many([{**b} for b in SEED_BANNERS])
    if await db.categories.count_documents({}) == 0:
        await db.categories.insert_many([{**c} for c in SEED_CATEGORIES])
    if await db.coupons.count_documents({}) == 0:
        await db.coupons.insert_many([{**c} for c in SEED_COUPONS])

    # Migration: add image_url to products that don't have it
    product_images = {
        "p-whole-1": "https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=800&q=80",
        "p-whole-2": "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=800&q=80",
        "p-breast-1": "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800&q=80",
        "p-breast-2": "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=800&q=80",
        "p-legs-1": "https://images.unsplash.com/photo-1626082927389-6cd097cee6a6?w=800&q=80",
        "p-legs-2": "https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=800&q=80",
        "p-mince-1": "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=800&q=80",
        "p-mince-2": "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800&q=80",
        "p-liver-1": "https://images.unsplash.com/photo-1606728035253-49e8a23146de?w=800&q=80",
        "p-curry-1": "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=800&q=80",
    }
    for pid, url in product_images.items():
        await db.products.update_one({"id": pid}, {"$set": {"image_url": url}})

    # Add images to butchers
    butcher_images = {
        "but-1": "https://images.unsplash.com/photo-1542528180-a1208c5169a5?w=400&q=80",
        "but-2": "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&q=80",
        "but-3": "https://images.unsplash.com/photo-1548502632-1e2a4e234c85?w=400&q=80",
        "but-4": "https://images.unsplash.com/photo-1558030006-450675393462?w=400&q=80",
    }
    for bid, url in butcher_images.items():
        await db.butchers.update_one({"id": bid}, {"$set": {"image_url": url}})

    logger.info("Seed complete.")


@app.on_event("startup")
async def startup():
    await seed_db()


# ---------- Auth (Mock OTP) ----------
@api_router.post("/auth/send-otp")
async def send_otp(data: OTPSendIn):
    if len(data.mobile) < 10:
        raise HTTPException(status_code=400, detail="Invalid mobile")
    return {"success": True, "message": "OTP sent (use 123456 for demo)", "mock_otp": "123456"}


@api_router.post("/auth/verify-otp", response_model=AuthOut)
async def verify_otp(data: OTPVerifyIn):
    if data.otp != "123456":
        raise HTTPException(status_code=400, detail="Invalid OTP")
    existing = await db.users.find_one({"mobile": data.mobile}, {"_id": 0})
    if not existing:
        user = {
            "id": new_id(),
            "mobile": data.mobile,
            "name": None,
            "locality": None,
            "loyalty_coins": 120,
            "language": "en",
        }
        await db.users.insert_one({**user})
    else:
        user = existing
    token = f"mock-token-{user['id']}"
    return {"token": token, "user": User(**user)}


class UserUpdateIn(BaseModel):
    name: Optional[str] = None
    locality: Optional[str] = None
    language: Optional[str] = None


@api_router.patch("/users/{user_id}", response_model=User)
async def update_user(user_id: str, data: UserUpdateIn):
    update = {k: v for k, v in data.dict().items() if v is not None}
    if not update:
        doc = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not doc:
            raise HTTPException(404, "User not found")
        return User(**doc)
    await db.users.update_one({"id": user_id}, {"$set": update})
    doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    return User(**doc)


@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "User not found")
    return User(**doc)


# ---------- Catalog ----------
@api_router.get("/localities")
async def get_localities():
    docs = await db.localities.find({}, {"_id": 0}).to_list(100)
    return docs


@api_router.get("/banners")
async def get_banners():
    return await db.banners.find({}, {"_id": 0}).to_list(100)


@api_router.get("/categories")
async def get_categories():
    return await db.categories.find({}, {"_id": 0}).to_list(100)


@api_router.get("/butchers")
async def get_butchers():
    return await db.butchers.find({}, {"_id": 0}).to_list(100)


@api_router.get("/butchers/{butcher_id}")
async def get_butcher(butcher_id: str):
    doc = await db.butchers.find_one({"id": butcher_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Butcher not found")
    return doc


@api_router.get("/products")
async def list_products(
    category_id: Optional[str] = None,
    butcher_id: Optional[str] = None,
    fresh_today: Optional[bool] = None,
    min_price: Optional[int] = None,
    max_price: Optional[int] = None,
    sort: Optional[str] = Query(None, description="price_asc|price_desc|rating"),
    search: Optional[str] = None,
):
    q: dict = {}
    if category_id:
        q["category_id"] = category_id
    if butcher_id:
        q["butcher_id"] = butcher_id
    if fresh_today is not None:
        q["fresh_today"] = fresh_today
    if min_price is not None or max_price is not None:
        price_q: dict = {}
        if min_price is not None:
            price_q["$gte"] = min_price
        if max_price is not None:
            price_q["$lte"] = max_price
        q["price_per_kg"] = price_q
    if search:
        q["name_en"] = {"$regex": search, "$options": "i"}

    docs = await db.products.find(q, {"_id": 0}).to_list(500)
    if sort == "price_asc":
        docs.sort(key=lambda x: x["price_per_kg"])
    elif sort == "price_desc":
        docs.sort(key=lambda x: -x["price_per_kg"])
    elif sort == "rating":
        docs.sort(key=lambda x: -x["rating"])
    return docs


@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    doc = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Product not found")
    butcher = await db.butchers.find_one({"id": doc["butcher_id"]}, {"_id": 0})
    reviews = SEED_REVIEWS.get(product_id, [])
    return {**doc, "butcher": butcher, "reviews": reviews}


# ---------- Coupons ----------
@api_router.post("/coupons/validate", response_model=CouponValidateOut)
async def validate_coupon(data: CouponValidateIn):
    c = await db.coupons.find_one({"code": data.code.upper()}, {"_id": 0})
    if not c:
        return CouponValidateOut(valid=False, discount=0, message="Invalid coupon code")
    if data.subtotal < c["min_order"]:
        return CouponValidateOut(valid=False, discount=0, message=f"Minimum order ₹{c['min_order']} required")
    if c["type"] == "percent":
        discount = min(int(data.subtotal * c["value"] / 100), c["max_discount"])
    else:
        discount = c["value"]
    return CouponValidateOut(valid=True, discount=discount, message=c["message"])


# ---------- Orders ----------
@api_router.post("/orders", response_model=Order)
async def create_order(data: OrderCreateIn):
    # build items from products
    items_out: List[dict] = []
    for it in data.items:
        p = await db.products.find_one({"id": it.product_id}, {"_id": 0})
        if not p:
            raise HTTPException(400, f"Product {it.product_id} not found")
        price = int(p["price_per_kg"] * it.weight_g / 1000)
        items_out.append({
            "product_id": p["id"],
            "name_en": p["name_en"],
            "icon": p["icon"],
            "weight_g": it.weight_g,
            "quantity": it.quantity,
            "price": price * it.quantity,
        })
    agent = random.choice(DELIVERY_AGENTS)
    order_id = new_id()
    short_id = "CB" + str(random.randint(10000, 99999))
    order_doc = {
        "id": order_id,
        "short_id": short_id,
        "user_id": data.user_id,
        "items": items_out,
        "subtotal": data.subtotal,
        "discount": data.discount,
        "delivery_fee": data.delivery_fee,
        "total": data.total,
        "coupon_code": data.coupon_code,
        "delivery_slot": data.delivery_slot,
        "address": data.address.dict(),
        "payment_method": data.payment_method,
        "payment_status": "PAID" if data.payment_method != "COD" else "PENDING",
        "status": "PACKED",
        "agent_name": agent["name"],
        "agent_phone": agent["phone"],
        "agent_emoji": agent["emoji"],
        "eta_minutes": random.randint(25, 45),
        "created_at": now_iso(),
    }
    await db.orders.insert_one({**order_doc})
    return Order(**order_doc)


@api_router.get("/orders")
async def list_orders(user_id: Optional[str] = None):
    q = {"user_id": user_id} if user_id else {}
    docs = await db.orders.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


@api_router.get("/orders/{order_id}", response_model=Order)
async def get_order(order_id: str):
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Order not found")
    return Order(**doc)


@api_router.patch("/orders/{order_id}/status", response_model=Order)
async def update_order_status(order_id: str, data: OrderStatusIn):
    await db.orders.update_one({"id": order_id}, {"$set": {"status": data.status}})
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Order not found")
    return Order(**doc)


# Demo helper: auto-advance status (useful for tracking demo)
@api_router.post("/orders/{order_id}/advance")
async def advance_order(order_id: str):
    seq = ["PACKED", "PICKED", "ON_WAY", "DELIVERED"]
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Order not found")
    idx = seq.index(doc["status"]) if doc["status"] in seq else 0
    next_status = seq[min(idx + 1, len(seq) - 1)]
    await db.orders.update_one({"id": order_id}, {"$set": {"status": next_status}})
    return {"status": next_status}


# ---------- Addresses ----------
@api_router.get("/users/{user_id}/addresses", response_model=List[AddressOut])
async def get_addresses(user_id: str):
    docs = await db.addresses.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    return docs


@api_router.post("/users/{user_id}/addresses", response_model=AddressOut)
async def add_address(user_id: str, data: AddressCreateIn):
    addr_id = new_id()
    doc = {"id": addr_id, "user_id": user_id, **data.dict()}
    await db.addresses.insert_one(doc)
    return AddressOut(**doc)


@api_router.delete("/users/{user_id}/addresses/{address_id}")
async def delete_address(user_id: str, address_id: str):
    res = await db.addresses.delete_one({"user_id": user_id, "id": address_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Address not found")
    return {"success": True}


# ---------- Favorites ----------
@api_router.get("/users/{user_id}/favorites")
async def get_favorites(user_id: str):
    docs = await db.favorites.find({"user_id": user_id}, {"_id": 0}).to_list(500)
    return [d["product_id"] for d in docs]


@api_router.post("/users/{user_id}/favorites")
async def add_favorite(user_id: str, data: FavoriteIn):
    await db.favorites.update_one(
        {"user_id": user_id, "product_id": data.product_id},
        {"$set": {"user_id": user_id, "product_id": data.product_id}},
        upsert=True
    )
    return {"success": True}


@api_router.delete("/users/{user_id}/favorites/{product_id}")
async def remove_favorite(user_id: str, product_id: str):
    await db.favorites.delete_one({"user_id": user_id, "product_id": product_id})
    return {"success": True}


# ---------- Cart ----------
@api_router.get("/users/{user_id}/cart")
async def get_cart(user_id: str):
    docs = await db.cart.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    return docs


@api_router.post("/users/{user_id}/cart")
async def add_to_cart(user_id: str, data: CartItemIn):
    doc = await db.cart.find_one({"user_id": user_id, "product_id": data.product_id})
    if doc:
        new_qty = doc["quantity"] + data.quantity
        await db.cart.update_one({"user_id": user_id, "product_id": data.product_id}, {"$set": {"quantity": new_qty, "weight_g": data.weight_g}})
    else:
        await db.cart.insert_one({"user_id": user_id, **data.dict()})
    return {"success": True}


@api_router.put("/users/{user_id}/cart/{product_id}")
async def update_cart_item(user_id: str, product_id: str, data: CartUpdateIn):
    if data.quantity <= 0:
        await db.cart.delete_one({"user_id": user_id, "product_id": product_id})
    else:
        await db.cart.update_one({"user_id": user_id, "product_id": product_id}, {"$set": {"quantity": data.quantity}})
    return {"success": True}


@api_router.delete("/users/{user_id}/cart/clear")
async def clear_cart(user_id: str):
    await db.cart.delete_many({"user_id": user_id})
    return {"success": True}


@api_router.delete("/users/{user_id}/cart/{product_id}")
async def delete_cart_item(user_id: str, product_id: str):
    await db.cart.delete_one({"user_id": user_id, "product_id": product_id})
    return {"success": True}


# ---------- Payments (Mock) ----------
@api_router.post("/payments/create-order")
async def create_payment_order(data: PaymentCreateIn):
    return {"payment_order_id": "pay_" + new_id(), "amount": data.amount, "currency": "INR"}


@api_router.post("/payments/verify")
async def verify_payment(payment_id: str, order_id: str):
    await db.orders.update_one({"id": order_id}, {"$set": {"payment_status": "PAID"}})
    return {"success": True, "message": "Payment verified"}


# ---------- Reviews ----------
@api_router.post("/orders/{order_id}/reviews")
async def submit_review(order_id: str, data: ReviewCreateIn):
    doc = {"id": new_id(), "order_id": order_id, "created_at": now_iso(), **data.dict()}
    await db.reviews.insert_one(doc)
    return {"success": True, "review_id": doc["id"]}


# ---------- Tracking & Support ----------
@api_router.get("/orders/{order_id}/tracking")
async def get_tracking(order_id: str):
    return {
        "order_id": order_id,
        "lat": 19.0596,
        "lng": 72.8295,
        "status": "ON_WAY",
        "eta_minutes": 15
    }


@api_router.post("/support/tickets")
async def create_ticket(user_id: str, data: TicketCreateIn):
    doc = {"id": new_id(), "user_id": user_id, "status": "OPEN", "created_at": now_iso(), **data.dict()}
    await db.tickets.insert_one(doc)
    return {"success": True, "ticket_id": doc["id"]}


@api_router.get("/support/faqs")
async def get_faqs():
    return [
        {"id": "faq1", "question": "How long does delivery take?", "answer": "Usually 30-45 mins."},
        {"id": "faq2", "question": "Is the chicken Halal?", "answer": "Yes, all our meat is 100% Halal certified."}
    ]


@api_router.post("/users/{user_id}/push-token")
async def save_push_token(user_id: str, data: PushTokenIn):
    await db.users.update_one({"id": user_id}, {"$set": {"push_token": data.token}})
    return {"success": True}


@api_router.get("/users/{user_id}/notifications")
async def get_notifications(user_id: str):
    return [
        {"id": "n1", "title": "Welcome!", "message": "Thanks for joining ChickenBazaar.", "created_at": now_iso()}
    ]


# ---------- Admin ----------
@api_router.get("/admin/stats")
async def admin_stats():
    total_orders = await db.orders.count_documents({})
    delivered = await db.orders.count_documents({"status": "DELIVERED"})
    pipeline = [{"$group": {"_id": None, "sum": {"$sum": "$total"}}}]
    agg = await db.orders.aggregate(pipeline).to_list(1)
    revenue = agg[0]["sum"] if agg else 0
    products = await db.products.count_documents({})
    in_stock = await db.products.count_documents({"in_stock": True})
    return {
        "total_orders": total_orders,
        "delivered": delivered,
        "revenue": revenue,
        "products": products,
        "in_stock": in_stock,
    }


@api_router.patch("/admin/products/{product_id}/stock")
async def admin_toggle_stock(product_id: str, data: ProductStockIn):
    res = await db.products.update_one({"id": product_id}, {"$set": {"in_stock": data.in_stock}})
    if res.matched_count == 0:
        raise HTTPException(404, "Product not found")
    return {"success": True, "in_stock": data.in_stock}


@api_router.patch("/admin/products/{product_id}/price")
async def admin_update_price(product_id: str, data: ProductPriceIn):
    res = await db.products.update_one({"id": product_id}, {"$set": {"price_per_kg": data.price_per_kg}})
    if res.matched_count == 0:
        raise HTTPException(404, "Product not found")
    return {"success": True, "price_per_kg": data.price_per_kg}


@api_router.post("/admin/fresh-stock/toggle-all")
async def admin_toggle_fresh_all(fresh: bool = True):
    await db.products.update_many({}, {"$set": {"fresh_today": fresh}})
    return {"success": True, "fresh_today": fresh}


@api_router.get("/")
async def root():
    return {"service": "ChickenBazaar API", "status": "ok"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
