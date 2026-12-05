import { $$ } from "../core/dom.js";

/** Revela os elementos .reveal quando entram na tela (uma vez só). */
export function createRevealer({ reducedMotion }) {
  const show = (node) => node.classList.add("is-in");
  const observer =
    !reducedMotion && "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              show(entry.target);
              observer.unobserve(entry.target);
            }
          },
          { rootMargin: "0px 0px -8% 0px" },
        )
      : null;

  return {
    observe(scope = document) {
      for (const node of $$(".reveal:not(.is-in)", scope)) {
        if (observer) observer.observe(node);
        else show(node);
      }
    },
  };
}
