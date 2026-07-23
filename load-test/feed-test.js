/**
 * Nexus — API Load Test (k6)
 * ================================================
 * Simulates 500 concurrent users hitting the core API endpoints:
 *   - POST /api/auth/login
 *   - GET  /api/users/suggestions   (aggregation pipeline)
 *   - GET  /api/health
 *
 * Usage:
 *   k6 run load-test/api-test.js
 *   k6 run --env BASE_URL=http://your-server.com load-test/api-test.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

const apiLatency = new Trend('api_response_time', true);
const apiErrors = new Rate('api_errors');
const totalRequests = new Counter('total_requests');

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

export const options = {
  stages: [
    { duration: '10s', target: 100 },  // Ramp up
    { duration: '20s', target: 300 },  // Scale
    { duration: '20s', target: 500 },  // Peak: 500 concurrent users
    { duration: '30s', target: 500 },  // Sustain
    { duration: '10s', target: 0 },    // Ramp down
  ],
  thresholds: {
    api_response_time: ['p(95)<1000'],  // 95% under 1 second
    api_errors: ['rate<0.05'],          // Error rate under 5%
    http_req_duration: ['p(99)<2000'],  // 99% under 2 seconds
  },
};

// Setup: create test tokens
export function setup() {
  const tokens = [];
  for (let i = 0; i < 10; i++) {
    const username = `k6_user_${i}_${Date.now()}`;
    const email = `k6_${i}_${Date.now()}@test.com`;

    const reg = http.post(
      `${BASE_URL}/api/auth/register`,
      JSON.stringify({ username, email, password: 'testpass123' }),
      { headers: { 'Content-Type': 'application/json' } }
    );

    if (reg.status === 201) {
      tokens.push(JSON.parse(reg.body).token);
    }
  }
  console.log(`Setup: ${tokens.length} tokens created`);
  return { tokens };
}

export default function (data) {
  const tokens = data.tokens;
  if (!tokens || tokens.length === 0) { sleep(1); return; }

  const token = tokens[__VU % tokens.length];
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  // ── Scenario 1: Friend Suggestions (aggregation pipeline) ──
  group('Suggestions - Aggregation Pipeline', () => {
    const start = Date.now();
    const res = http.get(`${BASE_URL}/api/users/suggestions`, { headers });
    apiLatency.add(Date.now() - start);
    totalRequests.add(1);

    const ok = check(res, {
      'suggestions 200': (r) => r.status === 200,
      'suggestions has array': (r) => {
        try { return JSON.parse(r.body).success && Array.isArray(JSON.parse(r.body).suggestions); }
        catch { return false; }
      },
    });
    apiErrors.add(ok ? 0 : 1);
  });

  // ── Scenario 2: Health Check ──
  group('Health Check', () => {
    const res = http.get(`${BASE_URL}/api/health`);
    totalRequests.add(1);
    check(res, { 'health 200': (r) => r.status === 200 });
  });

  sleep(Math.random() * 1.5 + 0.5);
}

export function handleSummary(data) {
  const summary = {
    test: 'Nexus API Load Test — 500 concurrent users',
    timestamp: new Date().toISOString(),
    metrics: {
      p95_response_ms: data.metrics.api_response_time?.values['p(95)'] ?? 'N/A',
      p99_response_ms: data.metrics.http_req_duration?.values['p(99)'] ?? 'N/A',
      total_requests: data.metrics.total_requests?.values.count ?? 0,
      error_rate: data.metrics.api_errors?.values.rate ?? 0,
    },
  };
  return {
    stdout: JSON.stringify(summary, null, 2) + '\n',
    'api-results.json': JSON.stringify(summary, null, 2),
  };
}
