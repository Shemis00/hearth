export const CONTENT_TYPES = [
  {
    key: 'page',
    label: 'Page',
    description:
      'Sample content type shipped with the API. Later features add types without adding roles.',
  },
] as const;

export type ContentTypeKey = (typeof CONTENT_TYPES)[number]['key'];

export const CONTENT_TYPE_KEYS: readonly ContentTypeKey[] = CONTENT_TYPES.map(
  (type) => type.key,
);

export function isKnownContentType(type: string): type is ContentTypeKey {
  return (CONTENT_TYPE_KEYS as readonly string[]).includes(type);
}
