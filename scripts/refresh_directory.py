"""Run after npm ci in frontend. Read only the public leaderboard, never /search or /api/."""
import json
import re
import subprocess
import time
from pathlib import Path
from urllib.robotparser import RobotFileParser

import httpx

ROOT = Path(__file__).resolve().parents[1]
URL = "https://www.skills.sh/"
AGENT = "SkillboundDirectory/1.0"
OUTPUT = ROOT / "backend" / "directory.json"


def get(path, limit):
    with httpx.stream("GET", URL + path, headers={"User-Agent": AGENT}, timeout=20) as response:
        response.raise_for_status()
        data = bytearray()
        for chunk in response.iter_bytes(32768):
            data.extend(chunk)
            if len(data) > limit:
                raise ValueError("Directory response exceeds limit")
        return data.decode("utf8")


def refresh():
    if OUTPUT.exists() and time.time() - OUTPUT.stat().st_mtime < 3600:
        print("Using recent directory snapshot.")
        return
    robots = RobotFileParser()
    robots.parse(get("robots.txt", 100000).splitlines())
    if not robots.can_fetch(AGENT, URL):
        raise RuntimeError("Leaderboard crawling disabled by provider")
    # Do not execute page scripts, load assets, use browser cookies or follow links.
    script = """
    const {chromium}=require('playwright');
    (async()=>{
      const browser=await chromium.launch(process.platform==='win32'?{channel:'msedge'}:{});
      try {
        const page=await browser.newPage({javaScriptEnabled:false,offline:true,serviceWorkers:'block'});
        await page.route('**/*', route=>route.abort());
        await page.setContent(require('fs').readFileSync(0,'utf8'),{waitUntil:'domcontentloaded'});
        console.log(JSON.stringify(await page.locator('a[href]').evaluateAll(
          links=>links.map(a=>a.getAttribute('href')))));
      } finally {await browser.close()}
    })().catch(()=>process.exit(1));
    """
    result = subprocess.run(["node", "-e", script], input=get("", 4000000).encode(),
                            cwd=ROOT / "frontend", capture_output=True, check=True, timeout=40)
    links = sorted({href[1:] for href in json.loads(result.stdout)
                    if re.fullmatch(r"/[\w-]{1,70}/[\w.-]{1,90}/[\w-]{1,100}", href, re.ASCII)
                    and not href.startswith("/site/") and href.split("/")[2] not in (".", "..")})
    if not links:
        raise ValueError("No directory links detected. Keeping previous snapshot.")
    temp = OUTPUT.with_suffix(".tmp")
    temp.write_text(json.dumps(links)+"\n", encoding="utf8")
    temp.replace(OUTPUT)
    print("Indexed", len(links), "skill links")


if __name__ == "__main__":
    refresh()
