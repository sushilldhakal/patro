import type { Href } from "expo-router";
import { Ionicons } from "@/components/icons/Ionicons";

/** A link the router takes as a plain string: a path in this app, or a full address it hands to the system. */
export type AppPath = Extract<Href, string>;

/**
 * Menus, search hits, notices and saved sessions carry links as plain strings (the website shares the data).
 * An app path starts with a single "/" ("//" would be another site); anything else needs a scheme ("https:", "mailto:").
 */
export function isAppPath(path: string): path is AppPath {
  return (path.startsWith("/") && !path.startsWith("//")) || /^[a-z][a-z0-9+.-]*:/i.test(path);
}

/** The link as a route, or the home page when the string is not one. */
export function appPath(path: string): AppPath {
  return isAppPath(path) ? path : "/";
}

export type IoniconName = keyof typeof Ionicons.glyphMap;

function isIoniconName(name: string): name is IoniconName {
  return Object.hasOwn(Ionicons.glyphMap, name);
}

/** An icon name from shared data, checked against the icon font; an unknown or missing name draws a plain dot. */
export function ioniconName(name: string | undefined): IoniconName {
  return name != null && isIoniconName(name) ? name : "ellipse-outline";
}
