# Adds the LiveTimer widget extension (the timer's Live Activity) to the Xcode project, and XP Life's own
# Swift files to the app. Safe to run again: it only adds what's missing.
#   gem install xcodeproj && ruby native/ios/add-live-timer.rb
# (Run already; its result is committed in App/App.xcodeproj, so builds don't need it.)
require 'xcodeproj'

proj_path = File.join(__dir__, 'App', 'App.xcodeproj')
project = Xcodeproj::Project.open(proj_path)
app = project.targets.find { |t| t.name == 'App' } or abort 'no App target'
app_group = project.main_group['App'] or abort 'no App group'

def file_in(group, name)
  group.files.find { |f| f.path == name } || group.new_reference(name)
end

def add_source(target, ref)
  target.add_file_references([ref]) unless target.source_build_phase.files_references.include?(ref)
end

# app files
shared = file_in(app_group, 'TimerActivityAttributes.swift')
%w[TimerActivityAttributes.swift LiveTimerPlugin.swift MainViewController.swift].each do |name|
  add_source(app, file_in(app_group, name))
end

# timer alarm sounds for the "timer done" notification (made by tools/make-sounds.mjs); copied to the bundle's top level
snd_group = app_group['sounds'] || app_group.new_group('sounds', 'sounds')
Dir[File.join(__dir__, 'App', 'App', 'sounds', '*.wav')].sort.each do |path|
  ref = file_in(snd_group, File.basename(path))
  app.resources_build_phase.add_file_reference(ref, true)
end

# the extension
ext = project.targets.find { |t| t.name == 'LiveTimer' }
unless ext
  ext = project.new_target(:app_extension, 'LiveTimer', :ios, '16.2', nil, :swift)
end
# Swift links system frameworks by itself; a fixed SDK path (what new_target adds) would break on other Xcode versions
ext.frameworks_build_phase.files.dup.each do |bf|
  ref = bf.file_ref
  next unless ref && ref.path.to_s.end_with?('Foundation.framework')
  ext.frameworks_build_phase.remove_build_file(bf)
  ref.remove_from_project if ref.referrers.empty? || ref.build_files.empty?
end
fw = project.main_group['Frameworks']
fw.remove_from_project if fw && fw.children.empty?
ext_group = project.main_group['LiveTimer'] || project.main_group.new_group('LiveTimer', 'LiveTimer')
add_source(ext, file_in(ext_group, 'LiveTimerWidget.swift'))
file_in(ext_group, 'Info.plist')
add_source(ext, shared)

ext.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'app.xplife.habits.LiveTimer'
  s['INFOPLIST_FILE'] = 'LiveTimer/Info.plist'
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '16.2'
  s['SDKROOT'] = 'iphoneos'
  s['SWIFT_VERSION'] = '5.0'
  s['TARGETED_DEVICE_FAMILY'] = '1,2'
  s['SKIP_INSTALL'] = 'YES'
  s['APPLICATION_EXTENSION_API_ONLY'] = 'YES'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['MARKETING_VERSION'] = '1.0'
  s['CURRENT_PROJECT_VERSION'] = '1'
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  s['SWIFT_OPTIMIZATION_LEVEL'] = c.name == 'Debug' ? '-Onone' : '-O'
end

# ActivityKit only exists from iOS 16.1, and the app still runs on iOS 15: link it weakly, or the app wouldn't start there
app.build_configurations.each do |c|
  flags = Array(c.build_settings['OTHER_LDFLAGS'] || ['$(inherited)'])
  flags = ['$(inherited)'] + flags unless flags.include?('$(inherited)')
  flags += ['-weak_framework', 'ActivityKit'] unless flags.each_cons(2).include?(['-weak_framework', 'ActivityKit'])
  c.build_settings['OTHER_LDFLAGS'] = flags
end

# the app carries the extension
app.add_dependency(ext) unless app.dependencies.any? { |d| d.target == ext }
embed = app.copy_files_build_phases.find { |p| p.name == 'Embed Foundation Extensions' } ||
        app.new_copy_files_build_phase('Embed Foundation Extensions')
embed.symbol_dst_subfolder_spec = :plug_ins
unless embed.files_references.include?(ext.product_reference)
  bf = embed.add_file_reference(ext.product_reference)
  bf.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
end

project.save
puts "LiveTimer extension: #{ext.uuid}, app sources: #{app.source_build_phase.files_references.map(&:path).join(', ')}"
