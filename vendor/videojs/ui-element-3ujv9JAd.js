import { p as isUndefined } from "./predicate-BLscPth-.js";
import { i as isShadowRoot } from "./predicates-BCeOmfec.js";
import { t as ReactiveElement } from "./reactive-element-DFvP06WO.js";

//#region ../utils/dist/dom/walk-ancestors.js
/**
* Walks an element and its ancestors until the callback returns a defined value.
*
* @internal
*/
function walkAncestors(start, callback, options = {}) {
	if (!start || typeof document === "undefined") return;
	let node = start;
	while (node) {
		const value = callback(node);
		if (!isUndefined(value)) return value;
		node = options.composed ? getComposedParent(node) : node.parentElement;
	}
}
function getComposedParent(element) {
	if (element.assignedSlot) return element.assignedSlot;
	if (element.parentElement) return element.parentElement;
	const root = element.getRootNode();
	return isShadowRoot(root) ? root.host : null;
}

//#endregion
//#region ../utils/dist/dom/keep-alive.js
/**
* Whether `keep-alive` on the element or any composed ancestor, including shadow hosts, exempts it from automatic
* teardown when it leaves the DOM.
*
* An element removed on its own from a kept-alive tree has lost those ancestors, so it is not kept alive.
*
* @internal
*/
function isKeptAlive(element) {
	return walkAncestors(element, (node) => node.hasAttribute("keep-alive") ? true : void 0, { composed: true }) ?? false;
}

//#endregion
//#region ../element/dist/dev/destroy-mixin.js
const destroyables = /* @__PURE__ */ new WeakSet();
function destroyContents(element) {
	if (element.shadowRoot) destroyChildren(element.shadowRoot);
	destroyChildren(element);
}
function destroyChildren(parent) {
	for (const child of Array.from(parent.children)) if (destroyables.has(child)) child.destroy();
	else destroyContents(child);
}
/**
* Mixin that adds a deferred destruction lifecycle to a `ReactiveElement`.
*
* On disconnect, schedules destruction after two animation frames. If the element reconnects before the frames fire
* (e.g. DOM shuffling, framework reconciliation), the `isConnected` check prevents destruction.
*
* The `keep-alive` attribute on the element or any composed ancestor, including a shadow host, prevents automatic
* destruction entirely — call `destroy()` manually when done. Destroying an element also destroys the destroyable
* elements inside it, including those in shadow roots and those with their own `keep-alive`, so one `destroy()` on the
* kept-alive root releases the tree.
*
* Subclasses override `destroyCallback()` (calling `super.destroyCallback()`) to release heavy resources like stores or
* imperative APIs.
*
* Mirrors `addController`/`removeController` to track controllers (needed because `ReactiveElement.#controllers` is
* hard-private), calls `hostDestroyed()` on all tracked controllers in `destroyCallback`, and guards `performUpdate()`
* so no updates run after destruction.
*/
function DestroyMixin(SuperClass) {
	class DestroyableElement extends SuperClass {
		#destroyed = false;
		#trackedControllers = /* @__PURE__ */ new Set();
		constructor(...args) {
			super(...args);
			destroyables.add(this);
		}
		get destroyed() {
			return this.#destroyed;
		}
		destroy() {
			if (this.#destroyed) return;
			this.#destroyed = true;
			destroyContents(this);
			this.destroyCallback();
		}
		destroyCallback() {
			for (const c of this.#trackedControllers) c.hostDestroyed?.();
		}
		addController(controller) {
			super.addController(controller);
			this.#trackedControllers.add(controller);
		}
		removeController(controller) {
			super.removeController(controller);
			this.#trackedControllers.delete(controller);
		}
		connectedCallback() {
			if (this.#destroyed) return;
			super.connectedCallback();
		}
		disconnectedCallback() {
			super.disconnectedCallback();
			if (!this.#destroyed && !isKeptAlive(this)) requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					if (!this.isConnected) this.destroy();
				});
			});
		}
		performUpdate() {
			if (this.#destroyed) return;
			super.performUpdate();
		}
	}
	return DestroyableElement;
}

//#endregion
//#region ../html/dist/dev/ui/ui-element.js
/** Base class for interactive media UI elements. */
var UIElement = class extends DestroyMixin(ReactiveElement) {};

//#endregion
export { DestroyMixin as n, walkAncestors as r, UIElement as t };
//# sourceMappingURL=ui-element-3ujv9JAd.js.map