import { i as setAttributeIfChanged } from "./attributes-CaXEtHRL.js";

//#region ../core/dist/dev/dom/utils/state-data-attrs.js
/**
* Apply state as data attributes to an element.
*
* - `true` → sets `data-keyname=""`
* - Truthy string/number → sets `data-keyname="value"`
* - Falsy → removes the attribute
*
* @example
*   ```ts
*   const state = { paused: true, ended: false };
*   applyStateDataAttrs(element, state);
*   // element has data-paused="", data-ended is removed
*   ```;
*
* @internal
*/
function applyStateDataAttrs(element, state, map) {
	for (const key in state) {
		if (map && !(key in map)) continue;
		const name = map?.[key] ?? toDataAttrName(key), value = state[key];
		if (value) setAttributeIfChanged(element, name, value === true ? "" : String(value));
		else if (element.hasAttribute(name)) element.removeAttribute(name);
	}
}
function toDataAttrName(key) {
	return `data-${key.toLowerCase()}`;
}

//#endregion
export { applyStateDataAttrs as t };
//# sourceMappingURL=state-data-attrs-BdZ09Tdv.js.map