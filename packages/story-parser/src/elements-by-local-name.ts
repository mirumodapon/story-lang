// Walks the tree by hand: getElementsByTagName misses prefixed names like dc:title in
// browsers, and happy-dom returns nothing from getElementsByTagNameNS("*", ...).
export function elementsByLocalName(root: Document | Element, localName: string): Element[] {
  const matches: Element[] = [];
  const pending: Element[] = Array.from(root.children).toReversed();
  while (pending.length > 0) {
    const element = pending.pop();
    if (element === undefined) break;
    if (element.localName === localName) matches.push(element);
    for (let index = element.children.length - 1; index >= 0; index -= 1) {
      const child = element.children[index];
      if (child !== undefined) pending.push(child);
    }
  }
  return matches;
}
