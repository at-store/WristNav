Pod::Spec.new do |s|
  s.name = 'WristNavBluetooth'
  s.version = '0.1.0'
  s.summary = 'Foreground Bluetooth diagnostics for WristNav'
  s.homepage = 'https://github.com/hoangpixel/WristNav'
  s.license = { :type => 'UNLICENSED' }
  s.author = 'WristNav'
  s.platform = :ios, '16.4'
  s.source = { :git => 'https://github.com/hoangpixel/WristNav.git' }
  s.static_framework = true
  s.frameworks = 'CoreBluetooth'
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
