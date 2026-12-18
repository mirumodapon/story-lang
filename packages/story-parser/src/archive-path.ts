export function directoryOf(path: string): string {
  const index = path.lastIndexOf("/");
  return index === -1 ? "" : path.slice(0, index + 1);
}

function safeDecode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

export function resolveArchivePath(baseDirectory: string, reference: string): string | undefined {
  const withoutFragment = reference.split("#")[0]?.split("?")[0] ?? "";
  if (withoutFragment === "" || /^[a-z][a-z0-9+.-]*:/i.test(withoutFragment)) return undefined;
  const joined = withoutFragment.startsWith("/")
    ? withoutFragment.slice(1)
    : baseDirectory + withoutFragment;
  const parts: string[] = [];
  for (const part of safeDecode(joined).split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}
