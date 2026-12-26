#!/bin/sh
# Top-level names used twice: all files share one scope, so each must be unique. Prints nothing when all is well.
cat "$(dirname "$0")"/../source/js/*.js | grep -oE '^(const|let|function\*?|class) +[A-Za-z_$0-9]+' | awk '{print $2}' | sort | uniq -d
