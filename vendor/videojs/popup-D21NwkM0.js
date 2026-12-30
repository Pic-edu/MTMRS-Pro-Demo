import { a as snapshotAttributes, n as restoreAttributes } from "./attributes-CaXEtHRL.js";
import { r as getElementChildren } from "./children-D2Flrhz2.js";
import { r as walkAncestors } from "./ui-element-3ujv9JAd.js";
import { t as getDeepActiveElement } from "./focus-185FKEv6.js";
import { r as readCSSLength } from "./style-WiB_qvfW.js";
import { i as getInlineExtent, n as getElementPadding, o as measureElement, s as measureElementChildren, t as getBlockExtent } from "./layout-DxStVl9f.js";
import { n as observeElements } from "./observe-elements-B5qhV5BC.js";
import { t as containsComposed } from "./tree-DSDT1bZV.js";
import { t as MenuItemDataAttrs } from "./item-55U9UHn7.js";
import { n as completeMenuItemSelection, o as MenuCSSVars } from "./menu-xX35G1Ok.js";
import { t as getMenuItemAccessibilityIssues } from "./accessibility-HeOgPCZx.js";
import { r as MenuContentDataAttrs } from "./core-DAGDF5Iv.js";

//#region ../core/dist/dev/dom/ui/menu/items.js
/** Elements an author can place in a menu as items: links, buttons such as the player's, and other menu item roles. */
const CANDIDATES = "a[href], button, [role=\"button\"], [role^=\"menuitem\"]";
/**
* Register the links and buttons an author places in a menu, such as `<a href role="menuitem">` or a player button with
* `role="menuitemcheckbox"`, as items of the menu. They join keyboard navigation and pointer highlighting, and a plain
* `menuitem` closes the menu when activated; a checkbox or radio item leaves it open so its new state shows. The
* element keeps its own behavior, such as a link opening in a new tab. `root` is the element that holds the items and
* takes `role="menu"`.
*
* The menu's own parts, such as `Menu.Item`, mark themselves with `data-item` and register themselves, so they are left
* alone. So is an element inside another item, such as a button within a `Menu.Item`, or inside a submenu, which
* registers its own items. In development, each element is checked for a menu item role and an accessible name.
*
* @internal
*/
function observeMenuItems(root, menu) {
	const items = /* @__PURE__ */ new Map();
	let stopped = false;
	function isAuthoredItem(element) {
		if (!items.has(element) && element.hasAttribute(MenuItemDataAttrs.item)) return false;
		return element.parentElement?.closest("[role=\"menu\"], [role^=\"menuitem\"]") === root;
	}
	function add(element) {
		const controller = new AbortController();
		const { signal } = controller;
		const isDisabled = () => element.getAttribute("aria-disabled") === "true";
		const cleanupItem = menu.registerItem(element);
		element.addEventListener("click", (event) => {
			if (isDisabled()) {
				event.preventDefault();
				return;
			}
			const role = element.getAttribute("role");
			if (role !== "menuitemcheckbox" && role !== "menuitemradio") completeMenuItemSelection(menu);
		}, { signal });
		element.addEventListener("pointerenter", () => {
			if (!isDisabled()) menu.highlight(element, {
				focus: false,
				pointer: true
			});
		}, { signal });
		warnAuthoredItem(element);
		items.set(element, () => {
			controller.abort();
			cleanupItem();
		});
	}
	function sync() {
		if (stopped) return;
		const current = new Set([...root.querySelectorAll(CANDIDATES)].filter(isAuthoredItem));
		for (const [element, cleanup] of items) {
			if (current.has(element)) continue;
			cleanup();
			items.delete(element);
		}
		for (const element of current) if (!items.has(element)) add(element);
	}
	const claimActivationKey = (event) => {
		if ((event.key === "Enter" || event.key === " ") && items.has(event.target)) event.preventDefault();
	};
	root.addEventListener("keydown", claimActivationKey, { capture: true });
	root.addEventListener("keyup", claimActivationKey, { capture: true });
	const observer = new MutationObserver(sync);
	observer.observe(root, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["href", "role"]
	});
	queueMicrotask(sync);
	return () => {
		stopped = true;
		observer.disconnect();
		root.removeEventListener("keydown", claimActivationKey, { capture: true });
		root.removeEventListener("keyup", claimActivationKey, { capture: true });
		for (const cleanup of items.values()) cleanup();
		items.clear();
	};
}
const warned = /* @__PURE__ */ new WeakSet();
/** Wait a frame for the author's attributes and the element's own, such as a button's `aria-checked`, then check them. */
function warnAuthoredItem(element) {
	if (warned.has(element)) return;
	warned.add(element);
	requestAnimationFrame(() => {
		if (!element.isConnected) return;
		for (const message of getMenuItemAccessibilityIssues(element)) console.warn(`[menu] ${message}`, element);
	});
}

//#endregion
//#region ../core/dist/dev/dom/ui/menu/popup.js
/**
* Coordinates sibling Contents and sizes their shared Popup.
*
* @internal
*/
function createMenuPopup() {
	const contents = /* @__PURE__ */ new Set();
	const exitFrames = /* @__PURE__ */ new Map();
	let element = null;
	let frame = 0;
	function scheduleSync() {
		cancelAnimationFrame(frame);
		sync();
		frame = requestAnimationFrame(sync);
	}
	function getChildren(parent) {
		return [...contents].filter((content) => content.parent === parent);
	}
	function getActiveChild(parent) {
		return getChildren(parent).find(({ menu }) => {
			const input = menu.input.current;
			return input.active && input.status !== "ending";
		}) ?? null;
	}
	function getClosingChild(parent) {
		return getChildren(parent).find(({ menu }) => {
			const input = menu.input.current;
			return input.active && input.status === "ending";
		}) ?? null;
	}
	function cancelChildExit(content) {
		cancelAnimationFrame(exitFrames.get(content) ?? 0);
		exitFrames.delete(content);
	}
	function scheduleChildExit(content) {
		if (exitFrames.has(content)) return;
		const exitFrame = requestAnimationFrame(() => {
			exitFrames.set(content, requestAnimationFrame(() => {
				exitFrames.delete(content);
				if (!contents.has(content) || getActiveChild(content.menu)) return;
				content.element.removeAttribute(MenuContentDataAttrs.childOpen);
				sync();
			}));
		});
		exitFrames.set(content, exitFrame);
	}
	function getCurrentContent() {
		let current = [...contents].find((content) => content.parent === null) ?? null;
		while (current) {
			const child = getActiveChild(current.menu) ?? (exitFrames.has(current) ? getClosingChild(current.menu) : null);
			if (!child) return current;
			current = child;
		}
		return null;
	}
	function setInactive(content, inactive) {
		if (inactive) {
			content.element.setAttribute("aria-hidden", "true");
			content.element.setAttribute("inert", "");
		} else restoreAttributes(content.element, content.accessibility);
	}
	function restoreFocusBeforeHiding(content) {
		const hasFocus = () => {
			const active = getDeepActiveElement(content.element.ownerDocument);
			return active instanceof Element && containsComposed(content.element, active);
		};
		if (!hasFocus()) return;
		content.menu.restoreFocus();
		const parentInput = content.parent?.input.current;
		if (hasFocus() && parentInput?.active && parentInput.status !== "ending") content.menu.triggerElement?.focus();
		const active = getDeepActiveElement(content.element.ownerDocument);
		if (hasFocus() && active instanceof HTMLElement) active.blur();
	}
	function getAvailableWidth(popup) {
		return walkAncestors(popup, (ancestor) => {
			const width = readCSSLength(ancestor, MenuCSSVars.availableWidth);
			return width !== null && width > 0 ? width : void 0;
		}) ?? null;
	}
	function getVerticalScrollbarWidth(content) {
		if (content.scrollHeight <= content.clientHeight) return 0;
		const style = getComputedStyle(content);
		const inlineBorder = (Number.parseFloat(style.borderInlineStartWidth) || 0) + (Number.parseFloat(style.borderInlineEndWidth) || 0);
		return Math.max(0, content.offsetWidth - content.clientWidth - inlineBorder);
	}
	function measureContent(content, availableWidth) {
		const children = getElementChildren(content, (child) => child instanceof HTMLElement && !child.hidden);
		if (children.length === 0) return measureElement(content, {
			overflow: "both",
			styles: {
				width: "max-content",
				height: "auto",
				minWidth: "0px",
				maxWidth: "none"
			}
		});
		return measureElementChildren(content, {
			children,
			includePadding: true,
			maxWidth: availableWidth,
			measure: (child, width) => measureElement(child, {
				overflow: "both",
				styles: {
					insetInlineStart: "0px",
					insetInlineEnd: "auto",
					width: width === void 0 ? "max-content" : `${width}px`,
					height: "auto",
					minWidth: "0px",
					maxWidth: "none"
				}
			})
		});
	}
	function sync() {
		if (!element) return;
		const inactiveContents = /* @__PURE__ */ new Map();
		for (const content of contents) {
			const activeChild = getActiveChild(content.menu);
			if (activeChild) {
				cancelChildExit(content);
				content.menu.highlight(null);
				content.element.setAttribute(MenuContentDataAttrs.childOpen, "");
			} else if (getClosingChild(content.menu) && content.element.hasAttribute(MenuContentDataAttrs.childOpen)) scheduleChildExit(content);
			else {
				cancelChildExit(content);
				content.element.removeAttribute(MenuContentDataAttrs.childOpen);
			}
			const input = content.menu.input.current;
			const isExitingPage = content.parent !== null && input.active && input.status === "ending";
			inactiveContents.set(content, activeChild !== null || isExitingPage);
			setInactive(content, false);
		}
		for (const [content, inactive] of inactiveContents) {
			const input = content.menu.input.current;
			if (content.parent !== null && input.active && input.status === "ending") restoreFocusBeforeHiding(content);
			setInactive(content, inactive);
		}
		const current = getCurrentContent();
		if (!current) return;
		const popupPadding = current.parent === null ? getElementPadding(element) : null;
		const inlinePadding = popupPadding ? getInlineExtent(popupPadding) : 0;
		const blockPadding = popupPadding ? getBlockExtent(popupPadding) : 0;
		const availableWidth = getAvailableWidth(element);
		const contentAvailableWidth = availableWidth === null ? null : Math.max(0, availableWidth - inlinePadding);
		const size = measureContent(current.element, contentAvailableWidth);
		const width = Math.ceil(size.width + inlinePadding);
		const height = Math.ceil(size.height + blockPadding);
		element.style.setProperty(MenuCSSVars.width, `${width}px`);
		element.style.setProperty(MenuCSSVars.height, `${height}px`);
		const scrollbarWidth = getVerticalScrollbarWidth(current.element);
		if (scrollbarWidth > 0) element.style.setProperty(MenuCSSVars.width, `${width + scrollbarWidth}px`);
	}
	function setElement(next) {
		element = next;
		scheduleSync();
	}
	function registerContent(registration) {
		const registered = {
			...registration,
			accessibility: snapshotAttributes(registration.element, ["aria-hidden", "inert"]),
			stopObserving: () => {},
			stopObservingItems: observeMenuItems(registration.element, registration.menu),
			unsubscribe: () => {}
		};
		registered.unsubscribe = registration.menu.input.subscribe(scheduleSync);
		registered.stopObserving = observeElements({
			root: registration.element,
			getElements: () => [registration.element],
			mutations: {
				childList: true,
				subtree: true,
				characterData: true
			},
			onChange: scheduleSync
		});
		contents.add(registered);
		registration.menu.setContentElement(registration.element);
		scheduleSync();
		return () => {
			cancelChildExit(registered);
			contents.delete(registered);
			registered.unsubscribe();
			registered.stopObserving();
			registered.stopObservingItems();
			restoreAttributes(registration.element, registered.accessibility);
			registration.element.removeAttribute(MenuContentDataAttrs.childOpen);
			if (registration.menu.contentElement === registration.element) registration.menu.setContentElement(null);
			scheduleSync();
		};
	}
	function destroy() {
		cancelAnimationFrame(frame);
		for (const exitFrame of exitFrames.values()) cancelAnimationFrame(exitFrame);
		exitFrames.clear();
		for (const content of contents) {
			content.unsubscribe();
			content.stopObserving();
			restoreAttributes(content.element, content.accessibility);
			content.element.removeAttribute(MenuContentDataAttrs.childOpen);
			if (content.menu.contentElement === content.element) content.menu.setContentElement(null);
		}
		contents.clear();
		element = null;
	}
	return {
		get element() {
			return element;
		},
		setElement,
		registerContent,
		sync,
		destroy
	};
}

//#endregion
export { createMenuPopup as t };
//# sourceMappingURL=popup-D21NwkM0.js.map