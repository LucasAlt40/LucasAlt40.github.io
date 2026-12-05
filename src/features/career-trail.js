import { $, $$, svg } from "../core/dom.js";

const HEAD_AT_VIEWPORT = 0.62;
const EASING = 0.14;
const MOBILE_BREAKPOINT = 700;
const MOBILE_LANE = 36;
const LANE_PADDING = 14;
const CUBIC_MAX_OFFSET = 0.75;
const CONTROL_POINT_SPREAD = 0.38;

/**
 * Liga os nós da trajetória com uma linha sinuosa e a desenha conforme a rolagem,
 * do "você está aqui" até o ponto de partida. O trecho até o próximo passo fica pontilhado.
 */
export class CareerTrail {
  #stops = [];
  #ys = [];
  #nodes = [];
  #total = 0;
  #shown = 0;
  #target = 0;
  #frame = 0;

  constructor(container, { reducedMotion }) {
    this.container = container;
    this.reducedMotion = reducedMotion;
    this.base = $(".trail__base", container);
    this.line = $(".trail__line", container);
    this.svg = $(".trail__svg", container);
    this.head = svg("circle", { class: "trail__head", r: 6 });
    this.svg.append(this.head);

    window.addEventListener("scroll", () => this.#follow(), { passive: true });
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.refresh(), 120);
    });
    document.fonts?.ready.then(() => this.refresh());
  }

  /** Recalcula o caminho; chamar sempre que os itens forem renderizados de novo. */
  refresh() {
    const box = this.container.getBoundingClientRect();
    this.#nodes = $$(".job__node", this.container).reverse();
    if (!this.#nodes.length || !box.width) return;

    const points = this.#nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - box.left, y: rect.top + rect.height / 2 - box.top };
    });
    this.svg.setAttribute("width", box.width);
    this.svg.setAttribute("height", box.height);
    this.svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);

    const paths = this.#buildPaths(points, this.#bend(box.width));
    const full = paths.at(-1);
    this.base.setAttribute("d", full);
    this.#stops = [0, ...paths.slice(1).map((d) => this.#lengthOf(d))];
    this.line.setAttribute("d", paths.length > 2 ? paths.at(-2) : full);
    this.#total = this.line.getTotalLength();
    this.#ys = points.map((point) => point.y);
    this.line.style.strokeDasharray = `${this.#total} ${this.#total}`;
    this.#paint(this.#shown);
    this.#follow();
  }

  /** A curva só balança dentro do corredor central: num cubic, o desvio máximo é ~0,75 × bend. */
  #bend(width) {
    const lane = width < MOBILE_BREAKPOINT ? MOBILE_LANE : parseFloat(getComputedStyle(this.container).getPropertyValue("--lane")) || 120;
    return Math.max(8, (lane / 2 - LANE_PADDING) / CUBIC_MAX_OFFSET);
  }

  /** Caminhos acumulados: paths[i] vai do primeiro ponto até o ponto i. */
  #buildPaths(points, bend) {
    let d = `M${points[0].x} ${points[0].y}`;
    const paths = [d];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const side = i % 2 ? 1 : -1;
      const spread = (a.y - b.y) * CONTROL_POINT_SPREAD;
      d += ` C${a.x + bend * side} ${a.y - spread} ${b.x + bend * side} ${b.y + spread} ${b.x} ${b.y}`;
      paths.push(d);
    }
    return paths;
  }

  #lengthOf(d) {
    this.line.setAttribute("d", d);
    return this.line.getTotalLength();
  }

  /** Comprimento aceso (a partir do topo) quando a "caneta" está na altura y. */
  #lengthAtY(y) {
    const ys = this.#ys;
    const current = ys.length - 2;
    if (current < 0 || y <= ys[current]) return 0;
    if (y >= ys[0]) return this.#total;
    for (let i = 0; i < current; i++) {
      if (y <= ys[i] && y >= ys[i + 1]) {
        const progress = (ys[i] - y) / (ys[i] - ys[i + 1]);
        return this.#total - (this.#stops[i] + progress * (this.#stops[i + 1] - this.#stops[i]));
      }
    }
    return 0;
  }

  #follow() {
    if (!this.#total) return;
    if (this.reducedMotion) return this.#paint(this.#total);
    const top = this.container.getBoundingClientRect().top;
    this.#target = Math.max(this.#target, this.#lengthAtY(innerHeight * HEAD_AT_VIEWPORT - top));
    this.#frame ||= requestAnimationFrame(this.#ease);
  }

  #ease = () => {
    const distance = this.#target - this.#shown;
    if (Math.abs(distance) < 0.5) {
      this.#paint(this.#target);
      this.#frame = 0;
      return;
    }
    this.#paint(this.#shown + distance * EASING);
    this.#frame = requestAnimationFrame(this.#ease);
  };

  #paint(shown) {
    if (!this.#total) return;
    this.#shown = Math.max(0, Math.min(this.#total, shown));
    const from = this.#total - this.#shown;
    this.line.style.strokeDashoffset = String(-from);
    const point = this.line.getPointAtLength(from);
    this.head.setAttribute("cx", point.x);
    this.head.setAttribute("cy", point.y);
    this.head.classList.toggle("is-on", this.#shown > 2 && this.#shown < this.#total - 2);
    this.#nodes.forEach((node, index) => {
      const item = node.closest(".job");
      if (!item.classList.contains("job--future")) item.classList.toggle("is-reached", this.#stops[index] >= from - 1);
    });
  }
}
