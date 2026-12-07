import {describe, expect, it} from 'vitest';
import {decodeSvgDataURL, isIconURL, parseAssetURL} from './asset-path-utils';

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

  it('returns null for data urls, which are decoded instead of fetched', () => {
    expect(parseAssetURL('data:image/svg+xml,%3Csvg%3E%3C/svg%3E')).toBeNull();
    expect(parseAssetURL('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBeNull();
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

describe('decodeSvgDataURL', () => {
  it('should decode a percent-encoded svg data url', () => {
    expect(
      decodeSvgDataURL(
        'data:image/svg+xml,%3Csvg xmlns%3D%22http://www.w3.org/2000/svg%22%3E%3C/svg%3E'
      )
    ).toBe('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  });

  it('should decode a base64 svg data url', () => {
    expect(decodeSvgDataURL('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBe('<svg></svg>');
  });

  it('should decode a base64 svg data url with percent-encoded padding', () => {
    expect(decodeSvgDataURL('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4%3D')).toBe('<svg></svg>');
  });

  it('should decode a base64 svg data url with a charset as UTF-8', () => {
    expect(decodeSvgDataURL('data:image/svg+xml;charset=utf-8;base64,PHN2Zz7DqTwvc3ZnPg==')).toBe(
      '<svg>é</svg>'
    );
  });

  it('should ignore the fragment of a base64 svg data url', () => {
    expect(decodeSvgDataURL('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=#icon')).toBe('<svg></svg>');
  });

  it('should ignore the fragment of a percent-encoded svg data url', () => {
    expect(decodeSvgDataURL('data:image/svg+xml,%3Csvg%3E%3C/svg%3E#icon')).toBe('<svg></svg>');
  });

  it('should keep encoded # characters in a percent-encoded svg data url', () => {
    expect(decodeSvgDataURL('data:image/svg+xml,%3Csvg fill="%23ff0000"%3E%3C/svg%3E#icon')).toBe(
      '<svg fill="#ff0000"></svg>'
    );
  });

  it('should return null for a data url that is not an svg', () => {
    expect(decodeSvgDataURL('data:image/png;base64,iVBORw0KGgo=')).toBeNull();
  });

  it('should return null for a malformed payload', () => {
    expect(decodeSvgDataURL('data:image/svg+xml,%E0%A4%A')).toBeNull();
    expect(decodeSvgDataURL('data:image/svg+xml;base64,@@@')).toBeNull();
  });

  it('should return null for a value that is not a data url', () => {
    expect(decodeSvgDataURL('<svg></svg>')).toBeNull();
    expect(decodeSvgDataURL('./icon.svg')).toBeNull();
  });
});

describe('isIconURL', () => {
  it.each([
    'https://example.com/icon.svg',
    'http://example.com/icon.svg',
    './icon.svg',
    '../icon.svg',
    '/icon.svg',
    'assets://star',
    'data:image/svg+xml,%3Csvg%3E%3C%2Fsvg%3E',
    'DATA:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
  ])('should return true for %s', (value) => {
    expect(isIconURL(value)).toBe(true);
  });

  it.each([
    '<svg></svg>',
    'star',
    'icons/star.svg',
    '//cdn.example.com/icon.svg',
    'ftp://a/b',
    'data:image/png;base64,iVBORw0KGgo=',
    'data:image/svg+xml,%E0%A4%A',
  ])('should return false for %s', (value) => {
    expect(isIconURL(value)).toBe(false);
  });
});
