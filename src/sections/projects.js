import { $, h, mount } from "../core/dom.js";
import { externalLink, tagList, textList } from "./shared.js";

export function renderFeaturedProject(article, project) {
  const field = (name) => $(`[data-project="${name}"]`, article);
  field("name").textContent = project.name;
  field("tagline").textContent = project.tagline;
  field("description").textContent = project.description;
  field("role").textContent = project.myRole;
  field("url").textContent = project.urlLabel;
  mount(field("tags"), textList(project.tags));
  mount(field("highlights"), textList(project.highlights));
  field("image").alt = project.alt;
  for (const link of [field("link"), field("shot")]) link.href = project.url;
  field("shot").setAttribute("aria-label", project.name);
}

export function renderSideProjects(list, projects, ui) {
  mount(
    list,
    projects.map((project) => {
      const hasNote = project.links.some((link) => link.note);
      return h("li", {}, [
        h("article", { class: "side reveal" }, [
          h("a", { class: "side__shot", href: project.links[0].url, target: "_blank", rel: "noopener noreferrer", "aria-label": project.name }, [
            h("img", { class: "lift", src: project.image, alt: project.alt, loading: "lazy", decoding: "async" }),
          ]),
          h("p", { class: "mono muted", text: project.status }),
          h("h3", { class: "h3", text: project.name }),
          h("p", { class: "side__tagline", text: project.tagline }),
          h("p", { class: "body", text: project.description }),
          tagList(project.tags),
          h(
            "ul",
            { class: "side__links" },
            project.links.map((link) => h("li", {}, [externalLink(link.url, `${link.label}${link.note ? " *" : ""} ↗`, "link-strong")])),
          ),
          hasNote && h("p", { class: "side__note", text: `* ${ui.videoNote}` }),
        ]),
      ]);
    }),
  );
}
