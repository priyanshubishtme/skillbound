export const pages = ["find","library","scan","build","test","prompts","brief","design","research","reports","settings","dashboard","account"] as const;
export type Page = typeof pages[number];

export const toolNames:Record<Page,string>={
  find:"Find a skill",library:"Library",scan:"Scan",build:"Build",test:"Test",
  prompts:"Prompt templates",brief:"Write a prompt",design:"Design brief",
  research:"Research",reports:"Phishing",settings:"Settings",dashboard:"Dashboard",account:"Account"
};
export function toolHeading(page:Page){
  if(page==="reports")return "Phishing reports";
  if(page==="research")return "Research gallery";

  return toolNames[page];
}
