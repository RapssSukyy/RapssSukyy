"""Render public project statistics for the RapssSukyy profile repository."""
import argparse
import base64
from collections import Counter
import html
import json
import os
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

OWNER = "RapssSukyy"
REPOSITORY = f"{OWNER}/{OWNER}"
ASSET = "assets/profile-stats.svg"
API = "https://api.github.com"
PALETTE = {"CSS": "#A78BFA", "Blade": "#F87171", "HTML": "#FB923C",
           "JavaScript": "#FACC15", "PHP": "#818CF8", "Python": "#38BDF8",
           "TypeScript": "#60A5FA", "Other": "#94A3B8"}


def api_request(path, token=None, payload=None):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "RapssSukyy-profile-stats",
               "X-GitHub-Api-Version": "2022-11-28"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = None if payload is None else json.dumps(payload).encode()
    if data is not None:
        headers["Content-Type"] = "application/json"
    request = Request(API + path, data=data, headers=headers,
                      method="GET" if data is None else "PUT")
    with urlopen(request, timeout=25) as response:
        return json.load(response)


def public_repositories():
    result = []
    for page in range(1, 21):
        # Unauthenticated public reads; never request private repositories.
        repos = api_request(f"/users/{OWNER}/repos?type=owner&per_page=100&page={page}")
        if not isinstance(repos, list):
            raise ValueError("Unexpected public repository response")
        result.extend(repos)
        if len(repos) < 100:
            return result
    raise ValueError("Repository pagination limit reached")


def summarize(repos):
    selected = [
        r for r in repos
        if r.get("private") is False and not r.get("fork") and not r.get("archived")
        and str(r.get("full_name", "")).lower().startswith(OWNER.lower() + "/")
        and str(r.get("full_name", "")).lower() != REPOSITORY.lower()
    ]
    counts = Counter(str(r.get("language") or "Other") for r in selected)
    ordered = sorted(counts.items(), key=lambda x: (-x[1], x[0].lower()))
    if len(ordered) > 6:
        leading = [item for item in ordered if item[0] != "Other"][:5]
        remaining = sum(counts.values()) - sum(n for _, n in leading)
        ordered = leading + [("Other", remaining)]
    return len(selected), len([x for x in counts if x != "Other"]), ordered


def render(repos):
    total, language_count, counts = summarize(repos)
    items = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="284" viewBox="0 0 1100 284" role="img" aria-labelledby="title desc">',
        '<title id="title">Public project statistics</title>',
        f'<desc id="desc">{total} active public projects, {language_count} primary languages.</desc>',
        '<rect x="1" y="1" width="1098" height="282" rx="24" fill="#0F172A" stroke="#334155" stroke-width="2"/>',
        '<g font-family="Segoe UI, Arial, sans-serif">',
        '<text x="40" y="47" font-size="27" font-weight="700" fill="#F8FAFC">Public project statistics</text>',
        '<line x1="460" y1="79" x2="460" y2="245" stroke="#334155" stroke-width="2"/>',
        f'<text x="40" y="153" font-size="68" font-weight="700" fill="#81F2D4">{total}</text>',
        '<text x="40" y="187" font-size="20" fill="#CBD5E1">Public projects</text>',
        f'<text x="254" y="153" font-size="68" font-weight="700" fill="#7DD3FC">{language_count}</text>',
        '<text x="254" y="187" font-size="20" fill="#CBD5E1">Primary languages</text>',
        '<text x="495" y="95" font-size="23" font-weight="600" fill="#F8FAFC">Projects by primary language</text>',
        '<rect x="495" y="118" width="565" height="18" rx="9" fill="#26364B"/>',
        '<clipPath id="bar"><rect x="495" y="118" width="565" height="18" rx="9"/></clipPath>',
        '<g clip-path="url(#bar)">',
    ]
    x = 495.0
    width = 565.0
    for name, count in counts:
        segment = width * count / total if total else 0
        color = PALETTE.get(name, "#64748B")
        items.append(f'<rect x="{x:.3f}" y="118" width="{segment:.3f}" height="18" fill="{color}"/>')
        x += segment
    items.append('</g>')
    for i, (name, count) in enumerate(counts):
        col, row = i % 3, i // 3
        lx, ly = 495 + 190 * col, 176 + 43 * row
        short = name if len(name) <= 14 else name[:13] + "…"
        color = PALETTE.get(name, "#64748B")
        items.extend([
            f'<circle cx="{lx + 8}" cy="{ly - 6}" r="6" fill="{color}"/>',
            f'<text x="{lx + 22}" y="{ly}" font-size="18" fill="#E2E8F0">{html.escape(short)} · {count}</text>'
        ])
    if not counts:
        items.append('<text x="495" y="175" font-size="18" fill="#94A3B8">No public projects yet</text>')
    items.extend([
        '<text x="40" y="249" font-size="15" fill="#94A3B8">Public, owned, non-fork, non-archived projects. Profile repository excluded.</text>',
        '</g></svg>'
    ])
    return "\n".join(items) + "\n"


def publish(svg):
    if os.environ.get("GITHUB_REPOSITORY", "").lower() != REPOSITORY.lower():
        raise RuntimeError("Unexpected target repository")
    token = os.environ["GITHUB_TOKEN"]
    path = f"/repos/{REPOSITORY}/contents/{ASSET}"
    encoded = base64.b64encode(svg.encode()).decode()
    payload = {"message": "Refresh public project statistics", "content": encoded, "branch": "main"}
    try:
        existing = api_request(path + "?ref=main", token)
    except HTTPError as error:
        if error.code != 404:
            raise
    else:
        if base64.b64decode(existing["content"]) == svg.encode():
            print("Statistics unchanged; no commit needed.")
            return
        payload["sha"] = existing["sha"]
    api_request(path, token, payload)
    print("Public statistics updated.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, help="Local public repository fixture for offline rendering")
    parser.add_argument("--output", type=Path, default=Path(ASSET))
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    repos = json.loads(args.input.read_text()) if args.input else public_repositories()
    svg = render(repos)
    if args.publish:
        publish(svg)
    else:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(svg)
        print(f"Rendered {args.output}")


if __name__ == "__main__":
    main()
