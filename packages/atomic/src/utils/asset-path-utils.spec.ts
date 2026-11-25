import {describe, expect, it} from 'vitest';
import {parseAssetURL} from './asset-path-utils';

describe('parseAssetURL', () => {
  it('works with relative urls', () => {
    expect(parseAssetURL('../test.svg')).toBe('../test.svg');
    expect(parseAssetURL('./test.svg')).toBe('./test.svg');
  });

  it('works with the http(s) protocol urls', () => {
    expect(parseAssetURL('https://github.com/coveo/ui-kit/test.svg')).toBe(
      'https://github.com/coveo/ui-kit/test.svg'
    );
    expect(parseAssetURL('http://github.com/coveo/ui-kit/test.svg')).toBe(
      'http://github.com/coveo/ui-kit/test.svg'
    );
  });

  it('works with Atomic assets (without .svg)', () => {
    expect(parseAssetURL('assets://attachment')).toBe('/assets/attachment.svg');
  });

  it('works with Atomic assets (with .svg)', () => {
    expect(parseAssetURL('assets://attachment.svg')).toBe('/assets/attachment.svg');
  });

  it('works with data urls', () => {
    const dataUrl =
      'data:image/svg+xml,%3Csvg xmlns%3D%22http://www.w3.org/2000/svg%22%3E%3C/svg%3E';
    expect(parseAssetURL(dataUrl)).toBe(dataUrl);
    expect(parseAssetURL('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBe(
      'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='
    );
  });

  it('works with root-relative urls', () => {
    expect(parseAssetURL('/icons/x.svg')).toBe('/icons/x.svg');
  });

  it('returns null for protocol-relative urls', () => {
    expect(parseAssetURL('//host/x.svg')).toBeNull();
  });

  it('returns null for a stringified SVG', () => {
    expect(parseAssetURL('<svg><path d="M0 0"/></svg>')).toBeNull();
  });
});
