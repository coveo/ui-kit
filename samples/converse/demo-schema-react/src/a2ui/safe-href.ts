/** `uri` when it is a web URL, for a link to navigate to; renderers draw any other as plain text. */
export function safeHref(uri: string | undefined): string | undefined {
  return uri && /^https?:\/\//i.test(uri) ? uri : undefined;
}
