/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = () => ({
  type: "broadcast-upload",
  name: "ScreenBroadcast",
  displayName: "Mutualzz",
  bundleIdentifier: ".broadcast",
  frameworks: ["ReplayKit", "CoreImage"],
  entitlements: {
    "com.apple.security.application-groups": ["group.com.mutualzz.app"],
  },
});
