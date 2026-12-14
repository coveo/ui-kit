/**
 * A UTF-8-only `TextDecoder` for the Hermes CLI the smoke test runs on (v0.12), which predates
 * Hermes's own `TextDecoder`. An Expo 58 app doesn't need it: its Hermes has `TextDecoder` built in.
 * It honours `{stream: true}`, so a character split across two chunks decodes once both arrive.
 */
export class Utf8TextDecoder {
  readonly encoding = 'utf-8';
  readonly fatal = false;
  readonly ignoreBOM = false;
  private pending: number[] = [];

  decode(input?: ArrayBuffer | ArrayBufferView, options?: {stream?: boolean}): string {
    const bytes = this.pending.concat(Array.from(toBytes(input)));
    this.pending = [];
    let output = '';
    let index = 0;
    while (index < bytes.length) {
      const lead = bytes[index];
      const length = sequenceLength(lead);
      if (length === 0) {
        output += '�';
        index += 1;
        continue;
      }
      if (index + length > bytes.length) {
        if (options?.stream && continuationsAreValid(bytes, index + 1, bytes.length)) {
          this.pending = bytes.slice(index);
          break;
        }
        output += '�';
        index += 1;
        continue;
      }
      if (!continuationsAreValid(bytes, index + 1, index + length)) {
        output += '�';
        index += 1;
        continue;
      }
      let codePoint = length === 1 ? lead : lead & (0xff >> (length + 1));
      for (let offset = 1; offset < length; offset++) {
        codePoint = (codePoint << 6) | (bytes[index + offset] & 0x3f);
      }
      output += String.fromCodePoint(codePoint);
      index += length;
    }
    return output;
  }
}

function toBytes(input?: ArrayBuffer | ArrayBufferView): Uint8Array {
  if (!input) {
    return new Uint8Array(0);
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}

function sequenceLength(lead: number): number {
  if (lead < 0x80) return 1;
  if (lead >= 0xc2 && lead <= 0xdf) return 2;
  if (lead >= 0xe0 && lead <= 0xef) return 3;
  if (lead >= 0xf0 && lead <= 0xf4) return 4;
  return 0;
}

function continuationsAreValid(bytes: number[], start: number, end: number): boolean {
  for (let index = start; index < end; index++) {
    if ((bytes[index] & 0xc0) !== 0x80) return false;
  }
  return true;
}
