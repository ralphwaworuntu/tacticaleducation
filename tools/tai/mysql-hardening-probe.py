"""Exercise a transient, synthetic service in the dedicated guest. No database access."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def probe():
    root = Path(os.environ["RUNTIME_DIRECTORY"])
    assert os.getuid() != 0 and os.umask(0o077) == 0o077
    status = dict(line.split(":", 1) for line in Path("/proc/self/status").read_text().splitlines() if ":" in line)
    assert status["NoNewPrivs"].strip() == "1"
    assert int(status["CapBnd"], 16) == 0
    (root / "writable").touch()
    assert os.statvfs("/usr").f_flag & os.ST_RDONLY
    assert not Path(sys.argv[2]).exists()  # PrivateTmp hides the parent's marker.
    try:
        Path(sys.argv[3]).stat()
    except (FileNotFoundError, PermissionError):
        pass
    else:
        raise AssertionError("Unexpected home marker access")
    assert not Path("/dev/sda").exists() and Path("/dev/null").is_char_device()
    assert not any(p.is_block_device() for p in Path("/dev").iterdir())
    import socket
    for family in (socket.AF_UNIX, socket.AF_INET, socket.AF_NETLINK):
        with socket.socket(family, socket.SOCK_DGRAM):
            pass
    try:
        socket.socket(socket.AF_INET6, socket.SOCK_DGRAM)
    except OSError as error:
        import errno
        assert error.errno in (errno.EAFNOSUPPORT, errno.EPERM)
    else:
        raise AssertionError("Unexpected AF_INET6 access")
    print("Synthetic service controls passed")


def launch():
    if os.environ.get("WSL_DISTRO_NAME") != "TacticalAI-Ubuntu-24.04" or os.getuid() != 0:
        raise SystemExit("Run as the operator in the dedicated guest")
    with tempfile.TemporaryDirectory(dir="/run") as stage, tempfile.NamedTemporaryFile(dir="/tmp") as tmp, tempfile.NamedTemporaryFile(dir="/home") as home:
        script = Path(stage) / "probe.py"
        script.write_bytes(Path(__file__).read_bytes())
        os.chmod(stage, 0o755)
        os.chmod(script, 0o644)
        name = "tai-probe-" + Path(stage).name
        properties = ["DynamicUser=yes", "NoNewPrivileges=yes", "ProtectSystem=strict", "ProtectHome=yes",
                      "PrivateTmp=yes", "PrivateDevices=yes", "CapabilityBoundingSet=", "UMask=0077",
                      "RestrictAddressFamilies=AF_UNIX AF_INET AF_NETLINK", "RuntimeDirectory=" + name,
                      "ReadWritePaths=/run/" + name]
        subprocess.run(["systemd-run", "--wait", "--pipe", "--collect", "--unit=" + name,
                        *["--property=" + prop for prop in properties], "/usr/bin/python3", str(script),
                        "child", tmp.name, home.name], check=True)


if __name__ == "__main__":
    if sys.flags.optimize:
        raise SystemExit("Assertions must be enabled")
    if sys.argv[1:2] == ["child"]:
        probe()
    else:
        launch()
