//#region ../core/dist/dev/dom/ui/menu/accessibility.js
/** @internal */
function isMenuItemRole(role) {
	return role === "menuitem" || role === "menuitemcheckbox" || role === "menuitemradio";
}
/**
* What an element an author places in a menu, such as a player button or a link, is missing for assistive technology: a
* menu item role, a checked state to go with a checkbox or radio role, and an accessible name.
*
* @internal
*/
function getMenuItemAccessibilityIssues(element) {
	const issues = [];
	const kind = element.localName === "a" ? "link" : "button";
	const role = element.getAttribute("role");
	if (!isMenuItemRole(role)) issues.push(`A ${kind} in a menu needs role="menuitem", or role="menuitemcheckbox" for a toggle, found ${role ? `role="${role}"` : "no role"}.`);
	else if (role !== "menuitem" && !element.hasAttribute("aria-checked")) issues.push(`role="${role}" needs a checked state this ${kind} doesn't have. Use role="menuitem".`);
	if (!element.textContent?.trim() && !element.hasAttribute("aria-label") && !element.hasAttribute("aria-labelledby")) issues.push(`A ${kind} in a menu needs an accessible name: give it text content or \`aria-label\`.`);
	return issues;
}

//#endregion
export { isMenuItemRole as n, getMenuItemAccessibilityIssues as t };
//# sourceMappingURL=accessibility-HeOgPCZx.js.map