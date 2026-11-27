"""Read-only acceptance checks on the running rehearsal MySQL service."""
import grp
import os
from pathlib import Path
import pwd
import stat
import subprocess


def output(*args):
    return subprocess.check_output(args, text=True).strip()


def check(name, actual, expected):
    print(f"{name}: {actual}", flush=True)
    if actual != expected:
        raise RuntimeError(f"Failed: {name}")


def inspect():
    unit = "tai-mysql.service"
    if os.environ.get("WSL_DISTRO_NAME") != "TacticalAI-Ubuntu-24.04":
        raise RuntimeError("Unexpected guest")
    pid = int(output("systemctl", "show", unit, "-p", "MainPID", "--value"))
    if pid <= 1:
        raise RuntimeError("No service process")
    proc = Path(f"/proc/{pid}")
    print(f"PID: {pid}")
    check("executable", os.readlink(proc / "exe"), "/usr/sbin/mysqld")
    fields = dict(line.split(":", 1) for line in (proc / "status").read_text().splitlines() if ":" in line)
    uid, gid = pwd.getpwnam("mysql").pw_uid, grp.getgrnam("mysql").gr_gid
    check("UID", fields["Uid"].split(), [str(uid)] * 4)
    check("GID", fields["Gid"].split(), [str(gid)] * 4)
    for key, value in {"NoNewPrivs": "1", "Umask": "0077", "Seccomp": "2"}.items():
        check(key, fields[key].strip(), value)
    for key in ("CapEff", "CapBnd", "CapPrm", "CapInh", "CapAmb"):
        check(key, int(fields[key], 16), 0)
    check("syscall filter", output("systemctl", "show", unit, "-p", "SystemCallFilter", "--value"), "~umask:EPERM")

    mounts = {}
    for line in (proc / "mountinfo").read_text().splitlines():
        entry = line.split(" - ", 1)[0].split()
        mounts[entry[4]] = entry[5].split(",")
    root = proc / "root"
    check("ProtectSystem strict", "ro" in mounts["/"], True)
    for path in ("home", "root", "run/user"):
        check(f"ProtectHome /{path}", (stat.S_IMODE((root / path).stat().st_mode), "ro" in mounts["/" + path]), (0, True))
    for path in ("tmp", "var/tmp", "dev"):
        check(f"private /{path}", os.path.samefile(root / path, "/" + path), False)
    check("visible block devices", any(p.is_block_device() for p in (root / "dev").iterdir()), False)
    for path in ("/var/lib/tactical-ai/mysql", "/var/lib/tactical-ai/tmp", "/var/log/tai-mysql", "/run/tai-mysql"):
        check(f"writable {path}", "rw" in mounts[path], True)
        meta = (root / path.lstrip("/")).stat()
        check(f"owner/mode {path}", (meta.st_uid, meta.st_gid, stat.S_IMODE(meta.st_mode)), (uid, gid, 0o700))
    listeners = [line.split()[3] for line in output("ss", "-H", "-lntp").splitlines() if f"pid={pid}," in line]
    check("TCP listeners", listeners, ["127.0.0.1:3316"])
    check("stable MainPID", int(output("systemctl", "show", unit, "-p", "MainPID", "--value")), pid)


if __name__ == "__main__":
    inspect()
