import os
import sys
import time
import copy
import json
import statistics
import requests

AI_SERVICE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "ai-service"))
if AI_SERVICE_DIR not in sys.path:
    sys.path.insert(0, AI_SERVICE_DIR)

from recommender import recommend_schemes

FASTAPI_URL = "http://localhost:8000/recommend"
NODE_SCHEMES_URL = "http://localhost:5000/api/schemes"

SAMPLE_FARMER = {
    "id": 1,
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
}

def load_all_schemes():
    resp = requests.get(NODE_SCHEMES_URL, timeout=10)
    resp.raise_for_status()
    return resp.json()

def generate_synthetic_schemes(base_schemes, target_count):
    """
    Generate synthetic scheme records by cloning existing schemes with varied IDs and titles.
    Explicitly labeled as synthetic for scalability benchmarking.
    """
    synthetic = list(base_schemes)
    base_len = len(base_schemes)
    idx = 0
    while len(synthetic) < target_count:
        source = base_schemes[idx % base_len]
        new_scheme = copy.deepcopy(source)
        new_scheme["id"] = 100000 + len(synthetic)
        new_scheme["title"] = f"{source.get('title', '')} (Synthetic Scalability Benchmark Replica #{len(synthetic)})"
        synthetic.append(new_scheme)
        idx += 1
    return synthetic[:target_count]

def benchmark_scalability(iterations_per_size=20):
    print("=== Benchmarking Recommender Scalability Across Corpus Sizes ===")
    real_schemes = load_all_schemes()
    total_real = len(real_schemes)
    print(f"Total authentic schemes in database: {total_real}")

    test_sizes = [50, 100, 250, 500, total_real, 1500]
    scalability_results = []

    for size in test_sizes:
        is_synthetic = size > total_real
        corpus_type = "Actual Government Schemes" if not is_synthetic else f"Synthetic Scalability Records (Extrapolated from {total_real} Real Schemes)"

        if size <= total_real:
            corpus = real_schemes[:size]
        else:
            corpus = generate_synthetic_schemes(real_schemes, size)

        print(f"\nTesting Corpus Size: N = {size} ({corpus_type}) across {iterations_per_size} iterations...")

        # Warm up 2 requests
        for _ in range(2):
            recommend_schemes(SAMPLE_FARMER, corpus)

        compute_times = []
        http_times = []

        for it in range(iterations_per_size):
            # Compute time
            t0 = time.perf_counter()
            recs = recommend_schemes(SAMPLE_FARMER, corpus)
            t1 = time.perf_counter()
            compute_times.append((t1 - t0) * 1000.0)

            # HTTP time
            t0_http = time.perf_counter()
            resp = requests.post(FASTAPI_URL, json={"farmer": SAMPLE_FARMER, "schemes": corpus}, timeout=30)
            t1_http = time.perf_counter()
            if resp.status_code == 200:
                http_times.append((t1_http - t0_http) * 1000.0)

        compute_mean = round(statistics.mean(compute_times), 3)
        compute_median = round(statistics.median(compute_times), 3)
        sorted_c = sorted(compute_times)
        compute_p95 = round(sorted_c[int(0.95 * len(sorted_c))], 3)

        http_mean = round(statistics.mean(http_times), 3) if http_times else None
        http_median = round(statistics.median(http_times), 3) if http_times else None
        sorted_h = sorted(http_times) if http_times else []
        http_p95 = round(sorted_h[int(0.95 * len(sorted_h))], 3) if http_times else None

        res_entry = {
            "corpus_size": size,
            "data_nature": corpus_type,
            "is_synthetic": is_synthetic,
            "iterations": iterations_per_size,
            "compute_latency": {
                "mean_ms": compute_mean,
                "median_ms": compute_median,
                "p95_ms": compute_p95,
                "min_ms": round(min(compute_times), 3),
                "max_ms": round(max(compute_times), 3)
            },
            "http_roundtrip": {
                "mean_ms": http_mean,
                "median_ms": http_median,
                "p95_ms": http_p95
            }
        }
        scalability_results.append(res_entry)
        print(f"  -> N={size}: Compute Mean={compute_mean}ms (Median={compute_median}ms, P95={compute_p95}ms) | HTTP Mean={http_mean}ms")

    return scalability_results

if __name__ == "__main__":
    benchmark_scalability()
