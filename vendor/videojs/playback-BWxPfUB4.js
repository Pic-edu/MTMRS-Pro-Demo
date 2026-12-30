import { r as omit } from "./custom-media-element-5l76-KR9.js";
import { t as shallowEqual } from "./shallow-equal-C7S8rj2f.js";
import { i as supportsMediaSource } from "./supports-qiOM11xU.js";
import { t as NativeHlsAdapter } from "./adapter-CuFUNKjk.js";
import { r as getMediaEngineName } from "./media-target-D6fAskdL.js";
import { n as MediaStreamTypes, r as toMediaCrossOrigin } from "./types-jOS_Kz_a.js";
import { r as adapterTypeForMimeType, s as resolveMimeType } from "./adapter-type-94xmsxob.js";
import { a as createMuxStoryboardURL, i as createMuxPosterURL, n as MuxMetadataLoader, o as createMuxVideoURL, r as toMuxContentData, s as parseMuxVideoURL, t as createMuxDrmSystems } from "./drm-p5B9wF4B.js";

//#region ../adapters/mux-video/dist/dev/spf/mixin.js
/**
* Named on the error copy when an SPF Media can't play a source: the hls.js-backed Mux Media plays what these flavors
* still refuse (a protected asset on the audio flavor, codecs the transmuxer doesn't cover), and it backs both
* `<mux-video>` and `<mux-audio>`.
*
* Names the flavor rather than an import path, because one Media is reached through three of them — `@videojs/html`,
* `@videojs/react`, and this package — and each has a different counterpart. The flavor suffix is the one thing common
* to the layers a consumer imports elements and components from.
*
* @internal
*/
const MUX_ALTERNATIVE_MEDIA_SUGGESTION = "Try the hls.js-backed Mux media instead: import the `hls-js` flavor in place of the `spf` one.";
/**
* Mux identity over any SPF Media: the structured `source`, the `src` derived from it, and the image URLs it describes.
*
* Everything here is Mux identity, so it carries no engine and both flavors get it unchanged — the video Media over the
* full HLS engine (or the browser's own HLS where there is no MSE), the audio-only Media over the subtractive one. What
* the base's own `source` takes beyond `src` and `drm`, such as the video Media's `preferPlayback`, passes through
* untouched.
*
* A mixin rather than a shared base class because each flavor extends a different SPF Media, so there is no common
* class to put this on, only a common `src` accessor to write through.
*
* Unlike the hls.js-backed `MuxVideoAdapter`, there is no inherited `source` to delegate to — the SPF Medias know only
* `src` — so this owns the structured source and dispatches `sourcechange` itself.
*
* The metadata Mux publishes for the asset is fetched as soon as a playback ID is known. The hls.js-backed flavor waits
* for its `load()`; SPF has no such step — assigning `src` is the load — so the assignment is the moment here.
*
* @fires sourcechange - Fired when `source` changes, either directly or by parsing a new `src`. Read `source` for the
*   new value.
* @fires contentdatachange - Fired when `contentData` changes: the derived URLs with `source`, and the metadata once it
*   loads. Read `contentData` for the new value.
* @typeParam Source - The structured source the Media takes: Mux identity, plus the playback options its base reads.
* @internal
*/
function MuxMixin(BaseClass) {
	class MuxImpl extends BaseClass {
		static {
			this.defaultProps = {
				src: "",
				source: null
			};
		}
		/** See {@link MUX_ALTERNATIVE_MEDIA_SUGGESTION}. */
		static get alternativeMediaSuggestion() {
			return MUX_ALTERNATIVE_MEDIA_SUGGESTION;
		}
		#source = MuxImpl.defaultProps.source;
		#contentData = {};
		#metadata = new MuxMetadataLoader(() => {
			if (this.#refreshContentData()) this.dispatchEvent?.(new Event("contentdatachange"));
		});
		destroy() {
			this.#metadata.destroy();
			super.destroy?.();
		}
		/**
		* Media source URL. Setting a Mux stream URL (`https://stream.mux.com/<playback-id>.m3u8?...`, with or without the
		* `.m3u8` extension) extracts the playback ID and query params into `source`; other URLs are kept as a plain
		* `source.src`.
		*
		* Only playback options, such as `preferPlayback`, carry over. Mux identity comes from the URL, and the signed
		* `poster`, `storyboard`, and `drm` tokens are scoped to a playback ID, so carrying them onto a different source
		* would build rejected URLs.
		*/
		get src() {
			return super.src;
		}
		set src(value) {
			const parsed = parseMuxVideoURL(value);
			if (super.src === (createMuxVideoURL(parsed) ?? value)) return;
			const source = {
				...playbackOptions(this.#source),
				...parsed ?? (value ? { src: value } : null)
			};
			this.source = Object.keys(source).length > 0 ? source : null;
		}
		/**
		* Structured Mux source. Setting it derives `src` from the playback ID, custom domain, and `playback` params
		* (appended as `snake_case` query params). A `playback.token` replaces all other params — signed URLs bake them
		* into the token. Playback options the base takes, such as `preferPlayback`, are handed down as given.
		*/
		get source() {
			return this.#source;
		}
		set source(value) {
			const source = value ?? null;
			if (source === this.#source) return;
			this.#source = source;
			this.#metadata.reset(source);
			const contentDataChanged = this.#refreshContentData();
			const { token: _token, ...named } = source?.drm ?? {};
			const drm = {
				...createMuxDrmSystems(source),
				...named
			};
			super.source = source ? {
				...playbackOptions(source),
				src: (createMuxVideoURL(source) ?? source.src) || "",
				...Object.keys(drm).length > 0 && { drm }
			} : null;
			if (contentDataChanged) this.dispatchEvent?.(new Event("contentdatachange"));
			this.#metadata.load();
		}
		/**
		* What `source` says about its content. `poster` and `storyboard` are image URLs it describes rather than plays,
		* from its `poster` and `storyboard` params. `title` and the rest come from the metadata Mux publishes for the
		* asset, which loads with the source, so they arrive later than the URLs and are absent until then.
		*
		* The same object is handed back until something in it changes, and `contentdatachange` announces it when it does.
		* Nothing here is applied for you.
		*/
		get contentData() {
			return this.#contentData;
		}
		/** Rebuild the bag from `source` and the metadata, reporting whether anything about it changed. */
		#refreshContentData() {
			const poster = createMuxPosterURL(this.#source);
			const storyboard = createMuxStoryboardURL(this.#source);
			const next = {
				...toMuxContentData(this.#metadata.metadata),
				...poster && { poster },
				...storyboard && { storyboard }
			};
			if (shallowEqual(this.#contentData, next)) return false;
			this.#contentData = next;
			return true;
		}
	}
	return MuxImpl;
}
/** The fields of a source that name the asset — Mux identity, and the URL derived from it. */
const IDENTITY_KEYS = [
	"src",
	"playbackId",
	"customDomain",
	"playback",
	"poster",
	"storyboard",
	"drm"
];
/** Everything in `source` that isn't Mux identity or the URL derived from it. */
function playbackOptions(source) {
	return omit({ ...source }, IDENTITY_KEYS);
}

//#endregion
//#region ../adapters/mux-video/dist/dev/spf/playback.js
/** The default props every Media built with {@link SpfPlaybackMixin} starts from. */
const DEFAULT_PROPS = {
	src: "",
	source: null,
	preload: "metadata",
	crossOrigin: null,
	disableRemotePlayback: false,
	streamType: MediaStreamTypes.UNKNOWN
};
/**
* SPF where it can play, the browser's own HLS where it can't — the SPF counterpart of `HlsJsAdapter`, which makes the
* same choice between hls.js and native playback.
*
* Native playback is taken when the browser has no Media Source Extensions (iPhone Safari before iOS 17.1), when the
* source isn't HLS (a static MP4 rendition), or when `source.preferPlayback` asks for it. The choice is made per
* source, and the delegate behind it is kept for as long as the choice holds: SPF recycles one engine across sources,
* so only switching paths builds a new one.
*
* A mixin over the host adapter and the SPF Media, so the video and audio Medias share it: each plays through its own
* SPF engine, and native playback is the same for both.
*
* @fires sourcechange - Fired when `source` changes, either directly or by resolving a new `src`. Read `source` for the
*   new value.
* @fires streamtypechange - Fired when the detected stream type changes. Read `streamType` for the new value.
* @fires targetlivewindowchange - Fired when the target live window changes. Read `targetLiveWindow` for the new value.
* @internal
*/
function SpfPlaybackMixin(BaseClass, SpfAdapter) {
	class SpfPlaybackImpl extends BaseClass {
		static {
			this.defaultProps = DEFAULT_PROPS;
		}
		#delegate = null;
		#mediaElement = null;
		#source = DEFAULT_PROPS.source;
		#preload = DEFAULT_PROPS.preload;
		#streamType = DEFAULT_PROPS.streamType;
		#isUserStreamType = false;
		/** Kept here rather than read off the element, so it survives until there is one; SPF reads it per request. */
		#crossOrigin = toMediaCrossOrigin(DEFAULT_PROPS.crossOrigin);
		/**
		* The author's value, kept for a delegate that doesn't exist yet. SPF manages the element's `disableRemotePlayback`
		* itself, so the author's intent has to reach SPF rather than the element.
		*/
		#authorDisableRemotePlayback;
		attach(target) {
			this.#mediaElement = target;
			super.attach(target);
			this.#crossOrigin = toMediaCrossOrigin(target.crossOrigin) ?? this.#crossOrigin;
			target.crossOrigin = this.#crossOrigin;
			this.#attachDelegate(target);
		}
		detach() {
			this.#delegate?.detach();
			super.detach();
			this.#mediaElement = null;
		}
		destroy() {
			this.detach();
			this.#destroyDelegate();
			super.destroy();
		}
		/**
		* Underlying playback engine — the SPF composition while SPF plays, otherwise `null`. An advanced escape hatch for
		* direct engine access; normal playback is driven through this element's own properties and methods.
		*/
		get engine() {
			return this.#delegate instanceof SpfAdapter ? this.#delegate.engine : null;
		}
		/**
		* Engine this media is playing through, reported to analytics such as Mux Data: SPF's engine name via MSE,
		* `browser` for native HLS, or `undefined` until a source loads. Read from the instance because the engine is
		* picked per source.
		*/
		get engineName() {
			return getMediaEngineName(this.#delegate);
		}
		get error() {
			return this.#delegate?.error ?? null;
		}
		/** Populated only while SPF plays; otherwise `undefined`. */
		get videoTracks() {
			const delegate = this.#delegate;
			return delegate instanceof SpfAdapter && "videoTracks" in delegate ? delegate.videoTracks : void 0;
		}
		/** Populated only while SPF plays; otherwise `undefined`. */
		get audioTracks() {
			const delegate = this.#delegate;
			return delegate instanceof SpfAdapter && "audioTracks" in delegate ? delegate.audioTracks : void 0;
		}
		/** Selectable quality levels, populated only while SPF plays; otherwise `undefined`. */
		get videoRenditions() {
			const delegate = this.#delegate;
			return delegate instanceof SpfAdapter && "videoRenditions" in delegate ? delegate.videoRenditions : void 0;
		}
		/** Selectable audio variants, populated only while SPF plays; otherwise `undefined`. */
		get audioRenditions() {
			const delegate = this.#delegate;
			return delegate instanceof SpfAdapter && "audioRenditions" in delegate ? delegate.audioRenditions : void 0;
		}
		/**
		* Media source URL. Assigning it replaces the identity half of `source` and leaves `type` and `preferPlayback`
		* intact, so changing the URL never changes how it plays.
		*/
		get src() {
			return this.#source?.src ?? "";
		}
		set src(src) {
			const { type, preferPlayback } = this.#source ?? {};
			const next = {
				...type && { type },
				...preferPlayback && { preferPlayback },
				...src && { src }
			};
			this.source = Object.keys(next).length > 0 ? next : null;
		}
		/**
		* Structured source: what to play (`src`, an optional `type`) plus how to play it (`preferPlayback`, `drm`).
		* Assigning it derives `src`. Assigning the same object back costs nothing — changing anything takes a new one.
		*/
		get source() {
			return this.#source;
		}
		set source(value) {
			const source = value ?? null;
			if (source === this.#source) return;
			this.#source = source;
			this.#syncDelegate();
			this.dispatchEvent(new Event("sourcechange"));
		}
		/** Preload type (`'none'` / `'metadata'` / `'auto'`). */
		get preload() {
			return this.#preload;
		}
		set preload(value) {
			this.#preload = value;
			if (this.#delegate) this.#delegate.preload = value;
		}
		/** The element's CORS-settings attribute. Under SPF, `use-credentials` also sends cookies with its own requests. */
		get crossOrigin() {
			return this.#crossOrigin;
		}
		set crossOrigin(value) {
			this.#crossOrigin = toMediaCrossOrigin(value);
			if (this.#delegate instanceof SpfAdapter) this.#delegate.crossOrigin = value;
			else if (this.#mediaElement) this.#mediaElement.crossOrigin = value;
		}
		/** Whether remote playback (AirPlay, Google Cast) is disabled for this media. */
		get disableRemotePlayback() {
			return this.#delegate instanceof SpfAdapter ? this.#delegate.disableRemotePlayback : super.disableRemotePlayback;
		}
		set disableRemotePlayback(value) {
			this.#authorDisableRemotePlayback = value;
			if (this.#delegate instanceof SpfAdapter) this.#delegate.disableRemotePlayback = value;
			else super.disableRemotePlayback = value;
		}
		/** Current stream type (`'on-demand'` / `'live'` / `'unknown'`). */
		get streamType() {
			return this.#delegate?.streamType ?? this.#streamType;
		}
		set streamType(value) {
			this.#isUserStreamType = value !== MediaStreamTypes.UNKNOWN;
			if (this.#delegate) {
				this.#delegate.streamType = value;
				this.#streamType = this.#delegate.streamType;
				return;
			}
			if (this.#streamType === value) return;
			this.#streamType = value;
			this.dispatchEvent(new Event("streamtypechange"));
		}
		/** Presentation time marking the start of the live edge window; `NaN` when nothing plays or the stream isn't live. */
		get liveEdgeStart() {
			return this.#delegate?.liveEdgeStart ?? NaN;
		}
		/**
		* Seekable range size for live content. `0` for standard live, `Infinity` for DVR, `NaN` for on-demand or unknown.
		* Fires `targetlivewindowchange` when the value changes (bridged from the delegate).
		*/
		get targetLiveWindow() {
			return this.#delegate?.targetLiveWindow ?? NaN;
		}
		/** SPF's `play()` also tells the engine playback was asked for, which loads a `preload="none"` source. */
		play() {
			return this.#delegate?.play() ?? super.play();
		}
		/**
		* Hand the source to the delegate that can play it, replacing the delegate only when the path changes. A cleared
		* source goes to whichever delegate is there, so it unloads without deciding anything.
		*/
		#syncDelegate() {
			const { src, type, preferPlayback, drm } = this.#source ?? {};
			if (src) {
				const useSpf = supportsMediaSource() && isHlsSource(src, type) && preferPlayback !== "native";
				if (this.#delegate && this.#delegate instanceof SpfAdapter !== useSpf) this.#destroyDelegate();
				this.#delegate ??= this.#createDelegate(useSpf);
			}
			if (this.#delegate) this.#delegate.source = src ? {
				src,
				...drm && { drm }
			} : null;
		}
		#createDelegate(useSpf) {
			const delegate = useSpf ? new SpfAdapter() : new NativeHlsAdapter();
			bridgeDelegateEvents(delegate, this);
			if (this.#isUserStreamType) delegate.streamType = this.#streamType;
			delegate.preload = this.#preload;
			if (delegate instanceof SpfAdapter) {
				delegate.crossOrigin = this.#crossOrigin;
				if (this.#authorDisableRemotePlayback !== void 0) delegate.disableRemotePlayback = this.#authorDisableRemotePlayback;
			}
			this.#delegate = delegate;
			if (this.#mediaElement) this.#attachDelegate(this.#mediaElement);
			return delegate;
		}
		#destroyDelegate() {
			const wasSpf = this.#delegate instanceof SpfAdapter;
			this.#delegate?.destroy();
			this.#delegate = null;
			if (wasSpf && this.#mediaElement) super.disableRemotePlayback = this.#authorDisableRemotePlayback ?? false;
			if (!this.#isUserStreamType) this.#streamType = MediaStreamTypes.UNKNOWN;
		}
		/** Native playback takes a video adapter; it reads only what every media element has, so an `<audio>` plays too. */
		#attachDelegate(target) {
			this.#delegate?.attach(target);
		}
	}
	return SpfPlaybackImpl;
}
/**
* Whether a source is HLS, and so SPF's to play. An explicit `type` decides on its own — the author said what the
* source is. Without one, a URL with a known extension is what its extension says, and one without
* (`stream.mux.com/<id>`) is HLS.
*/
function isHlsSource(src, type) {
	if (type) return adapterTypeForMimeType(type) === "hls";
	const mimeType = resolveMimeType(src);
	return !mimeType || adapterTypeForMimeType(mimeType) === "hls";
}
/**
* Re-dispatch the delegate's events on the host, as `bridgeEvents` does, minus `sourcechange`: the host announces its
* own source, and SPF announcing the source handed down to it would fire the event twice.
*/
function bridgeDelegateEvents(delegate, host) {
	delegate.dispatchEvent = (event) => event.type === "sourcechange" || host.dispatchEvent(new event.constructor(event.type, event));
}

//#endregion
export { MUX_ALTERNATIVE_MEDIA_SUGGESTION as n, MuxMixin as r, SpfPlaybackMixin as t };
//# sourceMappingURL=playback-BWxPfUB4.js.map