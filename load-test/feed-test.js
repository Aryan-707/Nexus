/**
 * Nexus — Feed API Load Test (k6)
 * ==========================================
 * Simulates 200 concurrent users fetching the news feed.
 *
 * Metrics tracked:
 *   - Response time (p50, p95, p99)
 *   - Requests per second
 *   - Error rate
 *   - Data transfer
 *
 * Usage:
 *   k6 run feed-test.js
 *   k6 run --env BASE_URL=https://your-server.com feed-test.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// ───────────────────────────────────────────────
// Custom Metrics
// ───────────────────────────────────────────────
const feedLatency = new Trend('feed_response_time', true);
const feedErrors = new Rate('feed_errors');
const feedRequests = new Counter('feed_total_requests');
const authLatency = new Trend('auth_response_time', true);

// ───────────────────────────────────────────────
// Configuration
// ───────────────────────────────────────────────
const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

export const options = {
  stages: [
    { duration: '10s', target: 50 },   // Warm up
    { duration: '10s', target: 100 },  // Ramp to 100
    { duration: '10s', target: 200 },  // Peak: 200 concurrent users
    { duration: '30s', target: 200 },  // Sustain peak load
    { duration: '10s', target: 0 },    // Cool down
  ],
  thresholds: {
    feed_response_time: ['p(95)<1000'],  // 95% under 1 second
    feed_errors: ['rate<0.05'],          // Error rate under 5%
    http_req_duration: ['p(99)<2000'],   // 99% under 2 seconds
  },
};

// ───────────────────────────────────────────────
// Setup: Create test users and get tokens
// ───────────────────────────────────────────────
export function setup() {
  const tokens = [];

  // Create 10 test accounts to distribute load
  for (let i = 0; i < 10; i++) {
    const registerPayload = JSON.stringify({
      username: `k6_feedtest_user_${i}_${Date.now()}`,
      email: `k6_feedtest_${i}_${Date.now()}@test.com`,
      password: 'testpass123',
    });

    const registerRes = http.post(`${BASE_URL}/api/auth/register`, registerPayload, {
      headers: { 'Content-Type': 'application/json' },
    });

    if (registerRes.status === 201) {
      const body = JSON.parse(registerRes.body);
      tokens.push(body.token);
    } else {
      // Try login if user already exists
      const loginPayload = JSON.stringify({
        email: `k6_feedtest_${i}_${Date.now()}@test.com`,
        password: 'testpass123',
      });

      const loginRes = http.post(`${BASE_URL}/api/auth/login`, loginPayload, {
        headers: { 'Content-Type': 'application/json' },
      });

      if (loginRes.status === 200) {
        const body = JSON.parse(loginRes.body);
        tokens.push(body.token);
      }
    }
  }

  console.log(`Setup complete: ${tokens.length} test tokens created`);
  return { tokens };
}

// ───────────────────────────────────────────────
// Test Scenarios
// ───────────────────────────────────────────────
export default function (data) {
  const tokens = data.tokens;

  if (!tokens || tokens.length === 0) {
    console.warn('No auth tokens available — skipping test iteration');
    sleep(1);
    return;
  }

  // Round-robin token selection
  const token = tokens[__VU % tokens.length];
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  // ── Scenario 1: Fetch Feed (paginated) ──
  group('Feed - Page 1', () => {
    const start = Date.now();
    const res = http.get(`${BASE_URL}/api/posts/feed?page=1&limit=20`, { headers });
    const duration = Date.now() - start;

    feedLatency.add(duration);
    feedRequests.add(1);

    const success = check(res, {
      'feed returns 200': (r) => r.status === 200,
      'feed returns posts array': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.success === true && Array.isArray(body.posts);
        } catch {
          return false;
        }
      },
      'feed response under 1s': (r) => r.timings.duration < 1000,
    });

    if (!success) {
      feedErrors.add(1);
    } else {
      feedErrors.add(0);
    }
  });

  // ── Scenario 2: Fetch Feed Page 2 ──
  group('Feed - Page 2', () => {
    const res = http.get(`${BASE_URL}/api/posts/feed?page=2&limit=20`, { headers });
    feedRequests.add(1);

    check(res, {
      'feed page 2 returns 200': (r) => r.status === 200,
    });
  });

  // ── Scenario 3: Friend Suggestions ──
  group('Friend Suggestions', () => {
    const res = http.get(`${BASE_URL}/api/users/suggestions`, { headers });

    check(res, {
      'suggestions returns 200': (r) => r.status === 200,
      'suggestions returns array': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.success === true && Array.isArray(body.suggestions);
        } catch {
          return false;
        }
      },
    });
  });

  // ── Scenario 4: Health Check ──
  group('Health Check', () => {
    const res = http.get(`${BASE_URL}/api/health`);

    check(res, {
      'health returns 200': (r) => r.status === 200,
      'health status ok': (r) => {
        try {
          return JSON.parse(r.body).status === 'ok';
        } catch {
          return false;
        }
      },
    });
  });

  sleep(Math.random() * 2 + 0.5); // Random 0.5-2.5s think time
}

// ───────────────────────────────────────────────
// Teardown
// ───────────────────────────────────────────────
export function teardown(data) {
  console.log('Load test complete. Review metrics above.');
}

// ───────────────────────────────────────────────
// Summary
// ───────────────────────────────────────────────
export function handleSummary(data) {
  const summary = {
    test: 'Feed API Load Test',
    timestamp: new Date().toISOString(),
    metrics: {
      feed_response_time_p50: data.metrics.feed_response_time
        ? data.metrics.feed_response_time.values['p(50)']
        : 'N/A',
      feed_response_time_p95: data.metrics.feed_response_time
        ? data.metrics.feed_response_time.values['p(95)']
        : 'N/A',
      feed_response_time_p99: data.metrics.feed_response_time
        ? data.metrics.feed_response_time.values['p(99)']
        : 'N/A',
      total_requests: data.metrics.feed_total_requests
        ? data.metrics.feed_total_requests.values.count
        : 0,
      error_rate: data.metrics.feed_errors
        ? data.metrics.feed_errors.values.rate
        : 0,
      http_req_duration_p95: data.metrics.http_req_duration
        ? data.metrics.http_req_duration.values['p(95)']
        : 'N/A',
    },
  };

  return {
    stdout: JSON.stringify(summary, null, 2) + '\n',
    'feed-results.json': JSON.stringify(summary, null, 2),
  };
}
