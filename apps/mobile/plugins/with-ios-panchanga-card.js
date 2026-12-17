/**
 * iOS: the "Renew Panchanga card" App Intent (plugins/ios/PanchangaCardIntent.swift), copied into
 * the app target on every prebuild. A Shortcuts automation runs it to keep the Lock Screen
 * Panchanga card up without the app being opened. App Intents must be compiled into the app
 * target itself (not a pod) for iOS to find them, hence a plugin and not a module.
 */
const fs = require("fs");
const path = require("path");
const { IOSConfig, withDangerousMod, withXcodeProject } = require("expo/config-plugins");

const FILE = "PanchangaCardIntent.swift";

module.exports = function withIosPanchangaCard(config) {
  config = withDangerousMod(config, [
    "ios",
    (cfg) => {
      const name = IOSConfig.XcodeUtils.getProjectName(cfg.modRequest.projectRoot);
      fs.copyFileSync(path.join(__dirname, "ios", FILE), path.join(cfg.modRequest.platformProjectRoot, name, FILE));
      return cfg;
    },
  ]);
  return withXcodeProject(config, (cfg) => {
    const name = IOSConfig.XcodeUtils.getProjectName(cfg.modRequest.projectRoot);
    const filepath = `${name}/${FILE}`;
    if (!cfg.modResults.hasFile(filepath)) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath, groupName: name, project: cfg.modResults });
    }
    return cfg;
  });
};
