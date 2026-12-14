import time
import requests
import statistics

NODE_RECOMMEND_URL = "http://localhost:5000/api/recommendations"

BENCHMARK_FARMER_PAYLOADS = [
    {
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
    },
    {
        "id": 2,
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
        "id": 3,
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
    },
    {
        "id": 4,
        "name": "Kavitha Rao",
        "state": "Karnataka",
        "district": "Kodagu",
        "village": "Madikeri",
        "crop_type": "Coffee",
        "land_size": 3.0,
        "annual_income": 180000.0,
        "category": "General",
        "gender": "Female",
        "age": 41
    }
]

def benchmark_node_api(num_steady_state=100, num_warmup=10):
    print("=== Benchmarking Node.js API Gateway (/api/recommendations) ===")
    print(f"Target: {NODE_RECOMMEND_URL}")

    # Cold start test
    p_cold = BENCHMARK_FARMER_PAYLOADS[0]
    t0 = time.perf_counter()
    resp_cold = requests.post(NODE_RECOMMEND_URL, json=p_cold, timeout=30)
    t1 = time.perf_counter()
    cold_latency_ms = (t1 - t0) * 1000.0
    print(f"Node.js Cold Start: {cold_latency_ms:.2f} ms (Status: {resp_cold.status_code})")

    # Warm-up phase
    print(f"\nExecuting {num_warmup} warm-up requests...")
    for i in range(num_warmup):
        p = BENCHMARK_FARMER_PAYLOADS[i % len(BENCHMARK_FARMER_PAYLOADS)]
        requests.post(NODE_RECOMMEND_URL, json=p, timeout=30)

    # Steady-state benchmark
    print(f"\nExecuting {num_steady_state} timed steady-state requests...")
    latencies = []
    raw_measurements = []
    errors = 0
    status_distribution = {}

    for i in range(num_steady_state):
        p = BENCHMARK_FARMER_PAYLOADS[i % len(BENCHMARK_FARMER_PAYLOADS)]
        t_start = time.perf_counter()
        status_code = None
        error_msg = None
        recs_count = 0
        try:
            resp = requests.post(NODE_RECOMMEND_URL, json=p, timeout=30)
            t_end = time.perf_counter()
            elapsed_ms = (t_end - t_start) * 1000.0
            status_code = resp.status_code
            status_distribution[status_code] = status_distribution.get(status_code, 0) + 1

            if resp.status_code == 200:
                data = resp.json()
                recs_count = len(data) if isinstance(data, list) else len(data.get("recommendations", []))
                latencies.append(elapsed_ms)
            else:
                errors += 1
                error_msg = f"HTTP {resp.status_code}: {resp.text[:100]}"
        except Exception as e:
            t_end = time.perf_counter()
            elapsed_ms = (t_end - t_start) * 1000.0
            errors += 1
            error_msg = str(e)

        raw_measurements.append({
            "request_id": i + 1,
            "target": "NodeJS_API_Gateway",
            "farmer_profile": p["name"],
            "district": p["district"],
            "crop": p["crop_type"],
            "status_code": status_code,
            "response_time_ms": round(elapsed_ms, 3),
            "recs_returned": recs_count,
            "error": error_msg
        })

    def calc_stats(l):
        if not l:
            return {}
        sorted_l = sorted(l)
        p95_idx = int(0.95 * len(sorted_l))
        p99_idx = int(0.99 * len(sorted_l))
        return {
            "count": len(l),
            "mean_ms": round(statistics.mean(l), 3),
            "median_ms": round(statistics.median(l), 3),
            "p95_ms": round(sorted_l[p95_idx], 3),
            "p99_ms": round(sorted_l[p99_idx], 3),
            "min_ms": round(min(l), 3),
            "max_ms": round(max(l), 3),
            "std_dev_ms": round(statistics.stdev(l) if len(l) > 1 else 0.0, 3)
        }

    stats = calc_stats(latencies)

    results = {
        "cold_start_ms": round(cold_latency_ms, 3),
        "steady_state": stats,
        "total_requests": num_steady_state,
        "warmup_requests": num_warmup,
        "errors": errors,
        "error_rate_pct": round((errors / num_steady_state) * 100, 2),
        "status_distribution": status_distribution,
        "raw_measurements": raw_measurements
    }

    print("\n--- Node.js API Response Time Summary ---")
    print(f"Mean:   {stats['mean_ms']} ms")
    print(f"Median: {stats['median_ms']} ms")
    print(f"P95:    {stats['p95_ms']} ms")
    print(f"Min:    {stats['min_ms']} ms")
    print(f"Max:    {stats['max_ms']} ms")
    print(f"StdDev: {stats['std_dev_ms']} ms")
    print(f"Error Rate: {results['error_rate_pct']}%")

    return results

if __name__ == "__main__":
    benchmark_node_api()
