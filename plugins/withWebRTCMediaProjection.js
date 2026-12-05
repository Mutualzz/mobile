const { withMainApplication } = require("@expo/config-plugins");

const ENABLE_LINE =
  "com.oney.WebRTCModule.WebRTCModuleOptions.getInstance().enableMediaProjectionService = true";

module.exports = function withWebRTCMediaProjection(config) {
  return withMainApplication(config, (config) => {
    const { modResults } = config;
    if (modResults.contents.includes(ENABLE_LINE)) return config;

    const superOnCreate = /super\.onCreate\(\)\s*;?\n/;
    if (!superOnCreate.test(modResults.contents)) {
      throw new Error(
        "withWebRTCMediaProjection: could not find super.onCreate() in MainApplication",
      );
    }

    const semicolon = modResults.language === "java" ? ";" : "";
    modResults.contents = modResults.contents.replace(
      superOnCreate,
      (match) => `${match}    ${ENABLE_LINE}${semicolon}\n`,
    );
    return config;
  });
};
