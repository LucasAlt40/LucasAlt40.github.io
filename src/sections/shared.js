import { h } from "../core/dom.js";

export const tagList = (tags, className = "tags") => h("ul", { class: `${className} mono` }, tags.map((tag) => h("li", { text: tag })));

export const externalLink = (href, text, className) => h("a", { class: className, href, target: "_blank", rel: "noopener noreferrer", text });

export const textList = (items, className) => items.map((text) => h("li", { class: className, text }));
