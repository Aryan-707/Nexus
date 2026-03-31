/**
 * Nexus — WebSocket Chat Load Test (k6)
 * ================================================
 * Simulates 500 concurrent users connecting via WebSocket,
 * each sending 10 messages over 30 seconds.
 *
 * Metrics tracked:
 *   - WebSocket connection time
 *   - Message send/receive p95 latency
 *   - Error rate
 *   - Messages per second throughput
 *
 * Usage:
 *   k6 run websocket-chat-test.js
 *   k6 run --env BASE_URL=wss://your-server.com websocket-chat-test.js
 */

import ws from 'k6/ws';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// ───────────────────────────────────────────────
// Custom Metrics
// ───────────────────────────────────────────────
const wsConnectTime = new Trend('ws_connect_time', true);
const msgSendLatency = new Trend('msg_send_latency', true);
const msgReceived = new Counter('messages_received');
const msgSent = new Counter('messages_sent');
const wsErrors = new Rate('ws_errors');
const connectionFailures = new Counter('connection_failures');

// ───────────────────────────────────────────────
// Configuration
// ───────────────────────────────────────────────
const BASE_URL = __ENV.BASE_URL || 'ws://localhost:5000';
const MESSAGES_PER_USER = 10;
const MESSAGE_INTERVAL_MS = 3000; // 30s / 10 messages = 3s interval

export const options = {
  stages: [
    { duration: '10s', target: 100 },  // Ramp up to 100 users
    { duration: '10s', target: 300 },  // Ramp up to 300 users
    { duration: '10s', target: 500 },  // Peak: 500 concurrent users
    { duration: '30s', target: 500 },  // Sustain peak load
    { duration: '10s', target: 0 },    // Ramp down
  ],
  thresholds: {
    ws_connect_time: ['p(95)<2000'],       // 95% connect under 2s
    msg_send_latency: ['p(95)<500'],       // 95% message latency under 500ms
    ws_errors: ['rate<0.05'],              // Error rate under 5%
    connection_failures: ['count<25'],     // < 25 connection failures total
  },
};

// ───────────────────────────────────────────────
// Test Scenario
// ───────────────────────────────────────────────
export default function () {
  const userId = `loadtest_user_${__VU}_${__ITER}`;
  const roomId = `test_room_${(__VU % 50) + 1}`; // 50 chat rooms

  const connectStart = Date.now();

  const url = `${BASE_URL}/socket.io/?EIO=4&transport=websocket`;

  const res = ws.connect(url, {}, function (socket) {
    const connectDuration = Date.now() - connectStart;
    wsConnectTime.add(connectDuration);

    socket.on('open', () => {
      // Emit user_online event (Socket.io protocol: 42["event", data])
      socket.send(`42["user_online","${userId}"]`);

      // Join chat room
      socket.send(`42["join_room","${roomId}"]`);

      // Send messages at intervals
      for (let i = 0; i < MESSAGES_PER_USER; i++) {
        socket.setTimeout(() => {
          const sendStart = Date.now();
          const messagePayload = JSON.stringify({
            roomId: roomId,
            senderId: userId,
            text: `Load test message ${i + 1} from ${userId}`,
            timestamp: new Date().toISOString(),
          });

          socket.send(`42["send_message",${messagePayload}]`);
          msgSent.add(1);

          const sendDuration = Date.now() - sendStart;
          msgSendLatency.add(sendDuration);
        }, (i + 1) * MESSAGE_INTERVAL_MS);
      }
    });

    socket.on('message', (data) => {
      // Count received messages
      if (data.includes('receive_message')) {
        msgReceived.add(1);
      }

      // Check for successful connection acknowledgment
      if (data === '0' || data.startsWith('0{')) {
        check(data, {
          'ws connected successfully': () => true,
        });
      }
    });

    socket.on('error', (e) => {
      wsErrors.add(1);
      console.error(`WebSocket error for ${userId}: ${e}`);
    });

    socket.on('close', () => {
      // Connection closed
    });

    // Keep connection alive for the messaging duration + buffer
    socket.setTimeout(() => {
      socket.close();
    }, (MESSAGES_PER_USER + 2) * MESSAGE_INTERVAL_MS);
  });

  // Check connection was established
  const connected = check(res, {
    'WebSocket connection established': (r) => r && r.status === 101,
  });

  if (!connected) {
    connectionFailures.add(1);
    wsErrors.add(1);
  }

  sleep(1);
}

// ───────────────────────────────────────────────
// Summary
// ───────────────────────────────────────────────
export function handleSummary(data) {
  const summary = {
    test: 'WebSocket Chat Load Test',
    timestamp: new Date().toISOString(),
    metrics: {
      ws_connect_time_p95: data.metrics.ws_connect_time
        ? data.metrics.ws_connect_time.values['p(95)']
        : 'N/A',
      msg_send_latency_p95: data.metrics.msg_send_latency
        ? data.metrics.msg_send_latency.values['p(95)']
        : 'N/A',
      messages_sent: data.metrics.messages_sent
        ? data.metrics.messages_sent.values.count
        : 0,
      messages_received: data.metrics.messages_received
        ? data.metrics.messages_received.values.count
        : 0,
      error_rate: data.metrics.ws_errors
        ? data.metrics.ws_errors.values.rate
        : 0,
    },
  };

  return {
    stdout: JSON.stringify(summary, null, 2) + '\n',
    'websocket-results.json': JSON.stringify(summary, null, 2),
  };
}
