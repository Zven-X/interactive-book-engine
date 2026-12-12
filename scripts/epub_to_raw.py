#!/usr/bin/env python3
"""Generic EPUB -> books/<slug>/raw.json (stdlib only).

Usage: python3 scripts/epub_to_raw.py <book.epub> <slug>

Walks the EPUB spine in reading order, extracts paragraphs from each XHTML
document and uses the first heading as the chapter title. Output matches the
engine's RawEpubData shape:
  { bookTitle, author, preface?, postscript?, chapters: {id: {id,title,paragraphs,charCount}} }
Front/back matter is detected by title keywords; everything else is a chapter
(ids c01, c02, ... in reading order). Review the result by hand: merge/split
chapters and fix titles before running the curation step (docs/PIPELINE.md).
"""
from __future__ import annotations

import json
import posixpath
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {
    "c": "urn:oasis:names:tc:opendocument:xmlns:container",
    "o": "http://www.idpf.org/2007/opf",
    "dc": "http://purl.org/dc/elements/1.1/",
}
PREFACE_KW = ("序", "前言", "引言", "导读", "preface", "foreword", "introduction")
POSTSCRIPT_KW = ("后记", "跋", "afterword", "postscript", "epilogue")
SKIP_KW = ("版权", "copyright", "目录", "contents", "cover", "封面", "出版说明")


def local(tag: str) -> str:
    return tag.split("}")[-1].lower()


def text_of(el: ET.Element) -> str:
    return "".join(el.itertext()).replace("\u3000", " ").strip()


def parse_doc(raw: bytes):
    # Strip DOCTYPE/entities that trip ElementTree
    raw = re.sub(rb"<!DOCTYPE[^>]*>", b"", raw)
    root = ET.fromstring(raw)
    title, paras = "", []
    for el in root.iter():
        t = local(el.tag)
        if t in ("h1", "h2", "h3") and not title:
            title = re.sub(r"\s+", " ", text_of(el))
        elif t == "p":
            s = re.sub(r"\s+", " ", text_of(el))
            if s:
                paras.append(s)
    return title, paras


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    epub, slug = Path(sys.argv[1]), sys.argv[2]
    out = Path(__file__).resolve().parent.parent / "books" / slug / "raw.json"
    z = zipfile.ZipFile(epub)
    opf_path = ET.fromstring(z.read("META-INF/container.xml")).find(".//c:rootfile", NS).attrib["full-path"]
    opf = ET.fromstring(z.read(opf_path))
    base = posixpath.dirname(opf_path)
    manifest = {i.attrib["id"]: i.attrib["href"] for i in opf.findall(".//o:manifest/o:item", NS)}
    book_title = (opf.findtext(".//dc:title", default="", namespaces=NS) or epub.stem).strip()
    author = (opf.findtext(".//dc:creator", default="", namespaces=NS) or "").strip()

    result = {"bookTitle": book_title, "author": author, "chapters": {}}
    n = 0
    for ref in opf.findall(".//o:spine/o:itemref", NS):
        href = manifest.get(ref.attrib["idref"])
        if not href:
            continue
        try:
            title, paras = parse_doc(z.read(posixpath.normpath(posixpath.join(base, href))))
        except (KeyError, ET.ParseError):
            continue
        chars = sum(len(p) for p in paras)
        if chars < 200 or any(k in title.lower() for k in SKIP_KW):
            continue
        low = title.lower()
        entry = {"title": title or href, "paragraphs": paras, "charCount": chars}
        if "preface" not in result and any(k in low for k in PREFACE_KW) and chars < 8000:
            result["preface"] = {"id": "preface", **entry}
        elif any(k in low for k in POSTSCRIPT_KW) and chars < 12000:
            result["postscript"] = {"id": "postscript", **entry}
        else:
            n += 1
            cid = f"c{n:02d}"
            result["chapters"][cid] = {"id": cid, **entry}

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    total = sum(c["charCount"] for c in result["chapters"].values())
    print(f"{book_title} / {author}: {len(result['chapters'])} chapters, {total} chars -> {out}")


if __name__ == "__main__":
    main()
