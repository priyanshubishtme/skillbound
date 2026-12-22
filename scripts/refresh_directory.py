"""Run after npm ci in frontend. Read only the public leaderboard, never /search or /api/."""
import json
import sys
from html.parser import HTMLParser
import re
import subprocess
import time
from xml.etree import ElementTree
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


def sitemap_links(robots):
    index = "sitemap.xml"
    if not robots.can_fetch(AGENT, URL+index):
        raise RuntimeError("Sitemap unavailable")
    links = set()
    for loc in ElementTree.fromstring(get(index, 100000)).iterfind(".//{*}loc"):
        url = loc.text or ""
        path = url.removeprefix(URL)
        if not re.fullmatch(r"sitemap-skills-\d+\.xml", path) or not robots.can_fetch(AGENT, url):
            continue
        time.sleep(1)
        for item in ElementTree.fromstring(get(path, 5000000)).iterfind(".//{*}loc"):
            value = (item.text or "").removeprefix(URL)
            if (re.fullmatch(r"[\w-]{1,70}/[\w.-]{1,90}/[\w-]{1,100}", value, re.ASCII)
                    and not value.startswith("site/") and value.split("/")[1] not in (".", "..")):
                links.add(value)
    return sorted(links)


def leaderboard(hosted):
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
    page = get("", 4000000)
    if hosted:
        hrefs = []

        class Parser(HTMLParser):
            def handle_starttag(self, tag, attrs):
                href = dict(attrs).get("href")
                if tag == "a" and href:
                    hrefs.append(href)

        parser = Parser()
        parser.feed(page)
        parser.close()
    else:
        result = subprocess.run(["node", "-e", script], input=page.encode(),
                                cwd=ROOT / "frontend", capture_output=True, check=True, timeout=40)
        hrefs = json.loads(result.stdout)
    links = sorted({href[1:] for href in hrefs
                    if re.fullmatch(r"/[\w-]{1,70}/[\w.-]{1,90}/[\w-]{1,100}", href, re.ASCII)
                    and not href.startswith("/site/") and href.split("/")[2] not in (".", "..")})
    if not links:
        raise ValueError("No directory links detected. Keeping previous snapshot.")
    return links, robots


def refresh():
    hosted = "--json" in sys.argv
    if "--preview" in sys.argv:
        links, _ = leaderboard(hosted)
        print(json.dumps(links))
        return
    if not hosted and OUTPUT.exists() and time.time() - OUTPUT.stat().st_mtime < 3600:
        print("Using recent directory snapshot.")
        return
    links, robots = leaderboard(hosted)
    full = sitemap_links(robots)
    if not full:
        raise ValueError("Missing skills sitemap. Keeping previous snapshot.")
    if hosted:
        print(json.dumps(dict(links=full, leaders=links, saved=int(time.time()))))
        return
    write_index(ROOT / "backend" / "sitemap.json", full)
    write_index(OUTPUT, links)
    print("Indexed", len(full), "sitemap and", len(links), "leaderboard links")


def write_index(output, links):
    temp = output.with_suffix(".tmp")
    temp.write_text(json.dumps(links)+"\n", encoding="utf8")
    temp.replace(output)


if __name__ == "__main__":
    refresh()
