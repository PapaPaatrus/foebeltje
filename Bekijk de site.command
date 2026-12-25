#!/bin/zsh
cd "${0:A:h}"
(sleep 1; open "http://localhost:4321") &
exec /usr/bin/ruby tools/server.rb 4321
