export const questions = [
  ["goal","What are you working on?",["Web design","UI","UX","Coding","Research","Problem solving","Data","Writing","Marketing","Other"]],
  ["task","What should the result look like?",[]],
  ["agent","Which agent will use it?",["Claude Code","Cursor","Codex","Other"]],
  ["level","How much guidance do you want?",["Beginner","Intermediate","Advanced"]],
  ["style","What does good look like?",["Concise","Step by step","Detailed with examples"]],
  ["tools","Which connections can it use?",["None","GitHub","AI API","Other tools"]],
  ["rule","What should it never do?",["Change files without asking","Share private data","Make purchases"]],
] as const;

export const follow:Record<string,string[]> = {
  "Web design":["Landing page","Dashboard","Online store"],
  UI:["Typography","Components","Accessibility"],
  UX:["Navigation","Onboarding","Usability"],
  Coding:["Review a diff","Fix a bug","Write tests"],
  Research:["Compare sources","Check facts","Literature review"],
  "Problem solving":["Choose an option","Find a root cause"],
  Data:["Audit a spreadsheet","Compare trends"],
  Writing:["Meeting notes","Article","Documentation"],
  Marketing:["Campaign","Positioning","Social copy"],
};
