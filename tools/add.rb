# Zet alles uit "nieuw werk" op de site.
#   Los beeld:            Titel_2026.jpg
#   Reeks (map):          Titel_2026/  met daarin de beelden, op volgorde van naam
#   Soort erbij (mag):    Titel_2026_painting.jpg
#   Tekst erbij (mag):    een .txt in de map
#   Rap erbij (mag):      een .mp3 in de map
require 'json'; require 'fileutils'; require 'open3'
ROOT = File.expand_path('..', __dir__)
INBOX = ENV['INBOX'] || "#{ROOT}/nieuw werk"; SITE = ENV['SITE'] || "#{ROOT}/site"
DATA = "#{SITE}/content/works.json"
IMG = /\.(jpe?g|png|heic|tiff?|webp)\z/i
works = JSON.parse(File.read(DATA)); added = []
items = Dir.children(INBOX).reject { |n| n.start_with?('.') || n == 'verwerkt' }.sort
items.each do |name|
  path = "#{INBOX}/#{name}"; dir = File.directory?(path)
  next puts("Overgeslagen (geen beeld): #{name}") unless dir || name =~ IMG
  files = dir ? Dir.children(path).reject { |n| n.start_with?('.') }.sort.map { |n| "#{path}/#{n}" } : [path]
  pics = files.grep(IMG)
  next puts("Overgeslagen (geen beelden in de map): #{name}") if pics.empty?
  parts = (dir ? name : File.basename(name, '.*')).split('_')
  kind = parts.size > 1 && parts.last =~ /\A[a-z]+\z/ && JSON.parse(File.read("#{SITE}/content/site.json"))['kinds'].key?(parts.last) ? parts.pop : 'drawing'
  year = parts.last =~ /\A(19|20)\d\d\z/ ? parts.pop : Time.now.year.to_s
  title = parts.join(' ').strip; title = 'Untitled' if title.empty?
  base = "#{title} #{year}".unicode_normalize(:nfd).gsub(/\p{Mn}/, '').downcase.gsub(/[^a-z0-9]+/, '-').gsub(/\A-|-\z/, '')
  slug = base; n = 1
  slug = "#{base}-#{n += 1}" while works.any? { |w| w['slug'] == slug } || Dir.exist?("#{SITE}/art/#{slug}")
  FileUtils.mkdir_p("#{SITE}/art/#{slug}")
  images = pics.each_with_index.map do |f, i|
    o, e, st = Open3.capture3('osascript', '-l', 'JavaScript', "#{ROOT}/tools/convert.js", f, "#{SITE}/art/#{slug}/#{i + 1}")
    unless st.success?
      puts "Kan dit beeld niet lezen: #{File.basename(f)}"; next
    end
    w, h = o.split.map(&:to_i)
    { 'src' => "art/#{slug}/#{i + 1}", 'w' => w, 'h' => h }
  end.compact
  next FileUtils.rm_rf("#{SITE}/art/#{slug}") if images.empty?
  work = { 'slug' => slug, 'title' => title, 'year' => year, 'kind' => kind, 'text' => '', 'images' => images }
  o, = Open3.capture2('osascript', '-l', 'JavaScript', "#{ROOT}/tools/color.js", "#{SITE}/#{images[0]['src']}-s.jpg")
  work['color'] = o.split.map(&:to_i) if o.split.size == 3
  if (t = files.find { |f| f =~ /\.txt\z/i }) then work['text'] = File.read(t, encoding: 'bom|utf-8').strip end
  if (m = files.find { |f| f =~ /\.mp3\z/i })
    FileUtils.cp(m, "#{SITE}/art/#{slug}/audio.mp3"); work['audio'] = "art/#{slug}/audio.mp3"
  end
  added << [work, path]
end
abort 'Niets nieuws gevonden in "nieuw werk".' if added.empty?
FileUtils.cp(DATA, "#{DATA}.vorige")
File.write(DATA, "[\n" + (added.map(&:first) + works).map { |w| '  ' + JSON.generate(w) }.join(",\n") + "\n]\n")
FileUtils.mkdir_p("#{INBOX}/verwerkt")
added.each do |w, path|
  to = "#{INBOX}/verwerkt/#{File.basename(path)}"
  to = "#{INBOX}/verwerkt/#{Time.now.to_i}-#{File.basename(path)}" if File.exist?(to)
  FileUtils.mv(path, to)
  puts "Toegevoegd: #{w['title']} (#{w['year']}, #{w['kind']}, #{w['images'].size} beeld)"
end

load "#{ROOT}/tools/light.rb"
