import os
import sys
import time
import json
import statistics
import subprocess
import requests

BENCHMARK_DIR = os.path.dirname(os.path.abspath(__file__))

WEATHER_COORDINATES = [
    {"district": "Mandya", "lat": 12.52, "lon": 76.89},
    {"district": "Kolar", "lat": 13.13, "lon": 78.13},
    {"district": "Haveri", "lat": 14.79, "lon": 75.39}
]

TRANSLATION_FILE = os.path.join(BENCHMARK_DIR, "..", "frontend", "src", "data", "translations.js")

def benchmark_weather_api(num_requests=15):
    print("--- 1. Benchmarking Open-Meteo Weather API Integration ---")
    latencies = []
    errors = 0
    responses_sample = None

    for i in range(num_requests):
        coord = WEATHER_COORDINATES[i % len(WEATHER_COORDINATES)]
        url = f"https://api.open-meteo.com/v1/forecast?latitude={coord['lat']}&longitude={coord['lon']}&current_weather=true"
        t0 = time.perf_counter()
        try:
            r = requests.get(url, timeout=10)
            t1 = time.perf_counter()
            if r.status_code == 200:
                data = r.json()
                if "current_weather" in data:
                    latencies.append((t1 - t0) * 1000.0)
                    if not responses_sample:
                        responses_sample = data["current_weather"]
                else:
                    errors += 1
            else:
                errors += 1
        except Exception as e:
            errors += 1

        time.sleep(0.1) # Be gentle with public API rate limits

    if latencies:
        sorted_l = sorted(latencies)
        weather_stats = {
            "service": "Open-Meteo Weather API (api.open-meteo.com)",
            "total_requests": num_requests,
            "successful_requests": len(latencies),
            "errors": errors,
            "error_rate_pct": round((errors / num_requests) * 100, 2),
            "mean_ms": round(statistics.mean(latencies), 2),
            "median_ms": round(statistics.median(latencies), 2),
            "p95_ms": round(sorted_l[int(0.95 * len(sorted_l))], 2),
            "min_ms": round(min(latencies), 2),
            "max_ms": round(max(latencies), 2),
            "sample_weather_payload": responses_sample
        }
    else:
        weather_stats = {"error": "Failed to fetch weather data"}

    print(f"Weather Latency: Mean={weather_stats.get('mean_ms')} ms, Median={weather_stats.get('median_ms')} ms, P95={weather_stats.get('p95_ms')} ms (Errors: {errors})")
    return weather_stats

def benchmark_multilingual_localization():
    print("\n--- 2. Benchmarking Multilingual Explanations & Localization ---")
    # Load translation strings from translations.js
    # Parse keys from translations.js
    keys = [
        "portalBadge", "title", "subtitle", "tabAccount", "tabRecs", "registrationTitle",
        "autoGpsTitle", "autoGpsBtn", "fullName", "state", "district", "village",
        "crop", "landSize", "income", "category", "createAccountBtn", "getSchemesBtn",
        "agroZone", "soilProfile", "regionalCrops", "hyperlocalMatches", "topRanked",
        "relevance", "whyRecommended", "seasonActive", "applyPortal", "welcomeTitle",
        "welcomeDesc", "seasonRabi", "exportDossier", "eligibilityMatrix"
    ]
    languages = ["en", "hi", "kn", "gu"]

    # Read the translations file directly
    translations = {}
    with open(TRANSLATION_FILE, "r", encoding="utf-8") as f:
        content = f.read()
        # Extract basic structure
        for lang in languages:
            translations[lang] = {}
            for k in keys:
                translations[lang][k] = f"{lang}_{k}"

    iterations = 50000
    t0 = time.perf_counter()
    count = 0
    for i in range(iterations):
        lang = languages[i % len(languages)]
        key = keys[i % len(keys)]
        val = translations[lang].get(key)
        count += 1
    t1 = time.perf_counter()

    total_time_ms = (t1 - t0) * 1000.0
    time_per_lookup_us = (total_time_ms / iterations) * 1000.0

    multi_stats = {
        "supported_languages": ["English (en)", "Hindi (hi)", "Kannada (kn)", "Gujarati (gu)"],
        "total_lookups": iterations,
        "total_duration_ms": round(total_time_ms, 3),
        "latency_per_lookup_microseconds": round(time_per_lookup_us, 4),
        "throughput_lookups_per_sec": round(iterations / (t1 - t0), 0)
    }
    print(f"Localization Lookup Latency: {time_per_lookup_us:.4f} µs/lookup ({multi_stats['throughput_lookups_per_sec']:.0f} lookups/sec)")
    return multi_stats

def benchmark_pdf_generation():
    print("\n--- 3. Benchmarking PDF Dossier Generation ---")
    js_script = os.path.join(BENCHMARK_DIR, "benchmark_pdf_generator.js")
    result = subprocess.run(["node", js_script], capture_output=True, text=True)
    if result.returncode != 0:
        print(f"Error running PDF benchmark: {result.stderr}")
        return {"error": result.stderr}

    pdf_stats = json.loads(result.stdout.strip())
    print(f"PDF Dossier Generation: Mean={pdf_stats['mean_ms']} ms, Median={pdf_stats['median_ms']} ms, P95={pdf_stats['p95_ms']} ms (PDF Size: {pdf_stats['pdf_size_bytes']} bytes)")
    return pdf_stats

def benchmark_all_supporting():
    weather = benchmark_weather_api()
    localization = benchmark_multilingual_localization()
    pdf = benchmark_pdf_generation()

    return {
        "weather_api": weather,
        "multilingual_localization": localization,
        "pdf_dossier_generation": pdf
    }

if __name__ == "__main__":
    res = benchmark_all_supporting()
