import time
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse

from engine import AutocompleteTrie, brute_force_search, load_dataset

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="Autocomplete Engine")

# Load dataset and build the Top-K Cached Trie once on server startup
dataset = load_dataset(BASE_DIR / "count_1w.txt")
trie = AutocompleteTrie(k=5)
for entry in dataset:
    trie.insert(entry)


@app.get("/")
def serve_frontend():
    return FileResponse(BASE_DIR / "index.html")


@app.get("/styles.css")
def serve_stylesheet():
    return FileResponse(BASE_DIR / "styles.css", media_type="text/css")


@app.get("/script.js")
def serve_script():
    return FileResponse(BASE_DIR / "script.js", media_type="text/javascript")


@app.get("/api/search")
def search(q: str = ""):
    t0 = time.perf_counter()
    trie_results, trie_ops = trie.search(q)
    trie_time_ms = round((time.perf_counter() - t0) * 1000, 4)

    t1 = time.perf_counter()
    _, brute_ops = brute_force_search(dataset, q, k=5)
    brute_time_ms = round((time.perf_counter() - t1) * 1000, 4)

    work_saved_percent = (
        round((1 - (trie_ops / brute_ops)) * 100, 4) if brute_ops > 0 else 0
    )

    return {
        "prefix": q.lower().strip(),
        "suggestions": [
            {"word": word, "count": count} for word, count in trie_results
        ],
        "trie": {"ops": trie_ops, "time_ms": trie_time_ms},
        "brute_force": {"ops": brute_ops, "time_ms": brute_time_ms},
        "work_saved_percent": work_saved_percent,
        "total_words": len(dataset),
    }
