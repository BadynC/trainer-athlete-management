const fs = require('node:fs');
const path = require('node:path');
const { withPodfile } = require('@expo/config-plugins');

function getStableApiTarget(projectRoot) {
  const packagePath = require.resolve('react-native-worklets/package.json', {
    paths: [projectRoot],
  });
  const podspecPath = path.join(path.dirname(packagePath), 'RNWorklets.podspec');
  const podspec = fs.readFileSync(podspecPath, 'utf8');
  const match = podspec.match(/WORKLETS_STABLE_API_TARGET=([^'\s]+)/);
  const target = match?.[1].replace(/["\\]/g, '');

  if (!target || !/^\d+\.\d+\.\d+$/.test(target)) {
    throw new Error('Could not determine the React Native Worklets stable API target.');
  }

  return target;
}

module.exports = function withWorkletsStableApi(config) {
  const stableApiTarget = getStableApiTarget(path.resolve(__dirname, '..'));

  return withPodfile(config, (podfileConfig) => {
    const marker = '# Arcform Worklets stable API target';
    const postInstall = '  post_install do |installer|\n';
    const { contents } = podfileConfig.modResults;

    if (contents.includes(marker)) return podfileConfig;
    if (!contents.includes(postInstall)) {
      throw new Error('Could not find the CocoaPods post_install hook for the Worklets build fix.');
    }

    const configuration = `    ${marker}
    worklets_adapter = installer.pods_project.targets.find { |target| target.name == 'ExpoModulesWorkletsAdapter' }
    if worklets_adapter
      worklets_adapter.build_configurations.each do |build_configuration|
        flags = build_configuration.build_settings['OTHER_CFLAGS']
        flags = flags.is_a?(Array) ? flags : [flags || '$(inherited)']
        flags << '-DWORKLETS_STABLE_API_TARGET=\\\"${stableApiTarget}\\\"' unless flags.any? { |flag| flag.include?('WORKLETS_STABLE_API_TARGET') }
        build_configuration.build_settings['OTHER_CFLAGS'] = flags
      end
    end

`;

    podfileConfig.modResults.contents = contents.replace(postInstall, `${postInstall}${configuration}`);
    return podfileConfig;
  });
};
