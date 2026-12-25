import { parse, type DefaultTreeAdapterTypes } from "parse5"

type Node = DefaultTreeAdapterTypes.Node

export interface ListingLink {
  href: string | undefined
  text: string
}

function childrenOf(node: Node): Node[] {
  if ("content" in node) return node.content.childNodes
  return "childNodes" in node ? node.childNodes : []
}

function withDescendants(root: Node): Node[] {
  const found: Node[] = []
  const pending = [root]
  for (let node = pending.pop(); node; node = pending.pop()) {
    found.push(node)
    for (const child of childrenOf(node).toReversed()) pending.push(child)
  }
  return found
}

function textOf(root: Node): string {
  return withDescendants(root)
    .map((node) => ("value" in node ? node.value : ""))
    .join("")
}

export function parseLinks(html: string): ListingLink[] {
  return withDescendants(parse(html))
    .filter((node) => "tagName" in node)
    .filter((element) => element.tagName === "a")
    .map((link) => ({
      href: link.attrs.find((attr) => attr.name === "href")?.value,
      text: textOf(link),
    }))
}
