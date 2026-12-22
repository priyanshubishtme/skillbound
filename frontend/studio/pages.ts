export const pages = ["find","library","scan","build","test","prompts","brief","design","research","reports","settings"] as const;
export type Page = typeof pages[number];
