import appConfig from "../../app.json";

export const OWN_PACKAGE = appConfig.expo.android?.package || "com.pico.app";
export const APP_SCHEME = appConfig.expo.scheme || "pico";
