/**
 * The Hermes CLI has no network. This `fetch` stands in for `expo/fetch`'s native module: it prints
 * each request on stdout, and `scripts/hermes-smoke.mjs` sends it to the mock Converse API and
 * writes the response back, chunk by chunk as it streams, through the REPL's stdin.
 */

declare const print: (...values: unknown[]) => void;

type HostMessage =
  | {type: 'head'; id: number; status: number; statusText: string; headers: [string, string][]}
  | {type: 'chunk'; id: number; bytes: string}
  | {type: 'end'; id: number}
  | {type: 'ping'; id: number; seq: number}
  | {type: 'error'; id: number; message: string};

interface PendingRequest {
  url: string;
  resolve: (response: Response) => void;
  reject: (error: unknown) => void;
  controller?: ReadableStreamDefaultController<Uint8Array>;
}

const requests = new Map<number, PendingRequest>();
let nextId = 1;

/** Sends one line to the driver. */
export function toHost(message: Record<string, unknown>): void {
  print('@@BRIDGE ' + JSON.stringify(message));
}

export function bridgeFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const id = nextId++;
  const url = String(input);
  const signal = init.signal ?? undefined;
  return new Promise<Response>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    requests.set(id, {url, resolve, reject});
    signal?.addEventListener('abort', () => {
      const request = requests.get(id);
      if (!request) return;
      requests.delete(id);
      toHost({type: 'abort', id});
      request.controller?.error(abortError());
      request.reject(abortError());
    });
    const headers: [string, string][] = [];
    new Headers(init.headers).forEach((value, name) => headers.push([name, value]));
    toHost({
      type: 'fetch',
      id,
      url,
      method: init.method ?? 'GET',
      headers,
      body: init.body ?? null,
    });
  });
}

/**
 * Called by the driver, through the REPL, with each part of a response: a base64-encoded JSON
 * message, whose `bytes`, for a chunk, are base64 too.
 */
export function receive(encoded: string): void {
  deliver(JSON.parse(new TextDecoder().decode(decodeBase64(encoded))) as HostMessage);
}

function deliver(message: HostMessage): void {
  if (message.type === 'ping') {
    toHost({type: 'ack', seq: message.seq});
    return;
  }
  const request = requests.get(message.id);
  if (!request) return;
  switch (message.type) {
    case 'head': {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          request.controller = controller;
        },
      });
      request.resolve(createResponse(request.url, message, body));
      return;
    }
    case 'chunk':
      request.controller?.enqueue(decodeBase64(message.bytes));
      return;
    case 'end':
      requests.delete(message.id);
      request.controller?.close();
      return;
    case 'error':
      requests.delete(message.id);
      if (request.controller) {
        request.controller.error(new TypeError(message.message));
      } else {
        request.reject(new TypeError(`Network request failed: ${message.message}`));
      }
  }
}

function createResponse(
  url: string,
  head: Extract<HostMessage, {type: 'head'}>,
  body: ReadableStream<Uint8Array>
): Response {
  const readText = async () => {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return text + decoder.decode();
      text += decoder.decode(value, {stream: true});
    }
  };
  const response = {
    ok: head.status >= 200 && head.status < 300,
    status: head.status,
    statusText: head.statusText,
    headers: new Headers(head.headers),
    url,
    redirected: false,
    type: 'basic',
    body,
    bodyUsed: false,
    text: readText,
    json: async () => JSON.parse(await readText()),
  };
  return response as unknown as Response;
}

function abortError(): Error {
  const error = new Error('The operation was aborted.');
  error.name = 'AbortError';
  return error;
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// The v0.13.0 CLI has no `atob`.
function decodeBase64(encoded: string): Uint8Array {
  const clean = encoded.replace(/=+$/, '');
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let index = 0;
  for (let position = 0; position < clean.length; position++) {
    const value = BASE64_ALPHABET.indexOf(clean[position]);
    if (value === -1) {
      throw new TypeError(`Invalid base64 character at ${position}.`);
    }
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[index++] = (buffer >> bits) & 0xff;
    }
  }
  return bytes;
}
