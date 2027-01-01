#!/bin/sh
set -eu

bin=${RERACK_BIN:-./.build/release/rerack}
RERACK_HOME=$(mktemp -d "${TMPDIR:-/tmp}/rerack-test.XXXXXXXX")
export RERACK_HOME RERACK_DEMO=1
trap 'rm -rf "$RERACK_HOME"' 0

fail() {
    echo "CLI test failed — $*" >&2
    exit 1
}

reject() {
    if "$@" >/dev/null 2>&1; then
        fail "unexpected success running $*"
    else
        status=$?
        [ "$status" -lt 126 ] || fail "abnormal exit $status running $*"
    fi
}

# Verify the isolated fixtures before invoking any desktop operation.
names=$("$bin" list --json)
case $(printf '%s' "$names" | tr -d '[:space:]') in
    '["code","review"]'|'["review","code"]') ;;
    *) fail "missing demo fixtures, stopping before desktop access" ;;
esac
apps=$("$bin" apps)
case "$apps" in *demo.Terminal*) ;; *) fail "missing simulated Terminal" ;; esac
"$bin" allow -- demo.Terminal >/dev/null
reject "$bin" allow -- --help

"$bin" demo >/dev/null
"$bin" list --json --details >/dev/null
"$bin" review --dry-run --json >/dev/null
[ ! -e "$RERACK_HOME/Demo" ] || fail "read-only commands wrote data"
(
    umask 022
    export RERACK_HOME="$RERACK_HOME/new/install"
    "$bin" save first >/dev/null
    "$bin" show first >/dev/null
    [ "$(stat -f %Lp "$RERACK_HOME")" = 700 ] || fail "demo created an unsafe live data directory"
)
reject "$bin" save incomplete --app demo.Terminal --app demo.Missing
reject "$bin" show incomplete
"$bin" save before
before=$("$bin" show before --json)
"$bin" review --dry-run >/dev/null
reject "$bin" undo
"$bin" save "After preview"
[ "$before" = "$("$bin" show "After preview" --json)" ] || fail "preview moved a window"

"$bin" restore code
"$bin" save focused --app demo.Terminal --app demo.Agent
[ "$("$bin" show focused --json)" = "$("$bin" show code --json)" ] || fail "wrong filtered placement"
"$bin" save during
[ "$before" != "$("$bin" show during --json)" ] || fail "restore had no effect"
"$bin" code
"$bin" undo --dry-run >/dev/null
"$bin" undo
"$bin" save after
[ "$before" = "$("$bin" show after --json)" ] || fail "undo lost the original layout"
reject "$bin" undo

"$bin" save
reject "$bin" save default
reject "$bin" save -- --force
reject "$bin" restore -- --help
reject "$bin" save -- ../escape
reject "$bin" save code --force
reject "$bin" delete review
"$bin" save -- undo
"$bin" restore -- undo
"$bin" restore review
"$bin" restore
"$bin" save after --force
[ "$before" = "$("$bin" show after --json)" ] || fail "default layout failed to restore"
"$bin" delete after
reject "$bin" show after
reject "$bin" save --app ../../unsafe
layouts="$RERACK_HOME/Demo/layouts"
ln -s before.json "$layouts/link.json"
reject "$bin" show link
reject "$bin" save link --force
reject "$bin" delete link
[ "$before" = "$("$bin" show before --json)" ] || fail "symlink changed its target"
ln "$layouts/before.json" "$layouts/hardlink.json"
reject "$bin" show hardlink
reject "$bin" show before
unlink "$layouts/hardlink.json"
chmod 644 "$layouts/before.json"
reject "$bin" show before
reject "$bin" restore before
chmod 600 "$layouts/before.json"
chmod 755 "$layouts"
reject "$bin" list
reject "$bin" show before
chmod 700 "$layouts"
chmod 755 "$RERACK_HOME/Demo"
reject "$bin" list
reject "$bin" show before
reject "$bin" before --dry-run
chmod 700 "$RERACK_HOME/Demo"
[ "$before" = "$("$bin" show before --json)" ] || fail "private layout should still load"
mv "$RERACK_HOME/Demo" "$RERACK_HOME/original"
ln -s original "$RERACK_HOME/Demo"
reject "$bin" list
reject "$bin" show before
reject "$bin" restore before
echo "CLI smoke tests passed"
