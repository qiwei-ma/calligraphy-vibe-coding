"""Split, verify or restore the byte-exact 97-page source PDF of 雁塔圣教序."""

import argparse
import base64
import hashlib
import os
from pathlib import Path
import tempfile


LIBRARY = Path(__file__).resolve().parents[2] / "馆藏图档" / "原始档"
PARTS_DIR = LIBRARY / "雁塔圣教序_原件分段"
SIZES = (56623104, 52380675)
EXPECTED = "8857bf8f7dde9e6e93651d11dadf9de06ae602cc7f0b1afffa439a85f5363aca"
BLOCK_SIZE = 384 * 1024
PREFIX = b'museumPdfBlock("'
SUFFIX = b'");'


def check_digest(digest):
    if digest.hexdigest() != EXPECTED:
        raise ValueError("SHA-256 校验失败")


def split(source):
    # Validate the source before replacing either tracked part.
    digest = hashlib.sha256()
    with source.open("rb") as src:
        for block in iter(lambda: src.read(BLOCK_SIZE), b""):
            digest.update(block)
        check_digest(digest)
        src.seek(0)
        PARTS_DIR.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=PARTS_DIR) as tmp:
            for index, size in enumerate(SIZES, 1):
                remaining = size
                with (Path(tmp) / f"{index:02}.js").open("wb") as out:
                    while remaining:
                        block = src.read(min(BLOCK_SIZE, remaining))
                        if not block:
                            raise ValueError("原件字节数不足")
                        out.write(PREFIX + base64.b64encode(block) + SUFFIX + b"\n")
                        remaining -= len(block)
            for name in ("01.js", "02.js"):
                os.replace(Path(tmp) / name, PARTS_DIR / name)


def decode(output=None):
    digest = hashlib.sha256()
    for index, expected_size in enumerate(SIZES, 1):
        size = 0
        with (PARTS_DIR / f"{index:02}.js").open("rb") as part:
            for line in part:
                line = line.rstrip(b"\r\n")
                if not line.startswith(PREFIX) or not line.endswith(SUFFIX):
                    raise ValueError(f"第 {index} 段格式错误")
                raw = base64.b64decode(line[len(PREFIX):-len(SUFFIX)], validate=True)
                digest.update(raw)
                size += len(raw)
                if output is not None:
                    output.write(raw)
        if size != expected_size:
            raise ValueError(f"第 {index} 段字节数不符")
    check_digest(digest)


def restore(target):
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        restored = Path(tmp) / "verified.pdf"
        with restored.open("wb") as out:
            decode(out)
        os.replace(restored, target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    actions.add_parser("verify", help="Verify the reconstructed PDF hash without writing a file")
    actions.add_parser("split", help="Regenerate the two scripts from the source PDF").add_argument("source", type=Path)
    actions.add_parser("restore", help="Save the verified PDF").add_argument("target", type=Path)
    args = parser.parse_args()
    if args.action == "split":
        split(args.source)
    elif args.action == "restore":
        restore(args.target)
    else:
        decode()
    print(f"{sum(SIZES):,} bytes · SHA-256 {EXPECTED}")
