import {getResourceUrl} from './resource-url-utils';

export function getAssetPath(path: string): string {
  const resourceUrl = getResourceUrl();
  const baseUrl =
    resourceUrl !== undefined
      ? new URL('./', resourceUrl).href
      : new URL('./', window.document.baseURI).href;
  const assetUrl = new URL(path, baseUrl);

  return assetUrl.origin !== window.location.origin ? assetUrl.href : assetUrl.pathname;
}

export function parseAssetURL(url: string, assetPath = './assets') {
  const [, protocol, remainder] = url.match(/^([a-z]+):\/\/(.*?)(\.svg)?$/) || [];
  if (!protocol) {
    if (url.startsWith('./') || url.startsWith('../') || /^\/(?!\/)/.test(url)) {
      return url;
    }
    return null;
  }
  if (protocol === 'http' || protocol === 'https') {
    return url;
  }
  if (protocol === 'assets') {
    return getAssetPath(`${assetPath}/${remainder}.svg`);
  }
  return null;
}

/**
 * Whether a value is a URL that an icon property accepts: an `assets://` value, a URL that starts with `http://`,
 * `https://`, `./`, `../` or a single `/`, or a `data:image/svg+xml` URL that decodes to an SVG.
 */
export function isIconURL(value: string) {
  return /^data:/i.test(value) ? decodeSvgDataURL(value) !== null : parseAssetURL(value) !== null;
}

export function decodeSvgDataURL(url: string): string | null {
  const [, parameters, payload] =
    url.match(/^data:image\/svg\+xml((?:;[^,]*)?),([^#]*)(?:#.*)?$/is) || [];
  if (payload === undefined) {
    return null;
  }
  try {
    if (/;base64$/i.test(parameters)) {
      return new TextDecoder().decode(
        Uint8Array.from(atob(decodeURIComponent(payload)), (char) => char.charCodeAt(0))
      );
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}
