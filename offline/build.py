"""Build a deterministic, self-contained Leaf Lab download from public assets."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import argparse
from zipfile import ZipFile, ZipInfo, ZIP_STORED

root = Path(__file__).resolve().parents[1]
out = root / "media" / "celery-leaf-lab.zip"
digest = out.with_suffix(".sha256")
assets = (
    "arcade/index.html", "nohumans/celery-leaf-lab.html",
    "space-grotesk-bold.ttf", "silkscreen.ttf", "leaf.svg", "bloom.svg",
    "LICENSE", "SpaceGrotesk-LICENSE.txt", "Silkscreen-LICENSE.txt",
    "NotoSansSC-LICENSE.txt",
)


def game_files():
    intro = (root / "offline/index.html").read_text(encoding="utf-8")
    intro = intro.replace("../", "").replace("Preview live costs ↗", "Preview live costs (online) ↗")
    yield "START.html", intro.encode()
    for name in assets:
        yield name, (root / name).read_bytes()


def build():
    target = BytesIO()
    # Store the small files directly for byte-identical builds across compressors.
    with ZipFile(target, "w", compression=ZIP_STORED) as archive:
        for name, content in game_files():
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, content)
    return target.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = build()
    checksum = f"{sha256(payload).hexdigest()}  {out.name}\n".encode()
    if args.check:
        if payload != out.read_bytes() or checksum != digest.read_bytes():
            raise SystemExit("Rebuild the ZIP and SHA-256 file with python3 offline/build.py.")
    else:
        out.write_bytes(payload)
        digest.write_bytes(checksum)
    print(len(payload), checksum.decode().strip())


if __name__ == "__main__":
    main()
