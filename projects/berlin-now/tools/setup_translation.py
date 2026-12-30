"""Install optional offline German to English and Korean translation."""

import argparse
import hashlib
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.request import urlopen

CACHE = Path.home() / ("Library/Caches" if sys.platform == "darwin" else ".cache")
ROOT = CACHE / "BerlinNow" / "translation-v2"
MODEL = ROOT / "model"
REVISION = "6c541cd9ceb0f6ae60efb2c29fb597a498203db1"
BASE = "https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF/resolve/" + REVISION + "/"
FILES = {
    "Hy-MT2-1.8B-Q4_K_M.gguf": "dc5f44fcf1fa496ee7ad725982c0c8c553a4de00259b53af84c4b89fb0c06699",
}
PACKAGES = ["llama-cpp-python==0.3.38"]


def verified(path: Path, expected: str) -> bool:
    """Check all model data before the first inference."""
    if not path.is_file():
        return False
    checksum = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            checksum.update(block)
    return checksum.hexdigest() == expected


def install(source: Path | None = None) -> None:
    """Keep weights and interpreter outside both the checkout and the package."""
    print("Berlin Now / Hy-MT2 1.8B Q4_K_M (Apache 2.0)")
    print("https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF", flush=True)
    MODEL.mkdir(mode=0o700, parents=True, exist_ok=True)
    venv = ROOT / "runtime"
    interpreter = venv / "bin/python"
    if not interpreter.exists():
        subprocess.run([sys.executable, "-m", "venv", str(venv)], check=True)
    cmd = [str(interpreter), "-m", "pip", "install", "--disable-pip-version-check"]
    env = dict(os.environ, CMAKE_BUILD_PARALLEL_LEVEL="2")
    if sys.platform == "darwin" and os.uname().machine == "arm64":
        env["CMAKE_ARGS"] = "-DGGML_METAL=on"
    subprocess.run(cmd + PACKAGES, check=True, env=env)
    for name, expected in FILES.items():
        dest = MODEL / name
        if verified(dest, expected):
            continue
        print("Verifying " + name, flush=True)
        with tempfile.TemporaryDirectory(dir=ROOT) as folder:
            temp = Path(folder) / name
            with ((source / name).open("rb") if source else urlopen(BASE + name, timeout=90)) as stream:
                with temp.open("wb") as target:
                    for block in iter(lambda: stream.read(1024 * 1024), b""):
                        if target.tell() + len(block) > 1_134_000_000:
                            raise ValueError("Oversized model file")
                        target.write(block)
            if not verified(temp, expected):
                raise ValueError("Invalid checksum for " + name)
            os.replace(temp, dest)
    subprocess.run([str(interpreter), "-I", "-B", "-c", "import llama_cpp"], check=True)
    (ROOT / "ready").write_text(REVISION, encoding="ascii")
    print("Local translation installed. Restart Berlin Now to use it.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="Local folder containing the pinned GGUF file")
    args = parser.parse_args()
    install(args.source)
