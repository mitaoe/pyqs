import { describe, expect, it } from "vitest"
import { parseLinks } from "@/scripts/listing"

describe("parseLinks", () => {
  it("reads folders and files from an IIS directory listing", () => {
    const html =
      '<html><head><title>x</title></head><body><H1>x</H1><hr>\r\n\r\n<pre><A HREF="/Papers/">[To Parent Directory]</A><br><br> Saturday, March 9, 2019 10:18 AM &lt;dir&gt; <A HREF="/Papers/2%200%201%209/E&amp;TC/">E&amp;TC</A><br> Monday, May 6, 2019 9:00 AM 1024 <A HREF="/Papers/Maths%20III.pdf">Maths III.pdf</A><br></pre><hr></body></html>'

    expect(parseLinks(html)).toEqual([
      { href: "/Papers/", text: "[To Parent Directory]" },
      { href: "/Papers/2%200%201%209/E&TC/", text: "E&TC" },
      { href: "/Papers/Maths%20III.pdf", text: "Maths III.pdf" },
    ])
  })

  it("joins nested text and closes unclosed links", () => {
    expect(parseLinks('<a href="/a/">one <b>two</b><a href="/b/">three<a name="x">four')).toEqual([
      { href: "/a/", text: "one two" },
      { href: "/b/", text: "three" },
      { href: undefined, text: "four" },
    ])
  })
})
