// Relative URL resolution drops the module query. Carry the build revision
// through to catalogue files and historical records in both viewers.
export function assetURL(path, base) {
  const url = new URL(path, base);
  const version = new URL(import.meta.url).searchParams.get('v');
  if (version) url.searchParams.set('v', version);
  return url.href;
}
