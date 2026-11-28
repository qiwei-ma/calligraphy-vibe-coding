#!/bin/zsh
set -eu
cd -- "${0:A:h}"

address=""
for interface in en0 en1 en2; do
  address="$(ipconfig getifaddr "$interface" 2>/dev/null || true)"
  if [[ -z "$address" ]]; then
    address="$(ifconfig "$interface" 2>/dev/null | awk '$1 == "inet" && $2 !~ /^169[.]254[.]/ {print $2; exit}')"
  fi
  [[ -z "$address" ]] || break
done

python3 - "${address:-127.0.0.1}" <<'PY'
from errno import EADDRINUSE
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

address = sys.argv[1]
handler = partial(SimpleHTTPRequestHandler, directory=Path.cwd() / "dist")
try:
    server = ThreadingHTTPServer((address, 8765), handler)
except OSError as error:
    if error.errno != EADDRINUSE:
        raise
    server = ThreadingHTTPServer((address, 0), handler)

with server:
    port = server.server_port
    print("\n苏轼的撤销键 · 手机预览", flush=True)
    if address == "127.0.0.1":
        print("目前只检测到本机地址。让 Mac 和手机连上同一 Wi-Fi 后重新运行。", flush=True)
    else:
        print("让手机和 Mac 连上同一 Wi-Fi，在手机 Safari 或 Chrome 打开：", flush=True)
    print(f"\n    http://{address}:{port}/\n", flush=True)
    print("录屏期间保持此窗口开启。按 Control + C 结束。\n", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
PY
