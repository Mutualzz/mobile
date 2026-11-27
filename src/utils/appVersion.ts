import appJson from "../../app.json";

export const MOBILE_APP_VERSION: string = appJson.expo.version;

export const MOBILE_USER_AGENT = `Mutualzz-Mobile/${MOBILE_APP_VERSION}`;
