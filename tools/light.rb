# encoding: utf-8
# Maakt de lichte beelden waarmee de site snel laadt: een zuinige .avif naast elke .jpg, en het vel voor in de jongen.
# Slaat over wat er al is. Draait vanzelf mee als je nieuw werk toevoegt.
require 'json'
Encoding.default_external = 'UTF-8'
ROOT = File.expand_path('..', __dir__) unless defined?(ROOT)
site = ENV['SITE'] || "#{ROOT}/site"
works = JSON.parse(File.read("#{site}/content/works.json")).reject { |w| w['hidden'] }
todo = Queue.new
works.flat_map { |w| w['images'] }.each do |im|
  [['', 50], ['-s', 50]].each do |end_, q|
    from = "#{site}/#{im['src']}#{end_}.jpg"; to = "#{site}/#{im['src']}#{end_}.avif"
    todo << [from, to, q] unless File.exist?(to) && File.mtime(to) >= File.mtime(from)
  end
end
bad = Queue.new
4.times.map { Thread.new { while (j = (todo.pop(true) rescue nil))
  system('sips', '-s', 'format', 'avif', '-s', 'formatOptions', j[2].to_s, j[0], '--out', j[1], out: File::NULL, err: File::NULL)
  bad << j[0] unless File.size?(j[1])
end } }.each(&:join)
abort "Lukte niet: #{bad.size.times.map { bad.pop }.join(', ')}" unless bad.empty?
mine = works.reject { |w| w['kind'] == 'photo' }.sort_by { |w| -(w['color'] || [0, 0])[1] }
wall = 9.times.flat_map { |k| mine.map { |w| w['images'][k] } }.compact.first(54).map { |im| "#{site}/#{im['src']}-s.jpg" }
system('osascript', '-l', 'JavaScript', "#{ROOT}/tools/wall.js", "#{site}/art/wall.jpg", *wall) or abort 'Het vel voor de jongen lukte niet.'
