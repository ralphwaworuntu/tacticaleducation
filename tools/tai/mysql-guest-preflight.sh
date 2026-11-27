#!/bin/sh
# Run inside the dedicated guest before first installation. No daemon or DB client is invoked.
set -eu
fail() { printf '%s\n' "$1" >&2; exit 1; }
test "$(uname -m)" = x86_64 || fail E_GUEST_ARCH
case "$(uname -r)" in *[Ww][Ss][Ll]2*) ;; *) fail E_GUEST_KERNEL ;; esac
test "${WSL_DISTRO_NAME:-}" = TacticalAI-Ubuntu-24.04 || fail E_GUEST_NAME
grep -qx 'ID=ubuntu' /usr/lib/os-release || fail E_GUEST_OS
grep -qx 'VERSION_ID="24.04"' /usr/lib/os-release || fail E_GUEST_VERSION
test "$(cat /proc/1/comm)" = systemd || fail E_GUEST_SYSTEMD
parent=/var/lib/tactical-ai
# Probe case behaviour on the intended parent, once the operator has created it.
test -d "$parent" && test "$(realpath -e "$parent")" = "$parent" || fail E_GUEST_DATA_PARENT
test "$(findmnt -n -o FSTYPE -T "$parent")" = ext4 || fail E_GUEST_DATA_FS
for path in "$parent/mysql" /var/lib/mysql /run/tai-mysql/mysql.sock /run/mysqld/mysqld.sock; do
    if test -e "$path" || test -L "$path"; then fail E_EXISTING_INSTANCE_REVIEW; fi
done
probe=$(mktemp -d "$parent/.tai-case-XXXXXXXX")
trap 'rm -f -- "$probe/TaiProbe" "$probe/taiprobe"; rmdir -- "$probe"' EXIT
printf A > "$probe/TaiProbe"
printf B > "$probe/taiprobe"
test "$(cat "$probe/TaiProbe")" = A && test "$(cat "$probe/taiprobe")" = B || fail E_CASE_COLLISION
test "$(stat -c %i "$probe/TaiProbe")" != "$(stat -c %i "$probe/taiprobe")" || fail E_CASE_INODE
listeners=$(ss -H -lnt)
if printf '%s\n' "$listeners" | awk '$4 ~ /:(3306|33060|3316)$/ {found=1} END {exit !found}'; then fail E_DB_PORT_IN_USE; fi
for unit in mysql.service mariadb.service tai-mysql.service; do
    rc=0
    state=$(systemctl show "$unit" -p LoadState --value) || rc=$?
    case "$rc" in 0|4) ;; *) fail E_SYSTEMD_INSPECTION ;; esac
    test "$state" = not-found || fail E_EXISTING_UNIT_REVIEW
done
for comm in /proc/[0-9]*/comm; do
    name=$(cat "$comm" 2>/dev/null) || continue
    case "$name" in mysqld|mariadbd) fail E_DB_PROCESS ;; esac
done
printf '%s\n' 'Guest preflight passed. Windows port, forwarding and identity gates are separate.'
