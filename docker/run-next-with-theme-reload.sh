#!/bin/sh

set -eu

marker="${SHOCOTTE_THEME_RELOAD_MARKER:-/app/.shocotte-theme-reload}"
interval="${SHOCOTTE_THEME_RELOAD_INTERVAL_SECONDS:-1}"
web_pid=''
sleep_pid=''

marker_state() {
    if [ -e "$marker" ]; then
        stat -c '%Y:%s' "$marker"
        return
    fi

    printf '%s\n' 'missing'
}

start_web() {
    build_id="$(cat /app/.next/BUILD_ID 2>/dev/null || printf '%s' 'unknown')"
    printf 'Starting Next.js (build %s)\n' "$build_id"
    /app/node_modules/.bin/next start -p 3000 &
    web_pid=$!
}

stop_web() {
    if [ -n "$web_pid" ] && kill -0 "$web_pid" 2>/dev/null; then
        kill -TERM "$web_pid"
        wait "$web_pid" || true
    fi

    web_pid=''
}

shutdown() {
    if [ -n "$sleep_pid" ] && kill -0 "$sleep_pid" 2>/dev/null; then
        kill "$sleep_pid" 2>/dev/null || true
    fi

    stop_web
    exit 0
}

trap shutdown INT TERM

last_marker_state="$(marker_state)"
start_web

while kill -0 "$web_pid" 2>/dev/null; do
    sleep "$interval" &
    sleep_pid=$!
    wait "$sleep_pid" || true
    sleep_pid=''

    current_marker_state="$(marker_state)"
    if [ "$current_marker_state" != "$last_marker_state" ]; then
        printf '%s\n' 'Theme build marker changed; restarting Next.js'
        last_marker_state="$current_marker_state"
        stop_web
        start_web
    fi
done

wait "$web_pid"
