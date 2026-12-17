import {createRelay} from '../lib/npm/relay';
import {createMockEvent} from './__mocks__/event.js';

const sampleAnalyticsEndpoint =
  'https://searchuisamples.analytics.org.coveo.com/rest/organizations';
const sampleConfigUrl = 'https://static.cloud.coveo.com/sample-config/v1/sample-config.json';

describe('functional tests', () => {
  let sampleAccessToken: string;

  beforeAll(async () => {
    const response = await fetch(sampleConfigUrl, {cache: 'no-cache'});
    if (!response.ok) {
      throw new Error(`Could not fetch the sample config: HTTP ${response.status}`);
    }
    const config: {accessToken?: unknown} = await response.json();
    if (typeof config.accessToken !== 'string' || !config.accessToken) {
      throw new Error('The sample config has no access token');
    }
    sampleAccessToken = config.accessToken;
  });

  it('can send an event', async () => {
    const relay = createRelay({
      token: sampleAccessToken,
      url: `${sampleAnalyticsEndpoint}/searchuisamples/events/v1`,
      trackingId: null,
    });
    const event = createMockEvent({meta: {type: 'api.event.itemClick'}});
    await expect(relay.emit('api.event.itemClick', event)).resolves.not.toThrow();
  });

  it('throws on an invalid event', async () => {
    const relay = createRelay({
      token: sampleAccessToken,
      url: `${sampleAnalyticsEndpoint}/searchuisamples/events/v1`,
      trackingId: null,
    });
    const event = {};
    await expect(
      //@ts-expect-error("forcing event type to null to trigger")
      relay.emit(null, event)
    ).rejects.toThrowError(
      expect.objectContaining({
        message: expect.stringContaining('Received event was rejected for processing'),
      })
    );
  });

  it('throws on invalid auth', async () => {
    const relay = createRelay({
      token: 'xxnoTokenHere',
      url: `${sampleAnalyticsEndpoint}/searchuisamples/events/v1`,
      trackingId: null,
    });
    await expect(relay.emit('api.event.itemClick', {})).rejects.toThrowError(
      new Error('Error 401: Failed to send the event(s).')
    );
  });

  it('throws on invalid url', async () => {
    const relay = createRelay({
      token: sampleAccessToken,
      url: `${sampleAnalyticsEndpoint}/searchuisamples/events/v0`,
      trackingId: null,
    });
    await expect(relay.emit('api.event.itemClick', {})).rejects.toThrowError(
      new Error('Error 404: Failed to send the event(s).')
    );
  });

  it('throws on invalid org', async () => {
    const relay = createRelay({
      token: sampleAccessToken,
      url: `${sampleAnalyticsEndpoint}/nono/events/v1`,
      trackingId: null,
    });
    await expect(relay.emit('api.event.itemClick', {})).rejects.toThrowError(
      new Error('Error 403: Failed to send the event(s).')
    );
  });
});
