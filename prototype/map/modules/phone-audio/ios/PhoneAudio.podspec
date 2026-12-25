Pod::Spec.new do |s|
  s.name           = 'PhoneAudio'
  s.version        = '1.0.0'
  s.summary        = 'Says whether the phone is playing something else'
  s.description    = 'Wayborn keeps its music out of the way of the player’s own audio and of calls.'
  s.author         = 'Wayborn'
  s.homepage       = 'https://github.com/kihecpihec/wayborn'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
