import os
import json
import re
import math
from datetime import datetime
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Load district agro-climatic profiles
AGRO_PROFILES = {}
try:
    profiles_path = os.path.join(os.path.dirname(__file__), "district_agro_profiles.json")
    if os.path.exists(profiles_path):
        with open(profiles_path, "r", encoding="utf-8") as f:
            AGRO_PROFILES = json.load(f)
except Exception as e:
    print(f"Warning: Could not load district agro profiles: {e}")

def get_current_agricultural_season(date_str=None):
    """
    Detects Indian agricultural cropping season based on calendar date:
    - Kharif: June to October (Monsoon crops: Paddy, Cotton, Sugarcane, Soybean, Groundnut)
    - Rabi: October to March (Winter crops: Wheat, Mustard, Gram, Barley, Peas, Potato)
    - Zaid: March to June (Summer crops: Watermelon, Fodder, Cucumber, Vegetables)
    """
    if date_str:
        try:
            dt = datetime.strptime(date_str, "%Y-%m-%d")
        except Exception:
            dt = datetime.now()
    else:
        dt = datetime.now()

    month = dt.month

    if 6 <= month <= 9:
        return {
            "name": "Kharif",
            "desc": "Monsoon Cropping Season (Sowing: Jun-Jul, Harvest: Sep-Oct)",
            "key_crops": ["Paddy", "Rice", "Cotton", "Sugarcane", "Soybean", "Groundnut", "Bajra", "Maize", "Jute"]
        }
    elif month in [10, 11, 12, 1, 2, 3]:
        return {
            "name": "Rabi",
            "desc": "Winter Cropping Season (Sowing: Oct-Dec, Harvest: Feb-Apr)",
            "key_crops": ["Wheat", "Mustard", "Gram", "Chickpea", "Barley", "Potato", "Peas", "Oat", "Garlic", "Coriander", "Cumin"]
        }
    else:
        return {
            "name": "Zaid",
            "desc": "Summer Cropping Season (Sowing: Mar-Apr, Harvest: May-Jun)",
            "key_crops": ["Watermelon", "Muskmelon", "Fodder", "Moong", "Cucumber", "Vegetables", "Sunflower"]
        }

def get_district_profile(state, district):
    """
    Lookup agro-climatic profile for a given state & district.
    """
    if not state or not district:
        return None
    state_data = AGRO_PROFILES.get(state.strip(), {})
    for dist_name, data in state_data.items():
        if dist_name.lower() == district.strip().lower():
            return data
    return None

def prefilter_schemes(farmer, schemes):
    """
    Hyperlocal Geo-Prefilter:
    1. If a scheme is explicitly tagged with beneficiary_states or state,
       keep it if it matches the farmer's state or is 'All' / 'National'.
    2. Exclude schemes strictly meant for another state.
    3. If level == 'Central', it is always eligible.
    """
    eligible = []
    farmer_state = (farmer.get("state") or "").strip().lower()

    for scheme in schemes:
        level = (scheme.get("level") or "").strip().lower()
        beneficiary_states = (scheme.get("beneficiary_states") or scheme.get("state") or "").strip()
        
        # If central level or states marked as 'All' / 'National', keep it
        if level == "central" or not beneficiary_states or beneficiary_states.lower() in ["all", "national", ""]:
            eligible.append(scheme)
            continue

        # If scheme lists specific states
        states_list = [s.strip().lower() for s in re.split(r"[,;]", beneficiary_states) if s.strip()]

        if "all" in states_list:
            eligible.append(scheme)
            continue

        # If farmer's state is in the list, keep it
        if farmer_state and farmer_state in states_list:
            eligible.append(scheme)
            continue

        # Exclude other state schemes
        continue

    return eligible

def build_scheme_corpus(schemes):
    """
    Combine fields into a normalized text document for each scheme with weighting.
    """
    docs = []
    for s in schemes:
        parts = [
            str(s.get("title") or ""),
            str(s.get("title") or ""),               # 2x boost on title
            str(s.get("short_title") or ""),
            str(s.get("description") or ""),
            str(s.get("category") or ""),
            str(s.get("tags") or ""),
            str(s.get("tags") or ""),               # 2x boost on tags
            str(s.get("beneficiary_states") or ""),
            str(s.get("level") or "")
        ]
        text = " ".join([p.strip() for p in parts if p.strip()])
        docs.append(text)
    return docs

def build_farmer_profile(farmer, agro_profile=None, season_info=None):
    """
    Generate an enriched hyperlocal farmer profile string including
    Agro-Climatic Zone, Soil Type, Current Agricultural Season, and Crop details.
    """
    parts = []
    state = farmer.get("state")
    district = farmer.get("district")
    village = farmer.get("village")

    if state:
        parts.append(f"{state}")
        parts.append(f"{state}")
    if district:
        parts.append(f"{district} district")
        parts.append(f"{district}")
    if village:
        parts.append(f"{village} village")

    parts.append("farmer agricultural cultivation")

    if farmer.get("crop_type"):
        crop = farmer['crop_type']
        parts.append(f"growing {crop} crop {crop} farming cultivation harvest")

    if farmer.get("land_size") is not None:
        parts.append(f"land holding {farmer['land_size']} acres")
        if float(farmer['land_size'] or 0) <= 2.5:
            parts.append("small and marginal farmer subsidy mini kit direct benefit")

    if farmer.get("annual_income") is not None:
        parts.append(f"annual income {farmer['annual_income']}")

    if farmer.get("category"):
        cat = farmer['category']
        parts.append(f"{cat} category")

    # Inject Hyperlocal Agro-Climatic Knowledge Base
    if agro_profile:
        zone = agro_profile.get("zone", "")
        soil = agro_profile.get("soil", "")
        keywords = agro_profile.get("keywords", "")
        parts.append(f"agro climatic zone {zone}")
        parts.append(f"soil condition {soil}")
        parts.append(f"regional priorities {keywords}")

    # Inject Current Agricultural Cropping Season (Rabi / Kharif)
    if season_info:
        s_name = season_info.get("name", "")
        s_crops = " ".join(season_info.get("key_crops", []))
        parts.append(f"current cropping season {s_name} season {s_crops}")

    parts.append("agricultural subsidy insurance irrigation water storage technology equipment support machinery")
    return " ".join(parts)

def calculate_hyperlocal_boost(scheme, farmer, agro_profile, season_info, weather=None):
    """
    Computes a bonus relevance multiplier based on:
    - State alignment: +15%
    - District explicit mention: +25%
    - Crop alignment: +10%
    - Current Agricultural Season alignment: +10%
    - Real-Time Agro-Meteorological Risk (Climate-Coupled Dynamic Boost): +15%
    """
    boost = 1.0
    breakdown = {
        "state_boost": 0.0,
        "district_boost": 0.0,
        "crop_boost": 0.0,
        "season_boost": 0.0,
        "climate_boost": 0.0
    }
    farmer_state = (farmer.get("state") or "").strip().lower()
    farmer_district = (farmer.get("district") or "").strip().lower()
    farmer_crop = (farmer.get("crop_type") or "").strip().lower()

    title_desc_tags = f"{scheme.get('title','')} {scheme.get('description','')} {scheme.get('tags','')}".lower()
    states_str = (scheme.get("beneficiary_states") or "").lower()

    # 1. State-level match bonus
    if farmer_state and farmer_state in states_str and "all" not in states_str:
        boost += 0.15
        breakdown["state_boost"] = 0.15

    # 2. District-level direct mention bonus
    if farmer_district and farmer_district in title_desc_tags:
        boost += 0.25
        breakdown["district_boost"] = 0.25

    # 3. Crop match bonus
    if farmer_crop and farmer_crop in title_desc_tags:
        boost += 0.10
        breakdown["crop_boost"] = 0.10

    # 4. Agricultural Season match bonus (e.g. Rabi season crops during winter cycle)
    if season_info:
        season_name = season_info.get("name", "").lower()
        if season_name in title_desc_tags:
            boost += 0.10
            breakdown["season_boost"] = 0.10
        for crop in season_info.get("key_crops", []):
            if crop.lower() in title_desc_tags and farmer_crop == crop.lower():
                boost += 0.10
                breakdown["season_boost"] = 0.10
                break

    # 5. Real-Time Climate Telemetry Coupling (Drought / Heat / Deficit risk)
    weather_data = weather or farmer.get("weather")
    if weather_data and isinstance(weather_data, dict):
        try:
            temp = float(weather_data.get("temp") or 0)
            # If hot/dry conditions (>28C or dry zone), boost micro-irrigation, solar pump, crop insurance
            if temp >= 28.0 and any(w in title_desc_tags for w in ["drip", "sprinkler", "irrigation", "water", "solar", "insurance", "fasal bima", "pmfby"]):
                boost += 0.15
                breakdown["climate_boost"] = 0.15
        except (ValueError, TypeError):
            pass

    return boost, breakdown

def extract_vocabulary_bridge(scheme, farmer):
    """
    Explainable AI: Demonstrates how the AI semantic model bridges colloquial
    farmer vocabulary to official bureaucratic government policy phrases (proving why rigid SQL fails).
    """
    bridges = []
    farmer_crop = (farmer.get("crop_type") or "").lower()
    scheme_text = f"{scheme.get('title','')} {scheme.get('description','')} {scheme.get('tags','')}".lower()

    vocab_pairs = [
        ("borewell / drip / water", ["micro irrigation", "per drop more crop", "pmksy", "sprinkler", "command area", "water harvesting"]),
        ("crop loss / drought relief", ["fasal bima", "crop insurance", "pmfby", "indemnity", "yield loss"]),
        ("tractor / tools / machinery", ["farm mechanization", "smam", "custom hiring center", "power tiller", "rotavator"]),
        ("seeds / fertilizers / kits", ["mini kit", "high yielding varieties", "soil health card", "nutrient management", "neem coated urea"]),
        ("credit / kisan card / loan", ["kisan credit card", "interest subvention", "nabard", "institutional credit", "direct benefit transfer"])
    ]

    for farmer_phrase, policy_keywords in vocab_pairs:
        matched_policy = [kw for kw in policy_keywords if kw in scheme_text]
        if matched_policy:
            bridges.append({
                "farmer_concept": farmer_phrase,
                "bureaucratic_term": matched_policy[0].title(),
                "resolution": "Semantic Vector Embedding (TF-IDF Cosine)"
            })

    if farmer_crop and farmer_crop in scheme_text:
        bridges.append({
            "farmer_concept": f"{farmer_crop.title()} Cultivation",
            "bureaucratic_term": f"Crop Sub-Mission / Special Assistance",
            "resolution": "Domain Heuristic Prior"
        })

    return bridges[:2]

def extract_explainable_reasons(scheme, farmer, agro_profile, season_info, top_features_in_both):
    """
    Explainable AI (XAI) Generator:
    Generates human-readable, transparent reasons explaining WHY this scheme was recommended.
    """
    reasons = []
    farmer_state = (farmer.get("state") or "").strip()
    farmer_district = (farmer.get("district") or "").strip()
    farmer_crop = (farmer.get("crop_type") or "").strip()
    land_size = float(farmer.get("land_size") or 0)

    title_desc_tags = f"{scheme.get('title','')} {scheme.get('description','')} {scheme.get('tags','')}".lower()
    states_str = scheme.get("beneficiary_states") or "All"

    # 1. State / Regional match
    if states_str != "All" and farmer_state.lower() in states_str.lower():
        reasons.append(f"Official State Scheme for {farmer_state}")
    elif scheme.get("level") == "Central" or states_str == "All":
        reasons.append("National Central Government Scheme (All India)")

    # 2. Crop specific match
    if farmer_crop and farmer_crop.lower() in title_desc_tags:
        reasons.append(f"Direct match for your crop: {farmer_crop}")

    # 3. District / Agro-climatic alignment
    if agro_profile:
        zone = agro_profile.get("zone", "")
        if "dry" in zone.lower() and ("irrigation" in title_desc_tags or "water" in title_desc_tags or "drip" in title_desc_tags):
            reasons.append(f"Water/Irrigation support for {farmer_district}'s {zone}")
        elif "hill" in zone.lower() and ("horticulture" in title_desc_tags or "apple" in title_desc_tags or "terrace" in title_desc_tags):
            reasons.append(f"Horticulture support for {zone}")

    # 4. Landholding category
    if land_size > 0 and land_size <= 2.5 and ("marginal" in title_desc_tags or "small" in title_desc_tags or "subsidy" in title_desc_tags):
        reasons.append(f"Tailored for Small & Marginal Landholders ({land_size} Acres)")

    # 5. Season alignment
    if season_info:
        s_name = season_info.get("name")
        if s_name.lower() in title_desc_tags or any(c.lower() in title_desc_tags for c in season_info.get("key_crops", [])):
            reasons.append(f"Active for current {s_name} Agricultural Sowing Season")

    # 6. Fallback from TF-IDF top keyword overlapping features
    if len(reasons) < 2 and top_features_in_both:
        reasons.append(f"Matched key terms: {', '.join(top_features_in_both[:2])}")

    return reasons[:3]

def evaluate_eligibility(scheme, farmer):
    """
    Multi-Criteria Rule-Based Eligibility Engine (Hybrid AI Layer):
    Evaluates:
      1. State Residency & Territorial Jurisdiction
      2. Landholding Size Ceiling (Marginal / Small / Universal)
      3. Income Cap & Economic Bracket Threshold
      4. Social & Demographic Category Priority (SC, ST, OBC, General, Women)
    """
    criteria = []
    farmer_state = (farmer.get("state") or "").strip()
    farmer_category = (farmer.get("category") or "General").strip()
    farmer_gender = (farmer.get("gender") or "Male").strip()
    try:
        land_size = float(farmer.get("land_size") or 0)
    except (ValueError, TypeError):
        land_size = 0.0

    try:
        annual_income = float(farmer.get("annual_income") or 0)
    except (ValueError, TypeError):
        annual_income = 0.0

    title_desc_tags = f"{scheme.get('title','')} {scheme.get('description','')} {scheme.get('tags','')}".lower()
    scheme_states = (scheme.get("beneficiary_states") or scheme.get("state") or "").strip()
    level = (scheme.get("level") or "").strip().lower()

    # 1. State Residency Check
    if level == "central" or not scheme_states or scheme_states.lower() in ["all", "national", ""]:
        c1_met = True
        c1_detail = f"Central Scheme: Valid for farmers in {farmer_state or 'All States'}"
    else:
        state_tokens = [s.strip().lower() for s in re.split(r"[,;]", scheme_states) if s.strip()]
        if "all" in state_tokens or (farmer_state and farmer_state.lower() in state_tokens):
            c1_met = True
            c1_detail = f"State Verified: Designated for {farmer_state} resident farmers"
        else:
            c1_met = False
            c1_detail = f"Restricted to: {scheme_states}"
    criteria.append({"name": "State Jurisdiction", "met": c1_met, "detail": c1_detail})

    # 2. Landholding Size Check
    if "marginal" in title_desc_tags or "small and marginal" in title_desc_tags:
        if land_size <= 2.5:
            c2_met = True
            c2_detail = f"Qualifies as Marginal Farmer (≤ 2.5 Acres; You hold {land_size} Acres)"
        elif land_size <= 5.0:
            c2_met = True
            c2_detail = f"Qualifies as Small Farmer (≤ 5.0 Acres; You hold {land_size} Acres)"
        else:
            c2_met = False
            c2_detail = f"Exceeds typical small/marginal ceiling of 5.0 Acres ({land_size} Acres)"
    elif "landless" in title_desc_tags:
        if land_size == 0:
            c2_met = True
            c2_detail = "Matches Landless Agricultural Laborer qualification"
        else:
            c2_met = False
            c2_detail = f"Scheme prioritizes landless labor (You own {land_size} Acres)"
    else:
        c2_met = True
        c2_detail = f"Universal Acreage: No restrictive land cap ({land_size} Acres registered)"
    criteria.append({"name": "Landholding Limit", "met": c2_met, "detail": c2_detail})

    # 3. Income Threshold Check
    if "bpl" in title_desc_tags or "below poverty line" in title_desc_tags:
        if annual_income > 0 and annual_income <= 120000:
            c3_met = True
            c3_detail = f"Income within BPL threshold (Declared ₹{int(annual_income):,}/year)"
        else:
            c3_met = False
            c3_detail = f"Requires BPL certification (Declared ₹{int(annual_income):,}/year)"
    elif "low income" in title_desc_tags or "income limit" in title_desc_tags:
        if annual_income <= 250000:
            c3_met = True
            c3_detail = f"Complies with economic ceiling (Declared ₹{int(annual_income):,}/year)"
        else:
            c3_met = False
            c3_detail = f"May exceed specified economic bracket (₹{int(annual_income):,}/year)"
    else:
        c3_met = True
        c3_detail = f"No restrictive income ceiling specified (Declared ₹{int(annual_income):,}/year)"
    criteria.append({"name": "Income Threshold", "met": c3_met, "detail": c3_detail})

    # 4. Social & Demographic Category Check
    if "sc/st" in title_desc_tags or "scheduled caste" in title_desc_tags or "scheduled tribe" in title_desc_tags:
        if farmer_category.upper() in ["SC", "ST"]:
            c4_met = True
            c4_detail = f"Priority Target: Dedicated for {farmer_category} farmers"
        else:
            c4_met = False
            c4_detail = f"Designated specifically for SC/ST category beneficiaries"
    elif "women" in title_desc_tags or "mahila" in title_desc_tags:
        if farmer_gender.lower() == "female" or "women" in farmer_category.lower():
            c4_met = True
            c4_detail = "Direct Match: Dedicated for Women Agri-entrepreneurs"
        else:
            c4_met = True
            c4_detail = "Women-priority scheme: Applicable if co-applied with women family members"
    else:
        c4_met = True
        c4_detail = f"Universal Category: Open to {farmer_category} and all farmer classes"
    criteria.append({"name": "Social Category", "met": c4_met, "detail": c4_detail})

    # Overall Status Calculation
    met_count = sum(1 for c in criteria if c["met"])
    total_criteria = len(criteria)

    if met_count == total_criteria:
        status = "Fully Eligible"
        badge = "100% Eligible"
        color = "emerald"
        is_eligible = True
    elif met_count >= 3:
        status = "Conditionally Eligible"
        badge = f"{int(met_count / total_criteria * 100)}% Criteria Met"
        color = "amber"
        is_eligible = True
    else:
        status = "Requires Verification"
        badge = "Verification Needed"
        color = "rose"
        is_eligible = False

    return {
        "status": status,
        "badge": badge,
        "color": color,
        "is_eligible": is_eligible,
        "met_count": met_count,
        "total_criteria": total_criteria,
        "criteria": criteria
    }

def recommend_schemes(farmer, schemes, top_k=10):
    if not schemes:
        return []

    # Step 1: Pre-filter (exclude schemes strictly belonging to another state)
    eligible_schemes = prefilter_schemes(farmer, schemes)
    if not eligible_schemes:
        eligible_schemes = schemes

    # Step 2: Retrieve district agro-climatic profile
    agro_profile = get_district_profile(farmer.get("state"), farmer.get("district"))

    # Step 3: Detect Current Agricultural Cropping Season (Dynamic with optional date override)
    custom_date = farmer.get("date")
    season_info = get_current_agricultural_season(custom_date) if custom_date else get_current_agricultural_season()

    # Step 4: Build Scheme Corpus
    scheme_docs = build_scheme_corpus(eligible_schemes)

    # Step 5: Build Enriched Hyperlocal Farmer Profile Text
    farmer_text = build_farmer_profile(farmer, agro_profile, season_info)

    # Step 6: TF-IDF Vectorization
    all_docs = scheme_docs + [farmer_text]
    vectorizer = TfidfVectorizer(
        lowercase=True,
        stop_words="english",
        ngram_range=(1, 2),
        max_features=12000
    )
    tfidf_matrix = vectorizer.fit_transform(all_docs)

    # Step 7: Cosine Similarity
    scheme_vectors = tfidf_matrix[:-1]
    farmer_vector = tfidf_matrix[-1]

    raw_similarities = cosine_similarity(farmer_vector, scheme_vectors)[0]

    feature_names = vectorizer.get_feature_names_out()
    farmer_nonzero_indices = set(farmer_vector.nonzero()[1])

    # Step 8: Apply Hyperlocal Multipliers, Compute XAI Reasons & Rank
    results = []
    for idx, raw_score in enumerate(raw_similarities):
        scheme = eligible_schemes[idx]
        boost, boost_breakdown = calculate_hyperlocal_boost(scheme, farmer, agro_profile, season_info, farmer.get("weather"))
        final_score = min(float(raw_score) * boost, 1.0)
        match_pct = round(final_score * 100, 2)

        # High-dimensional geometric cosine angle in degrees (θ)
        cos_clamped = max(0.0, min(float(raw_score), 1.0))
        angle_deg = round(math.acos(cos_clamped) * 180.0 / math.pi, 1)

        # Find overlapping high-weight TF-IDF keywords for XAI
        scheme_vec = scheme_vectors[idx]
        scheme_nonzero_indices = set(scheme_vec.nonzero()[1])
        overlap_indices = farmer_nonzero_indices.intersection(scheme_nonzero_indices)
        top_overlapping = [feature_names[i] for i in list(overlap_indices)[:4] if len(feature_names[i]) > 3]

        # Generate Explainable AI (XAI) reasons
        reasons = extract_explainable_reasons(scheme, farmer, agro_profile, season_info, top_overlapping)

        # Generate Semantic Vocabulary Bridge
        vocab_bridge = extract_vocabulary_bridge(scheme, farmer)

        # Compute Rule-Based Eligibility Verification Matrix
        eligibility = evaluate_eligibility(scheme, farmer)

        if final_score > 0.01:
            results.append({
                "scheme_id": scheme.get("id") or scheme.get("scheme_id") or scheme.get("slug") or scheme.get("title"),
                "title": scheme.get("title"),
                "short_title": scheme.get("short_title"),
                "score": final_score,
                "match_percentage": match_pct,
                "description": scheme.get("description", ""),
                "ministry": scheme.get("ministry", ""),
                "category": scheme.get("category", ""),
                "tags": scheme.get("tags", ""),
                "beneficiary_states": scheme.get("beneficiary_states", "All"),
                "level": scheme.get("level", "Central"),
                "source_url": scheme.get("source_url", ""),
                "why_recommended": reasons,
                "season": season_info.get("name"),
                "eligibility": eligibility,
                "ai_metrics": {
                    "raw_cosine_similarity": round(float(raw_score), 4),
                    "vector_angle_degrees": angle_deg,
                    "hyperlocal_boost_factor": round(boost, 3),
                    "boost_breakdown": boost_breakdown,
                    "top_salient_tokens": top_overlapping,
                    "vocabulary_bridge": vocab_bridge,
                    "vector_space_dim": int(tfidf_matrix.shape[1])
                }
            })

    # Sort descending by score
    results.sort(key=lambda x: x["score"], reverse=True)

    # Return top K most relevant schemes (or all if top_k is None)
    if top_k is not None and top_k > 0:
        return results[:top_k]
    return results
