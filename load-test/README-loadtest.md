# 📊 Nexus Load Testing

Performance benchmarks using [k6](https://k6.io/) by Grafana Labs.

---

## Prerequisites

### Install k6

**Windows (Chocolatey):**
```powershell
choco install k6
```

**Windows (MSI):**
Download from [k6 releases](https://github.com/grafana/k6/releases)

**macOS (Homebrew):**
```bash
brew install k6
```

**Linux (apt):**
```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D68
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

**Docker:**
```bash
docker run --rm -i grafana/k6 run - < websocket-chat-test.js
```

---

## Running the Tests

> **Important:** Make sure the Nexus backend is running before executing tests.

### 1. WebSocket Chat Test

Simulates **500 concurrent users** connecting via Socket.io, each sending **10 messages** over **30 seconds**.

```bash
# Against local server
k6 run websocket-chat-test.js

# Against deployed server
k6 run --env BASE_URL=wss://your-render-url.onrender.com websocket-chat-test.js

# With HTML report
k6 run websocket-chat-test.js --out json=ws-results.json
```

**Thresholds:**

| Metric | Target |
|--------|--------|
| WebSocket connect time (p95) | < 2,000ms |
| Message send latency (p95) | < 500ms |
| Error rate | < 5% |
| Connection failures | < 25 total |

### 2. Feed API Test

Simulates **200 concurrent users** fetching the news feed with pagination.

```bash
# Against local server
k6 run feed-test.js

# Against deployed server
k6 run --env BASE_URL=https://your-render-url.onrender.com feed-test.js

# With more VUs
k6 run --vus 500 --duration 60s feed-test.js
```

**Thresholds:**

| Metric | Target |
|--------|--------|
| Feed response time (p95) | < 1,000ms |
| HTTP request duration (p99) | < 2,000ms |
| Error rate | < 5% |

---

## Understanding Results

After running a test, k6 outputs a summary like this:

```
     ✓ feed returns 200
     ✓ feed returns posts array

     checks.........................: 100.00% ✓ 4200  ✗ 0
     data_received..................: 12 MB   200 kB/s
     data_sent......................: 1.2 MB  20 kB/s
     http_req_duration..............: avg=45ms min=12ms med=38ms max=892ms p(90)=89ms p(95)=124ms
     iterations.....................: 2100    35/s
     vus............................: 200     min=0    max=200
```

Key metrics to record:
- **p95 response time** — 95th percentile latency
- **iterations/s** — throughput (requests per second)
- **checks pass rate** — functional correctness

---

## Test Architecture

```
┌─────────────────────────────────────────────┐
│                  k6 Engine                   │
│  ┌─────────┐  ┌─────────┐  ┌─────────────┐ │
│  │ VU Pool  │  │ Metrics │  │  Thresholds │ │
│  │ (500)    │  │ Engine  │  │  Evaluator  │ │
│  └────┬─────┘  └────┬────┘  └──────┬──────┘ │
│       │             │              │         │
└───────┼─────────────┼──────────────┼─────────┘
        │             │              │
        ▼             ▼              ▼
┌──────────────┐  ┌──────────┐  ┌──────────┐
│  WebSocket   │  │  HTTP    │  │  JSON    │
│  Connections │  │  Requests│  │  Reports │
│  (Socket.io) │  │  (REST)  │  │          │
└──────┬───────┘  └────┬─────┘  └──────────┘
       │               │
       ▼               ▼
┌──────────────────────────────────────┐
│     Nexus Backend           │
│  Express + Socket.io + MongoDB       │
└──────────────────────────────────────┘
```

---

## Tips

- **Start small**: Run with `--vus 10 --duration 10s` first to verify the test works
- **Isolate tests**: Don't run WebSocket and Feed tests simultaneously
- **Use a staging DB**: Load tests will create test data in your database
- **Monitor server**: Watch CPU, memory, and MongoDB metrics during tests
- **Clean up**: Test users are prefixed with `k6_` for easy cleanup

---

## Recording Results

After running tests, fill in the benchmarks in the main README.md:

```markdown
| Metric | Value |
|--------|-------|
| Feed p95 response time | ___ ms |
| WebSocket connect p95 | ___ ms |
| Message latency p95 | ___ ms |
| Max concurrent users | ___ |
| Throughput (req/s) | ___ |
```
