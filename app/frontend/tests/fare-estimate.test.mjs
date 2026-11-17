import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: ['src/lib/fareEstimate.ts'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  define: {
    'import.meta.env.DEV': 'true',
    'import.meta.env.VITE_BOOKING_API_BASE_URL': '""',
  },
});
const originalFetch = globalThis.fetch;
const api = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

after(() => { globalThis.fetch = originalFetch; });

test('fare calculator sends category and pickup zone without carType', async () => {
  let requestBody;
  globalThis.fetch = async (_url, options = {}) => {
    requestBody = JSON.parse(options.body);
    return Response.json({
      success: true,
      code: 200,
      data: { from: 'Anna Nagar', to: 'Airport', distanceKm: 10, duration: '30 min', baseFare: 100, perKmRate: 10, estimatedFare: 200 },
    });
  };

  await api.getFareEstimate({
    category: 'Comfort',
    zone: 'Chennai',
    pickupLat: 13.08,
    pickupLong: 80.21,
    dropLat: 12.99,
    dropLong: 80.17,
  });

  assert.deepEqual(requestBody, {
    pickupLat: 13.08,
    pickupLong: 80.21,
    dropLat: 12.99,
    dropLong: 80.17,
    category: 'Comfort',
    zone: 'Chennai',
  });
  assert.equal('carType' in requestBody, false);
});
