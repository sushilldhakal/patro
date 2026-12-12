// Route templates shared by the web and app routers.
/** True if `template`'s static segments match `pathname` (dynamic "$param" segments match anything). */
export function matchesTemplate(pathname: string, template: string): boolean {
  const pathSegments = pathname.split("/");
  const templateSegments = template.split("/");
  if (pathSegments.length !== templateSegments.length) return false;
  return templateSegments.every(
    (segment, i) => segment.startsWith("$") || segment === pathSegments[i],
  );
}
