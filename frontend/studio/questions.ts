export const questions = [
  ["goal","What are you working on?",["Web design","UI","UX","Coding","Research","Problem solving","Data","Writing","Marketing","Other"]],
  ["task","What do you want to receive?",[]],
  ["agent","Which agent will use it?",["Claude Code","Cursor","Codex","Other"]],
  ["level","How familiar are you with this task?",["Beginner","Intermediate","Advanced"]],
  ["style","How should your agent explain its work?",["Concise","Step by step","Detailed with examples"]],
  ["tools","Which connections can it use?",["None","GitHub","AI API","Other tools"]],
  ["rule","What should it never do?",["Change files without asking","Share private data","Make purchases"]],
] as const;

export const follow:Record<string,string[]> = {
  "Web design":["Landing page","Dashboard","Online store"],
  UI:["Typography","Components","Accessibility"],
  UX:["Navigation","Onboarding","Usability"],
  Coding:["Review a diff","Fix a bug","Write tests"],
  Research:["Compare sources","Check facts","Literature review","User interviews","Market research","Survey design","Experiment design","Citation audit","Policy evidence","Paper analysis","Research synthesis","Data analysis","Competitive analysis"],
  "Problem solving":["Choose an option","Find a root cause"],
  Data:["Audit a spreadsheet","Compare trends"],
  Writing:["Meeting notes","Article","Documentation"],
  Marketing:["Campaign","Positioning","Social copy"],
};

export const stages = [
  ["Your goal","Choose a type of work"],
  ["Deliverable","Describe the finished result"],
  ["Your agent","Choose where it will run"],
  ["Experience","Set the level of detail"],
  ["Quality","Define what counts as done"],
  ["Connections","Allow specific tools"],
  ["Boundaries","Set firm limits"],
  ["Review","Check your answers"],
];
export const outcomes:Record<string,string[]> = {
  "Web design":["Responsive code","Design brief","Wireframe"],
  UI:["Component spec","Visual audit","Design system"],
  UX:["User journey","Usability report","Flow diagram"],
  Research:["Source comparison","Cited report","Reading list"],
  Coding:["Patch","Code review","Test suite"],
  Data:["Clean table","Chart","Analysis notebook"],
  Marketing:["Campaign calendar","Product copy","Launch plan"],
  Writing:["Action list","Edited draft","Article outline"],
  "Problem solving":["Decision matrix","Recommendation","Step-by-step plan"],
};
export const icons=[
  "M3 4h18v16H3zM3 9h18M11 9v11",
  "M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z",
  "M6 3l13 10-6 1-3 6z",
  "M8 6l-6 6 6 6m8-12 6 6-6 6m-2-15-4 18",
  "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0zm-2 5 7 7",
  "M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8zM10 21h4",
  "M4 20V9h3v11zm7 0V3h3v17zm7 0v-7h3v7z",
  "M5 16 17 4l3 3L8 19l-5 2zM14 7l3 3",
  "M3 9h6l11-5v16L9 15H3zM7 15l2 6",
  "M4 12h.5m7 0h.5m7 0h.5",
];
