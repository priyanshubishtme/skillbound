"""Run manually or on a schedule. Only metadata, never upstream skill bodies, is tracked."""
import json
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")
SOURCES = {
    "anthropics/skills": {
        "frontend-design": ("Web design", "Design and implement distinctive frontend layouts."),
        "doc-coauthoring": ("Writing", "Collaborate on structured documents and proposals."),
        "brand-guidelines": ("Marketing", "Apply Anthropic brand colors and typography."),
        "webapp-testing": ("Coding", "Check local web apps using Playwright."),
        "theme-factory": ("UI", "Apply visual themes to artifacts."),
        "internal-comms": ("Writing", "Draft internal announcements and project updates."),
        "algorithmic-art": ("Other", "Explore generative visuals using code."),
    },
    "openai/skills": {
        "figma-implement-design": ("UI", "Turn Figma designs into frontend code."),
        "figma-create-design-system-rules": ("UX", "Document Figma design conventions."),
        "gh-fix-ci": ("Coding", "Investigate failing GitHub Actions checks."),
        "jupyter-notebook": ("Data", "Create notebooks for data analysis and experiments."),
        "notion-research-documentation": ("Research", "Synthesize research from Notion pages."),
        "notion-meeting-intelligence": ("Writing", "Prepare meetings with Notion context."),
        "playwright": ("UX", "Inspect web interactions through browser automation."),
        "define-goal": ("Problem solving", "Define a clear goal for an agent."),
    },
    "vercel-labs/agent-skills": {
        "react-best-practices": ("Coding", "Improve React and Next.js rendering performance."),
        "web-design-guidelines": ("Web design", "Check UI code against web design guidelines."),
        "composition-patterns": ("Coding", "Organize reusable React components."),
        "react-native-skills": ("UI", "Improve React Native mobile apps."),
    },
    "NVIDIA/skills": {
        "deepstream-profile-pipeline": ("Data", "Profile a DeepStream video analysis pipeline."),
        "nsight-port-cpu-to-gpu": ("Problem solving", "Plan CPU to GPU performance work."),
    },
}


def snapshot():
    headers = {}
    if token := os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + token
    with httpx.Client(headers=headers, timeout=25) as client:
        for repo, skills in SOURCES.items():
            base = "https://api.github.com/repos/" + repo
            info = client.get(base).raise_for_status().json()
            tree = client.get(base + "/git/trees/main?recursive=1").raise_for_status().json()
            files = {item["path"]: item for item in tree["tree"]}
            for name, (category, description) in skills.items():
                path = ("skills/.curated/" if repo == "openai/skills" else "skills/") + name
                blob = files[path + "/SKILL.md"]
                yield dict(id=repo.split("/")[0] + "-" + name, name=name, source=repo,
                           category=category, description=description, path=path,
                           revision=tree["sha"], hash=blob["sha"], route="GitHub snapshot",
                           license="Verify upstream", stars=info["stargazers_count"],
                           updated=info["pushed_at"][:10],
                           url=f"https://github.com/{repo}/tree/{tree['sha']}/{path}")


if __name__ == "__main__":
    target = ROOT / "official.json"
    temp = target.with_suffix(".tmp")
    temp.write_text("[\n" + ",\n".join(json.dumps(row, separators=(",", ":")) for row in snapshot()) + "\n]\n", encoding="utf8")
    temp.replace(target)
