import {Appearance} from "../components/Appearance";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "@fontsource-variable/caveat";
import "./globals.css";
import { brand } from "../config/brand";

export const metadata = {
  title: brand.name + " — Skills for AI agents",
  description: brand.description,
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Appearance/>{children}</body></html>;
}
