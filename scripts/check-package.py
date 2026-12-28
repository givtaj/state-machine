"""Build a private candidate and exercise the archive offline, outside the checkout."""

from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = "givtaj-state-machine"
MSRV = "1.85.0"
BACKEND = Path("backends/sqlite")
BACKEND_FILES = ("Cargo.toml", "src/lib.rs", "src/tests.rs")
PAYLOAD = {
    "LICENSE-MIT", "README.crate.md", "src/lib.rs", "tests/job.rs",
    "examples/job/main.rs", "examples/job/model.rs",
}
GENERATED = {"Cargo.lock", "Cargo.toml", "Cargo.toml.orig", ".cargo_vcs_info.json"}


def run(cwd, env, *args):
    result = subprocess.run(args, cwd=cwd, env=env, text=True, stdout=subprocess.PIPE)
    if result.returncode:
        print(result.stdout)
        result.check_returncode()
    return result.stdout.strip()


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def unpack(archive, sdk, inputs):
    # Only materialize the reviewed files. Check Cargo's original manifest too.
    with tarfile.open(archive, "r:gz") as crate:
        members = crate.getmembers()
        expected = {f"{sdk.name}/{name}" for name in PAYLOAD | GENERATED}
        if len(members) != len(expected) or {m.name for m in members} != expected:
            raise SystemExit(f"Unexpected crate contents: {crate.getnames()}")
        for member in members:
            if not member.isfile():
                raise SystemExit(f"Unexpected archive entry: {member.name}")
            path = sdk.parent / member.name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(crate.extractfile(member).read())
    for name in PAYLOAD | {"Cargo.toml"}:
        path = sdk / ("Cargo.toml.orig" if name == "Cargo.toml" else name)
        if digest(path) != inputs[name]:
            raise SystemExit(f"Packaged file differs from source: {name}")


def exercise(work, sdk, tool, version):
    env = dict(os.environ, PATH=str(tool) + os.pathsep + os.environ["PATH"],
               CARGO_HOME=str(work / "cargo"), CARGO_TARGET_DIR=str(work / "target"),
               CARGO_NET_OFFLINE="true")
    rustc = run(work, env, "rustc", "-vV")
    if version and not rustc.startswith(f"rustc {version} "):
        raise SystemExit(f"Expected rustc {version}, got {rustc}")
    print(f"Testing {rustc.splitlines()[0]}", flush=True)
    metadata = json.loads(run(sdk, env, "cargo", "metadata", "--locked", "--format-version=1"))
    package, = metadata["packages"]
    if (package["name"] != PACKAGE or package["rust_version"] != MSRV.rsplit(".", 1)[0]
            or package["dependencies"] or package["publish"] != [] or package["license"] != "MIT"):
        raise SystemExit("Unexpected SDK package metadata")
    tests = run(sdk, env, "cargo", "test", "--locked")
    env["RUSTDOCFLAGS"] = "-D warnings -D missing-docs"
    run(sdk, env, "cargo", "doc", "--locked", "--no-deps")
    demo = run(sdk, env, "cargo", "run", "--locked", "--example", "job")
    if not demo.endswith("Rejected InvalidTransition, still Completed"):
        raise SystemExit(f"Unexpected example output: {demo}")

    # Use the actual README code with Cargo's default dependency/import names.
    run(work, env, "cargo", "new", "--vcs", "none", "consumer")
    app = work / "consumer"
    run(app, env, "cargo", "add", "--path", str(sdk))
    code = (sdk / "README.crate.md").read_text().split("```rust\n")[1].split("```")[0]
    (app / "src/main.rs").write_text(code)
    run(app, env, "cargo", "run")
    return {"rustc": rustc, "cargo": run(work, env, "cargo", "--version"),
            "tests": tests, "rustdoc": "PASS", "job": demo, "fresh_readme_app": "PASS"}


def check(tmp):
    env = dict(os.environ, CARGO_NET_OFFLINE="true", CARGO_TARGET_DIR=str(tmp / "build"))
    files = PAYLOAD | {"Cargo.toml", "Cargo.lock", "scripts/check-package.py"}
    files.update(str(BACKEND / name) for name in BACKEND_FILES)
    inputs = {name: digest(ROOT / name) for name in sorted(files)}
    run(ROOT, env, "cargo", "package", "--locked", "--allow-dirty", "-p", PACKAGE)
    archive, = (tmp / "build/package").glob("*.crate")
    sdk = tmp / archive.stem
    unpack(archive, sdk, inputs)
    receipt = {"archive": archive.name, "sha256": digest(archive), "inputs_sha256": inputs,
               "platform": platform.platform(), "packager": run(ROOT, env, "cargo", "--version"),
               "vcs": json.loads((sdk / ".cargo_vcs_info.json").read_text())}
    for toolchain in [MSRV, "stable"]:
        work = tmp / toolchain
        work.mkdir()
        bindir = os.getenv("MSRV_BIN") if toolchain == MSRV else None
        if not bindir:
            bindir = Path(run(ROOT, env, "rustup", "which", "--toolchain", toolchain, "cargo")).parent
        receipt[toolchain] = exercise(work, sdk, bindir, None if toolchain == "stable" else toolchain)

    # Keep the backend's original ../.. dependency, pointed at the extracted SDK.
    desk = sdk / BACKEND
    for name in BACKEND_FILES:
        (desk / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / BACKEND / name, desk / name)
    shutil.copyfile(ROOT / "Cargo.lock", desk / "Cargo.lock")
    # Prune unrelated workspace packages, then freeze this consumer's resolution.
    receipt["sqlite_dependencies"] = run(desk, env, "cargo", "tree", "--prefix", "none")
    receipt["sqlite_lock_sha256"] = digest(desk / "Cargo.lock")
    receipt["sqlite"] = run(desk, env, "cargo", "test", "--locked")
    if any(digest(ROOT / name) != checksum for name, checksum in inputs.items()):
        raise SystemExit("Inputs changed during verification. Run again.")
    out = ROOT / "target/distribution" / receipt["sha256"]
    out.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(archive, out / archive.name)
    shutil.copyfile(desk / "Cargo.lock", out / "sqlite.Cargo.lock")
    receipt["verified_utc"] = datetime.now(timezone.utc).isoformat()
    (out / "verification.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(f"PASS {out / archive.name}")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as workdir:
        check(Path(workdir))
