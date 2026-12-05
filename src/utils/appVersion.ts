import { Platform } from "react-native";
import appJson from "../../app.json";

export const MOBILE_APP_VERSION: string = appJson.expo.version;

export const MOBILE_UPDATE_URL = Platform.select({
  ios: "https://testflight.apple.com/join/23FhnCyx",
  default: `https://play.google.com/store/apps/details?id=${appJson.expo.android.package}`,
});

export const MOBILE_USER_AGENT = `Mutualzz-Mobile/${MOBILE_APP_VERSION}`;
