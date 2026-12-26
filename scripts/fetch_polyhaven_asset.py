#!/usr/bin/env python3
"""Download one small CC0 Poly Haven glTF model for the offline Android build."""
from pathlib import Path
from urllib.request import Request, urlopen
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "www" / "assets" / "polyhaven"
ASSET = "modular_fort_01"
API = f"https://api.polyhaven.com/files/{ASSET}"
UA = "DaftarApp/21.0 (https://github.com/SadraRmzp/daftar-apk; mobile 3D city)"

def get(url: str) -> bytes:
    req = Request(url, headers={"User-Agent": UA})
    with urlopen(req, timeout=45) as response:
        return response.read()

def main() -> int:
    try:
        data = json.loads(get(API))
        model = data["gltf"]["1k"]["gltf"]
        OUT.mkdir(parents=True, exist_ok=True)
        main_name = model["url"].split("/")[-1].split("?")[0] or f"{ASSET}.gltf"
        (OUT / main_name).write_bytes(get(model["url"]))
        for relative, item in model.get("include", {}).items():
            target = OUT / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(get(item["url"]))
        (OUT / "CREDITS.txt").write_text(
            "Modular Fort 01 by Rico Cilliers — Poly Haven.\n"
            "CC0 1.0 Universal; https://polyhaven.com/a/modular_fort_01\n"
            "Downloaded at build time from the Poly Haven API.\n",
            encoding="utf-8",
        )
        print(f"Downloaded {ASSET} and {len(model.get('include', {}))} dependencies to {OUT}")
        return 0
    except Exception as exc:
        print(f"Optional Poly Haven model unavailable; procedural fort fallback remains active: {exc}")
        return 0

if __name__ == "__main__":
    sys.exit(main())
