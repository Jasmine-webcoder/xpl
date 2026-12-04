#!/bin/bash
# Run each test; print one summary line per test: name pass fail crashed
cd "$(dirname "$0")"
out_file=${OUT:-reg.txt}; : > "$out_file"
for t in "$@"; do
  out=$(timeout ${TMO:-150} node $t.js 2>&1); rc=$?
  p=$(echo "$out" | grep -c '^PASS'); f=$(echo "$out" | grep -c '^FAIL')
  crash=$(echo "$out" | grep -qE 'TimeoutError|Error:|exceeded' && echo crash || echo ok)
  echo "$t pass=$p fail=$f rc=$rc $crash" >> "$out_file"
  echo "$out" | grep -E '^FAIL' | head -6 | sed 's/^/    /' >> "$out_file"
done
echo DONE >> "$out_file"
