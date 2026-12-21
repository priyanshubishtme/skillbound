"use client";

import { useEffect } from "react";

export function StoryMotion() {
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    const desktop = "(min-width: 860px) and (prefers-reduced-motion: no-preference)";

    async function setup() {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"), import("gsap/ScrollTrigger"), import("lenis"),
      ]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add(desktop, () => {
        const lenis = new Lenis({ autoRaf: true, anchors: true, duration: .85 });
        lenis.on("scroll", ScrollTrigger.update);
        gsap.timeline({
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: .4 },
        })
          .to(".desk", { xPercent: -6, rotation: -2 }, 0)
          .to(".portrait", { xPercent: 6, rotation: 2 }, 0);
        gsap.fromTo(".ribbon svg", { clipPath: "inset(0 95% 0 0)" }, {
          clipPath: "inset(0 0% 0 0)",
          scrollTrigger: { trigger: ".ribbon", start: "top bottom", end: "center 55%", scrub: true },
        });
        gsap.from(".step", {
          y: 16, opacity: 0, stagger: .11, duration: .45,
          scrollTrigger: { trigger: ".steps", start: "top 90%", once: true },
        });
        return () => lenis.destroy();
      });
      cleanup = () => media.revert();
    }
    const screen = matchMedia(desktop);
    const activate = () => {
      if (!screen.matches) return;
      screen.removeEventListener("change", activate);
      void setup();
    };
    screen.addEventListener("change", activate);
    activate();
    return () => {
      disposed = true;
      screen.removeEventListener("change", activate);
      cleanup();
    };
  }, []);
  return null;
}
