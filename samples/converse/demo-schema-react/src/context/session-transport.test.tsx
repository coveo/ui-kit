import {render} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {CartProvider} from '../cart/CartProvider.js';
import {createConversationStorage} from '../conversations/conversation-storage.js';
import {getSampleConfiguration} from '../env.js';
import {memoryStorage} from '../test/memory-storage.js';
import {SessionProvider} from './session.js';

const {createSession} = vi.hoisted(() => ({createSession: vi.fn()}));

vi.mock('@coveo/converse', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@coveo/converse')>();
  createSession.mockImplementation(actual.createSession);
  return {...actual, createSession};
});

vi.mock('../env.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../env.js')>();
  return {...actual, getSampleConfiguration: vi.fn()};
});

const organization = {
  organizationId: 'myorg',
  accessToken: 'token',
  agentConfigurationId: 'my-agent',
  trackingId: 'mine',
  language: 'en',
  country: 'US',
  currency: 'USD',
};

function renderDefaultSession() {
  const storage = createConversationStorage({
    local: () => memoryStorage(),
    session: () => memoryStorage(),
  });
  render(
    <CartProvider>
      <SessionProvider storage={storage} />
    </CartProvider>
  );
}

describe('the default session factory', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {}))
    );
    createSession.mockClear();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('passes the environment, and no endpoint, when converse derives the URL', () => {
    vi.mocked(getSampleConfiguration).mockReturnValue({
      ...organization,
      transport: {environment: 'dev'},
    });

    renderDefaultSession();

    expect(createSession).toHaveBeenCalledOnce();
    const config = createSession.mock.calls[0][0];
    expect(config).toMatchObject({environment: 'dev'});
    expect(config).not.toHaveProperty('endpoint');
  });

  it('passes the endpoint, and no environment, when the sample builds the URL', () => {
    const endpoint = 'https://gateway.example.com/api/preview/organizations/myorg/converse';
    vi.mocked(getSampleConfiguration).mockReturnValue({...organization, transport: {endpoint}});

    renderDefaultSession();

    expect(createSession).toHaveBeenCalledOnce();
    const config = createSession.mock.calls[0][0];
    expect(config).toMatchObject({endpoint});
    expect(config).not.toHaveProperty('environment');
  });
});
