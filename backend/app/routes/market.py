from flask import Blueprint, jsonify, request


market_bp = Blueprint("market", __name__)
COMPANIES = [
    {"symbol": "RELIANCE", "name": "Reliance Industries", "sector": "Energy & Retail", "price": 1428.60, "change": 1.84, "color": "#3979f6"},
    {"symbol": "TATAMOTORS", "name": "Tata Motors", "sector": "Automotive", "price": 684.25, "change": -0.62, "color": "#9b7bff"},
    {"symbol": "TCS", "name": "TCS", "sector": "Information Technology", "price": 3892.40, "change": 0.96, "color": "#26c6a3"},
    {"symbol": "WIPRO", "name": "Wipro", "sector": "Information Technology", "price": 512.75, "change": 0.31, "color": "#f2a64a"},
    {"symbol": "BAJFINANCE", "name": "Bajaj Finance", "sector": "Financial Services", "price": 7210.10, "change": -1.12, "color": "#e783aa"},
]
# These fixed fixture values are intentionally marked sample; they are not live exchange prices.
SAMPLE_SERIES = [
    124, 127, 125, 131, 129, 133, 138, 136, 141, 139, 143, 148, 146, 151, 149, 154,
    158, 155, 162, 160, 165, 169, 166, 172, 170, 175, 179, 176, 183, 181, 186, 190,
    188, 194, 192, 198, 202, 199, 205, 203, 210, 207, 214, 218, 215, 221, 225, 222,
]


@market_bp.get("/companies")
def companies():
    return jsonify({"companies": COMPANIES, "data_mode": "sample", "notice": "Illustrative sample values only — not live market data."})


@market_bp.get("/overview")
def overview():
    symbol = request.args.get("symbol", "RELIANCE").upper()
    company = next((item for item in COMPANIES if item["symbol"] == symbol), COMPANIES[0])
    return jsonify({
        "company": company,
        "series": [{"day": index + 1, "close": value * company["price"] / 180} for index, value in enumerate(SAMPLE_SERIES)],
        "data_mode": "sample",
        "notice": "Illustrative sample series only — no live prices or forecasts are shown.",
        "volume": "12.8M",
        "market_cap": "₹19.3T",
    })
