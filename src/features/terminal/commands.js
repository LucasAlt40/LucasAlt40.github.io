import { formatDuration, monthsBetween } from "../../lib/dates.js";

const CAREER_START = "2021-11";

const shortHash = (text) => {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash.toString(16).padStart(7, "0").slice(0, 7);
};

const yearRange = (item, presentLabel) => `${item.start.slice(0, 4)}–${item.end ? item.end.slice(0, 4) : presentLabel}`;

/**
 * Comandos do mini terminal (padrão Command): cada comando é um objeto com nome,
 * apelidos e run(contexto). Para criar um novo, basta adicionar um item à lista.
 * Com `takesArgs`, o que vem depois do nome chega em `args` ("echo oi" → "oi").
 *
 * Contexto: { text, dict, lang, args, history, out, app, links }
 */
export const COMMANDS = [
  { name: "help", aliases: ["ajuda", "?"], run: ({ text, out }) => out.lines(text.help) },
  { name: "whoami", aliases: ["quemsou"], run: ({ text, out }) => out.lines(text.whoami) },
  {
    name: "now",
    aliases: ["agora", "cat agora.txt", "cat now.txt"],
    run: ({ text, out }) => out.lines(text.boot.slice(1, 4).map(([, line]) => line)),
  },
  { name: "arch", aliases: ["arquitetura", "architecture"], run: ({ text, out }) => out.lines(text.arch) },
  { name: "projects", aliases: ["projetos", "ls"], run: ({ text, out }) => out.lines(text.projects) },
  {
    name: "experience",
    aliases: ["experiencia", "experiência", "exp", "carreira", "career"],
    run: ({ dict, out }) => out.lines(dict.experience.map((job) => `${yearRange(job, dict.ui.present).padEnd(11)} ${job.company} · ${job.role}`)),
  },
  {
    name: "education",
    aliases: ["formacao", "formação"],
    run: ({ dict, out }) => out.lines(dict.education.map((item) => `${yearRange(item, dict.ui.present).padEnd(11)} ${item.course}`)),
  },
  { name: "stack", aliases: ["skills"], run: ({ text, out }) => out.lines(text.stack) },
  {
    name: "contact",
    aliases: ["contato"],
    run: ({ out, links }) => out.lines([links.email, links.linkedin.replace("https://www.", ""), links.github.replace("https://", "")]),
  },
  {
    name: "email",
    aliases: ["mail"],
    run: ({ text, out, app, links }) => {
      out.line(text.opening + links.email);
      app.open(`mailto:${links.email}`);
    },
  },
  {
    name: "github",
    aliases: ["gh"],
    run: ({ text, out, app, links }) => {
      out.line(text.opening + links.github.replace("https://", ""));
      app.open(links.github);
    },
  },
  {
    name: "linkedin",
    aliases: ["in"],
    run: ({ text, out, app, links }) => {
      out.line(text.opening + links.linkedin.replace("https://www.", ""));
      app.open(links.linkedin);
    },
  },
  {
    name: "cv",
    aliases: ["curriculo", "currículo", "resume"],
    run: ({ text, out, app, links, lang }) => {
      out.highlight(text.cv);
      app.download(links.cv[lang]);
    },
  },
  {
    name: "uptime",
    run: ({ text, out, lang }) => out.line(text.uptime + formatDuration(monthsBetween(CAREER_START, null), lang)),
  },
  {
    name: "date",
    aliases: ["data"],
    run: ({ out, lang }) => out.line(new Intl.DateTimeFormat(lang === "en" ? "en-US" : "pt-BR", { dateStyle: "full", timeStyle: "short" }).format(new Date())),
  },
  { name: "pwd", run: ({ out }) => out.line("/home/lucas/portfolio") },
  { name: "echo", takesArgs: true, run: ({ args, out }) => out.line(args) },
  {
    name: "history",
    aliases: ["historico", "histórico"],
    run: ({ history, out }) => out.lines(history.map((entry, index) => `${String(index + 1).padStart(3)}  ${entry}`)),
  },
  {
    name: "fortune",
    aliases: ["dica", "sorte"],
    run: ({ text, out }) => out.highlight(text.fortunes[Math.floor(Math.random() * text.fortunes.length)]),
  },
  { name: "coffee", aliases: ["cafe", "café"], run: ({ text, out }) => out.lines(text.coffee) },
  { name: "ping", run: ({ text, out }) => out.line(text.ping) },
  { name: "vim", aliases: ["vi", "nano", "emacs"], run: ({ text, out }) => out.lines(text.vim) },
  {
    name: "git",
    takesArgs: true,
    run: ({ args, text, dict, out }) => {
      if (args === "log") {
        out.lines(dict.experience.map((job) => `${shortHash(job.company)} ${text.gitJoined} ${job.company} (${job.start.slice(0, 4)})`));
      } else if (args === "status") {
        out.lines(text.gitStatus);
      } else {
        out.line(text.gitHelp);
      }
    },
  },
  {
    name: "lang",
    aliases: ["idioma", "language"],
    takesArgs: true,
    run: ({ args, lang, app }) => app.setLang(args === "pt" || args === "en" ? args : lang === "pt" ? "en" : "pt"),
  },
  { name: "theme", aliases: ["tema"], run: ({ text, out, app }) => out.line(app.toggleTheme() === "dark" ? text.themeDark : text.themeLight) },
  { name: "color", aliases: ["cor"], run: ({ text, out, app }) => out.line(text.color + app.nextAccent()) },
  { name: "inspect", aliases: ["inspecionar"], run: ({ text, out, app }) => out.line(app.toggleInspect() ? text.inspectOn : text.inspectOff) },
  {
    name: "fullscreen",
    aliases: ["telacheia", "tela cheia", "max", "full"],
    run: ({ text, out, app }) => out.line(app.toggleFullscreen() ? text.fullOn : text.fullOff),
  },
  {
    name: "exit",
    aliases: ["sair", "quit", ":q", ":q!"],
    run: ({ text, out, app }) => out.line(app.exitFullscreen() ? text.fullOff : text.exit),
  },
  {
    name: "ranking",
    aliases: ["placar", "leaderboard"],
    async run({ text, out, app }) {
      const entries = await app.leaderboard();
      if (!entries.length) return out.line(text.rankingEmpty);
      out.highlight(text.ranking);
      out.lines(entries.slice(0, 5).map((entry, index) => `${index + 1}. ${entry.name}  ${entry.score} pts`));
    },
  },
  {
    name: "play",
    aliases: ["jogar", "bug-hunt", "./bug-hunt.sh"],
    run: ({ text, out, app }) => {
      out.highlight(text.play);
      app.exitFullscreen();
      app.openGame();
    },
  },
  { name: "hire", aliases: ["sudo contratar-lucas", "sudo hire-lucas", "contratar"], run: ({ text, out }) => out.lines(text.hire) },
  { name: "rm -rf /", aliases: ["sudo rm -rf /", "rm -rf"], run: ({ text, out }) => out.lines(text.rmrf) },
  { name: "sudo", takesArgs: true, run: ({ text, out }) => out.line(text.sudo) },
  { name: "clear", aliases: ["limpar", "cls"], run: ({ out }) => out.clear() },
];

export const normalizeCommand = (raw) => String(raw ?? "").trim().toLowerCase().replace(/\s+/g, " ");

export function createRegistry(commands = COMMANDS) {
  const byName = new Map();
  for (const command of commands) {
    for (const name of [command.name, ...(command.aliases ?? [])]) {
      if (byName.has(name)) throw new Error(`Comando duplicado: ${name}`);
      byName.set(name, command);
    }
  }

  /** Nome exato primeiro; senão, a primeira palavra, se o comando aceitar argumentos. */
  const parse = (raw) => {
    const input = normalizeCommand(raw);
    const exact = byName.get(input);
    if (exact) return { command: exact, args: "" };
    const [head, ...rest] = input.split(" ");
    const command = byName.get(head);
    return command?.takesArgs ? { command, args: rest.join(" ") } : { command: null, args: "" };
  };

  const names = [...byName.keys()].sort();

  return {
    parse,
    resolve: (raw) => parse(raw).command,
    complete: (prefix) => {
      const start = normalizeCommand(prefix);
      return start ? names.filter((name) => name.startsWith(start)) : [];
    },
  };
}
