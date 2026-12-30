import { r as i18nContext, t as I18nController } from "./controller-DAkFX-6e.js";
import { t as ReactiveElement } from "./reactive-element-DFvP06WO.js";
import { translateText } from "./i18n.dev.js";

//#region ../html/dist/dev/i18n/text-mixin.js
function createTextMixin({ context }) {
	return (Base) => {
		class MediaText extends Base {
			constructor(..._args) {
				super(..._args);
				this.#i18n = new I18nController(this, context);
				this.token = "";
			}
			static {
				this.properties = { token: { type: String } };
			}
			#i18n;
			#text;
			connectedCallback() {
				this.#text ??= this.textContent?.trim() ?? "";
				super.connectedCallback();
			}
			updated(changed) {
				super.updated(changed);
				if (!this.#text) {
					this.textContent = "";
					return;
				}
				const text = this.token ? {
					key: this.token,
					text: this.#text
				} : this.#text;
				this.textContent = typeof text === "string" ? text : translateText(text, this.#i18n.value);
			}
		}
		return MediaText;
	};
}

//#endregion
//#region ../html/dist/dev/ui/text/element.js
/** @internal */
const I18nTextMixin = createTextMixin({ context: i18nContext });
var TextElement = class extends I18nTextMixin(ReactiveElement) {
	static {
		this.tagName = "media-text";
	}
};

//#endregion
export { TextElement as t };
//# sourceMappingURL=element-pZVWXDRg.js.map