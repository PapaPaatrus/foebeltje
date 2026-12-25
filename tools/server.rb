# Kleine lokale server, zonder cache zodat je wijzigingen meteen ziet
require 'webrick'
port = (ARGV[0] || 4321).to_i
s = WEBrick::HTTPServer.new(Port: port, BindAddress: '127.0.0.1', AccessLog: [], Logger: WEBrick::Log.new(File::NULL))
site = File.expand_path('../site', __dir__)
s.mount_proc('/') do |q, r|
  r['Cache-Control'] = 'no-store'
  q.instance_variable_get(:@header).delete('if-modified-since')
  WEBrick::HTTPServlet::FileHandler.get_instance(s, site).service(q, r)
end
WEBrick::HTTPUtils::DefaultMimeTypes['svg'] ||= 'image/svg+xml'
s.config[:MimeTypes] = WEBrick::HTTPUtils::DefaultMimeTypes
trap('INT') { s.shutdown }
puts "De site draait op http://localhost:#{port}"
s.start
