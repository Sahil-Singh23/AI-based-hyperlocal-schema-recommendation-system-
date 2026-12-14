import os
import sys
import time
import json
import statistics
import requests

# Add ai-service to path so we can also measure pure Python computation time directly
AI_SERVICE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "ai-service"))
if AI_SERVICE_DIR not in sys.path:
    sys.path.insert(0, AI_SERVICE_DIR)

from recommender import recommend_schemes

FASTAPI_URL = "http://localhost:8000/recommend"
NODE_SCHEMES_URL = "http://localhost:5000/api/schemes"

# Benchmark Profiles
SAMPLE_FARMER_PROFILES = [
    {
        "id": 101,
        "name": "Ramesh Patil",
        "state": "Karnataka",
        "district": "Mandya",
        "village": "Maddur",
        "crop_type": "Sugarcane",
        "land_size": 2.0,
        "annual_income": 120000.0,
        "category": "General",
        "gender": "Male",
        "age": 45
    },
    {
        "id": 102,
        "name": "Lakshmi Devi",
        "state": "Karnataka",
        "district": "Kolar",
        "village": "Mulbagal",
        "crop_type": "Paddy",
        "land_size": 1.5,
        "annual_income": 85000.0,
        "category": "SC",
        "gender": "Female",
        "age": 38
    },
    {
        "id": 103,
        "name": "Basavaraj Gowda",
        "state": "Karnataka",
        "district": "Haveri",
        "village": "Ranebennur",
        "crop_type": "Cotton",
        "land_size": 4.5,
        "annual_income": 210000.0,
        "category": "OBC",
        "gender": "Male",
        "age": 52
    }
]

def load_schemes():
    """Fetch real schemes from the database via Node.js API."""
    try:
        resp = requests.get(NODE_SCHEMES_URL, timeout=10)
        resp.raise_for_status()
        schemes = resp.json()
        print(f"Loaded {len(schemes)} schemes from Node.js database endpoint.")
        return schemes
    except Exception as e:
        print(f"Error fetching schemes from {NODE_SCHEMES_URL}: {e}")
        # Fallback to backend JSON if available
        data_path = os.path.join(os.path.dirname(__file__), "..", "backend", "data", "schemes.json")
        if os.path.exists(data_path):
            with open(data_path, "r", encoding="utf-8") as f:
                schemes = json.load(f)
                print(f"Loaded {len(schemes)} schemes from fallback schemes.json")
                return schemes
        raise e

def benchmark_ai_service(num_steady_state=100, num_warmup=10):
    schemes = load_schemes()
    farmer = SAMPLE_FARMER_PROFILES[0]

    # 1. Cold Start Benchmark (Direct function call vs HTTP endpoint)
    t0_cold_compute = time.perf_counter()
    cold_recs = recommend_schemes(farmer, schemes)
    t1_cold_compute = time.perf_counter()
    cold_compute_ms = (t1_cold_compute - t0_cold_compute) * 1000.0

    t0_cold_http = time.perf_counter()
    cold_http_resp = requests.post(FASTAPI_URL, json={"farmer": farmer, "schemes": schemes}, timeout=30)
    t1_cold_http = time.perf_counter()
    cold_http_ms = (t1_cold_http - t0_cold_http) * 1000.0

    print(f"Cold Start Inference (Compute Only): {cold_compute_ms:.2f} ms")
    print(f"Cold Start HTTP Request (FastAPI):  {cold_http_ms:.2f} ms (Status: {cold_http_resp.status_code})")

    # 2. Warm-up Phase
    print(f"\nRunning {num_warmup} warm-up requests...")
    for i in range(num_warmup):
        profile = SAMPLE_FARMER_PROFILES[i % len(SAMPLE_FARMER_PROFILES)]
        recommend_schemes(profile, schemes)
        requests.post(FASTAPI_URL, json={"farmer": profile, "schemes": schemes}, timeout=30)

    # 3. Steady-State Benchmarking (100+ requests)
    print(f"\nRunning {num_steady_state} timed steady-state requests...")
    compute_latencies = []
    http_latencies = []
    raw_measurements = []
    errors = 0

    for i in range(num_steady_state):
        profile = SAMPLE_FARMER_PROFILES[i % len(SAMPLE_FARMER_PROFILES)]

        # Pure compute timing
        t_start_compute = time.perf_counter()
        recs = recommend_schemes(profile, schemes)
        t_end_compute = time.perf_counter()
        compute_ms = (t_end_compute - t_start_compute) * 1000.0
        compute_latencies.append(compute_ms)

        # HTTP timing (FastAPI)
        status_code = None
        http_ms = None
        error_msg = None
        try:
            t_start_http = time.perf_counter()
            resp = requests.post(FASTAPI_URL, json={"farmer": profile, "schemes": schemes}, timeout=30)
            t_end_http = time.perf_counter()
            http_ms = (t_end_http - t_start_http) * 1000.0
            status_code = resp.status_code
            if resp.status_code == 200:
                http_latencies.append(http_ms)
            else:
                errors += 1
                error_msg = f"HTTP {resp.status_code}"
        except Exception as e:
            errors += 1
            error_msg = str(e)

        raw_measurements.append({
            "request_id": i + 1,
            "target": "Python_AI_Service",
            "farmer_profile": profile["name"],
            "district": profile["district"],
            "crop": profile["crop_type"],
            "corpus_size": len(schemes),
            "compute_latency_ms": round(compute_ms, 3),
            "http_latency_ms": round(http_ms, 3) if http_ms is not None else None,
            "status_code": status_code,
            "error": error_msg
        })

    def calc_stats(latencies):
        if not latencies:
            return {}
        sorted_l = sorted(latencies)
        p95_idx = int(0.95 * len(sorted_l))
        p99_idx = int(0.99 * len(sorted_l))
        return {
            "count": len(latencies),
            "mean_ms": round(statistics.mean(latencies), 3),
            "median_ms": round(statistics.median(latencies), 3),
            "p95_ms": round(sorted_l[p95_idx], 3),
            "p99_ms": round(sorted_l[p99_idx], 3),
            "min_ms": round(min(latencies), 3),
            "max_ms": round(max(latencies), 3),
            "std_dev_ms": round(statistics.stdev(latencies) if len(latencies) > 1 else 0.0, 3)
        }

    compute_stats = calc_stats(compute_latencies)
    http_stats = calc_stats(http_latencies)

    results = {
        "cold_start": {
            "compute_latency_ms": round(cold_compute_ms, 3),
            "http_latency_ms": round(cold_http_ms, 3),
            "http_status": cold_http_resp.status_code
        },
        "steady_state_compute": compute_stats,
        "steady_state_fastapi_http": http_stats,
        "scheme_corpus_size": len(schemes),
        "total_requests": num_steady_state,
        "warmup_requests": num_warmup,
        "errors": errors,
        "error_rate_pct": round((errors / num_steady_state) * 100, 2),
        "raw_measurements": raw_measurements
    }

    print("\n--- Python AI Inference Latency Summary ---")
    print(f"Algorithm Compute Latency: Mean={compute_stats['mean_ms']}ms, Median={compute_stats['median_ms']}ms, P95={compute_stats['p95_ms']}ms, Min={compute_stats['min_ms']}ms, Max={compute_stats['max_ms']}ms")
    print(f"FastAPI HTTP Round-Trip:   Mean={http_stats['mean_ms']}ms, Median={http_stats['median_ms']}ms, P95={http_stats['p95_ms']}ms, Min={http_stats['min_ms']}ms, Max={http_stats['max_ms']}ms")
    print(f"Error Rate: {results['error_rate_pct']}%")

    return results

if __name__ == "__main__":
    benchmark_ai_service()
