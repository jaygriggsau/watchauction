#!/usr/bin/env python3
"""Regenerate the storefront catalogue from data/CITIZEN.xml.

Produces:
  data/products.json   — normalised product records
  assets/products.js   — the same data assigned to window.PRODUCTS

Usage:  python3 build.py
"""
import json
import os
import re
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.abspath(__file__))
XML = os.path.join(ROOT, "data", "CITIZEN.xml")


def collection_for(raw_name, ref):
    text = (raw_name + " " + ref).upper()
    if any(k in text for k in ("PROMASTER", "DIVER", "NAVIHAWK", "AVIATION")) or \
            ref.startswith(("BN", "BJ", "AW00")) or ref.startswith("CA466"):
        coll = "Promaster"
    else:
        coll = "Classic"
    if "TITANIUM" in text:
        coll = "Super Titanium"
    if coll == "Classic" and ref.startswith(("AT", "AW", "BM", "CA")):
        coll = "Eco-Drive"
    if coll == "Classic" and "CHRONO" in text:
        coll = "Chronograph"
    if "MARINE" in text:
        coll = "Marine"
    return coll


def parse():
    root = ET.parse(XML).getroot()
    items = []
    for it in root.findall("item"):
        d = {c.tag: (c.text or "").strip() for c in it}
        price = None
        if d.get("discount"):
            price = round(float(d["discount"].replace(".", "").replace(",", ".")), 2)
        raw = d.get("name", "")
        model = re.sub(r"^CITIZEN\s+(WATCHES\s+)?MOD\.?\s*", "", raw, flags=re.I).strip()
        ref = d.get("reference", "")
        generic = model.upper() == ref.upper()
        items.append({
            "id": d.get("id", ""),
            "reference": ref,
            "model": ("Classic " + ref) if generic else model.title(),
            "rawModel": model,
            "collection": collection_for(raw, ref),
            "stock": int(d["stock"]) if d.get("stock") else 0,
            "price": price,
        })
    return items


def main():
    items = parse()
    with open(os.path.join(ROOT, "data", "products.json"), "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=0)
    with open(os.path.join(ROOT, "assets", "products.js"), "w", encoding="utf-8") as f:
        f.write("// Auto-generated from CITIZEN.xml — do not edit by hand.\n")
        f.write("window.PRODUCTS = " + json.dumps(items, ensure_ascii=False) + ";\n")
    print("Wrote %d products." % len(items))


if __name__ == "__main__":
    main()
