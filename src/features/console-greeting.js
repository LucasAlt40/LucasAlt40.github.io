const ART = String.raw`
   _______________________
  |  ___________________  |
  | |                   | |
  | |   >_  ( o_o)      | |
  | |        <)  )>     | |
  | |         /  \      | |
  | |___________________| |
  |_______________________|
       _[_______]_
  ___[___________]___
 |   [_] [_] [_]  |__|
`;

/** Recado para quem abre o console do navegador. */
export function greetCurious(lang) {
  const message =
    lang === "en"
      ? ["Hey! What are you snooping around here for? 👀", "Since you're here: the code is at github.com/LucasAlt40 — and lucas.alt40@gmail.com is open for a chat."]
      : ["Ei! O que tu tá xeretando aqui? 👀", "Já que chegou até aqui: o código está em github.com/LucasAlt40 — e o lucas.alt40@gmail.com tá aberto pra conversa."];
  console.log(`%c${ART}`, "font-family: monospace; color: #e8501c; line-height: 1.2;");
  console.log(`%c${message[0]}`, "font: 700 16px system-ui, sans-serif; color: #e8501c;");
  console.log(`%c${message[1]}`, "font: 13px system-ui, sans-serif;");
}
