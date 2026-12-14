import type { SiteConfig } from "@/types";
import type { AstroExpressiveCodeOptions } from "astro-expressive-code";

export const siteConfig: SiteConfig = {
	// Used as both a meta property (src/components/BaseHead.astro L:31 + L:49) & the generated satori png (src/pages/og-image/[slug].png.ts)
	author: "Rafal Wilinski",
	// Date.prototype.toLocaleDateString() parameters, found in src/utils/date.ts.
	date: {
		locale: "en-GB",
		options: {
			day: "numeric",
			month: "short",
			year: "numeric",
		},
	},
	// Meta property used as the default description meta property
	description: "My musings about Applied AI, LLMs, RAGs and agents",
	// HTML lang property, found in src/layouts/Base.astro L:18
	lang: "en-GB",
	// Meta property, found in src/components/BaseHead.astro L:42
	ogLocale: "en_GB",
	// Option to sort posts by updatedDate if set to true (if property exists). Default (false) will sort by publishDate
	sortPostsByUpdatedDate: false,
	// Meta property used to construct the meta title property, found in src/components/BaseHead.astro L:11
	title: "rwilinski.ai",
	webmentions: {
		// Webmention.io API endpoint. Get your own here: https://webmention.io/, and follow this blog post: https://astro-cactus.chriswilliams.dev/posts/webmentions/
		link: "https://webmention.io/rwilinski.ai/webmention",
	},
};

// Used to generate links in both the Header & Footer.
export const menuLinks: { path: string; title: string }[] = [
	{
		path: "/",
		title: "Home",
	},
	{
		path: "/posts/",
		title: "Blog",
	},
	{
		path: "/consulting/",
		title: "Consulting",
	},
];

// https://expressive-code.com/reference/configuration/
const codeFont = '"IBM Plex Mono", ui-monospace, monospace';
export const expressiveCodeOptions: AstroExpressiveCodeOptions = {
	defaultProps: { wrap: true },
	styleOverrides: {
		borderColor: ({ theme }) => (theme.type === "dark" ? "#3c3c3c" : "#d8d8d8"),
		borderRadius: "0px",
		borderWidth: "1px",
		codeBackground: ({ theme }) => (theme.type === "dark" ? "#1b1b1b" : "#f7f7f7"),
		codeFontFamily: codeFont,
		codeFontSize: "clamp(0.8125rem, 1.4vw, 0.875rem)",
		codeLineHeight: "1.6",
		codePaddingInline: "clamp(0.75rem, 2vw, 1.125rem)",
		frames: {
			editorActiveTabBackground: "transparent",
			editorActiveTabBorderColor: "transparent",
			editorActiveTabForeground: ({ theme }) => (theme.type === "dark" ? "#c0c0c0" : "#505050"),
			editorActiveTabIndicatorHeight: "0px",
			editorTabBarBackground: "transparent",
			editorTabBarBorderBottomColor: ({ resolveSetting }) => resolveSetting("borderColor"),
			editorTabBarBorderColor: ({ resolveSetting }) => resolveSetting("borderColor"),
			frameBoxShadowCssValue: "none",
		},
		uiFontFamily: codeFont,
		uiFontSize: "0.78rem",
		uiLineHeight: "1.5",
		uiPaddingBlock: "0.6rem",
		uiPaddingInline: "clamp(0.75rem, 2vw, 1.125rem)",
	},
	themeCssSelector(theme, { styleVariants }) {
		// If one dark and one light theme are available
		// generate theme CSS selectors compatible with cactus-theme dark mode switch
		if (styleVariants.length >= 2) {
			const baseTheme = styleVariants[0]?.theme;
			const altTheme = styleVariants.find((v) => v.theme.type !== baseTheme?.type)?.theme;
			if (theme === baseTheme || theme === altTheme) return `[data-theme='${theme.type}']`;
		}
		// return default selector
		return `[data-theme="${theme.name}"]`;
	},
	// One dark, one light theme => https://expressive-code.com/guides/themes/#available-themes
	themes: ["github-dark", "github-light"],
	useThemedScrollbars: false,
};
