#!/bin/zsh
cd "${0:A:h}"
export LANG=en_US.UTF-8
/usr/bin/ruby tools/add.rb
echo; echo "Klaar. Je kunt dit venster sluiten."
