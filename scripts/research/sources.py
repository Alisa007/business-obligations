"""Read focused passages from public HTTPS sources, without storing documents."""
import argparse
import concurrent.futures
import http.client
import ipaddress
import json
import re
import socket
import subprocess
import sys
import textwrap
import threading
import time
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener, getproxies, proxy_bypass
from urllib.error import HTTPError

MAX_BYTES = 12 * 1024 * 1024
MAX_REDIRECTS = 4
TIMEOUT = 20
USER_AGENT = "BusinessObligations research (+https://github.com/Alisa007/business-obligations)"


def checked_url(url):
    target = urlsplit(url)
    if (
        target.scheme != "https" or not target.hostname or target.username is not None
        or target.password is not None or target.port not in (None, 443)
    ):
        raise ValueError("Only credential-free public HTTPS URLs on port 443 are supported")
    return target


def public_target(url):
    target = checked_url(url)
    addresses = socket.getaddrinfo(target.hostname, 443, type=socket.SOCK_STREAM)
    ips = list(dict.fromkeys(row[4][0] for row in addresses))
    if not ips or not all(ipaddress.ip_address(ip).is_global and not ipaddress.ip_address(ip).is_multicast for ip in ips):
        raise ValueError("Refusing non-public destination")
    return target, ips


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def via_proxy(url):
    # An explicitly selected, outbound-filtering HTTPS proxy resolves the destination.
    # Restrict this mode to government hostnames and official code publishers.
    target = checked_url(url)
    host = target.hostname.lower().rstrip(".")
    publishers = ("municode.com", "amlegal.com", "codepublishing.com", "ecode360.com")
    if not (host.endswith((".gov", ".us")) or any(
        host == domain or host.endswith("." + domain) for domain in publishers
    )):
        raise ValueError("Proxy mode requires a government or recognized code-publisher hostname")
    if proxy_bypass(target.hostname):
        raise ValueError("Configured proxy bypasses this host; retry without --trusted-proxy")
    proxy = getproxies().get("https")
    if not proxy:
        raise ValueError("No HTTPS proxy configured")
    opener = build_opener(ProxyHandler({"https": proxy}), NoRedirect())
    request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html,text/plain,application/pdf"})
    try:
        return opener.open(request, timeout=8)
    except HTTPError as response:
        return response


def download(url, trusted_proxy=False):
    """Validate and pin addresses on every hop; never send credentials or cookies."""
    current = url
    for hop in range(MAX_REDIRECTS + 1):
        connection = None
        response = None
        try:
            if trusted_proxy:
                response = via_proxy(current)
            else:
                target, addresses = public_target(current)
                path = target.path or "/"
                if target.query:
                    path += "?" + target.query
                # Keep the original TLS hostname, but connect only to a checked address.
                connection = http.client.HTTPSConnection(target.hostname, timeout=8)
                connection._create_connection = lambda _address, timeout, source_address: socket.create_connection(
                    (addresses[0], 443), timeout, source_address
                )
                connection.request("GET", path, headers={
                    "User-Agent": USER_AGENT, "Accept": "text/html,text/plain,application/pdf"
                })
                response = connection.getresponse()
            if response.status in (301, 302, 303, 307, 308):
                location = response.getheader("Location")
                if not location or hop == MAX_REDIRECTS:
                    raise ValueError("Missing redirect destination or too many redirects")
                current = urljoin(current, location)
                continue
            if response.status != 200:
                raise ValueError(f"HTTP {response.status}")
            content_type = response.getheader("Content-Type", "")
            if int(response.getheader("Content-Length", "0")) > MAX_BYTES:
                raise ValueError("Source exceeds size limit")
            body = response.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise ValueError("Source exceeds size limit")
            return current, content_type, body
        finally:
            if response is not None:
                response.close()
            if connection is not None:
                connection.close()
    raise ValueError("Too many redirects")


class VisibleText(HTMLParser):
    """Keep headings, paragraphs and table rows together; omit non-visible content."""
    BLOCKS = {"p", "div", "section", "article", "main", "li", "br", "tr", "dt", "dd",
              "h1", "h2", "h3", "h4", "h5", "h6", "table", "ul", "ol", "blockquote"}
    HIDDEN = {"script", "style", "noscript", "svg", "template", "head", "nav", "footer"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in self.HIDDEN:
            self.skip += 1
        if not self.skip:
            if tag in self.BLOCKS:
                self.parts.append("\n")
            elif tag in {"td", "th"}:
                self.parts.append(" | ")

    def handle_endtag(self, tag):
        if tag in self.HIDDEN:
            self.skip = max(0, self.skip - 1)
        if not self.skip and tag in self.BLOCKS:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)

    def text(self):
        return "".join(self.parts)


def lines(text):
    return [
        piece for line in text.splitlines()
        for piece in textwrap.wrap(" ".join(line.split()), width=320,
                                  break_long_words=False, break_on_hyphens=False)
    ]


def extract(body, content_type):
    if b"%PDF-" in body[:1024]:
        result = subprocess.run(
            ["pdftotext", "-layout", "-", "-"], input=body, capture_output=True,
            timeout=10, check=True,
        )
        return [(i, lines(page)) for i, page in enumerate(
            result.stdout.decode("utf-8", "replace").split("\f"), 1
        ) if page.strip()]
    if "pdf" in content_type.lower():
        raise ValueError("Expected PDF signature; source may be blocked")
    if not any(kind in content_type.lower() for kind in ("text/html", "text/plain", "xhtml")):
        raise ValueError("Unsupported source content type")
    encoding = re.search(r"charset\s*=\s*([\w-]+)", content_type, re.I)
    text = body.decode(encoding.group(1) if encoding else "utf-8", "replace")
    if "html" in content_type.lower():
        parser = VisibleText()
        parser.feed(text)
        parser.close()
        text = parser.text()
    return [(None, lines(text))]


def passages(pages, terms, context, limit):
    """Select verbatim text windows, including adjacent lines and PDF page numbers."""
    result = []
    used = 0
    truncated = False
    for page, rows in pages:
        keep = set()
        for i, line in enumerate(rows):
            if any(term.casefold() in line.casefold() for term in terms):
                keep.update(range(max(0, i - context), min(len(rows), i + context + 1)))
            if i + 1 < len(rows) and any(
                term.casefold() in (line + " " + rows[i + 1]).casefold()
                and term.casefold() not in line.casefold()
                and term.casefold() not in rows[i + 1].casefold()
                for term in terms
            ):
                keep.update(range(max(0, i - context), min(len(rows), i + context + 2)))
        groups = []
        for index in sorted(keep):
            if not groups or index != groups[-1][-1] + 1:
                groups.append([])
            groups[-1].append(index)
        for group in groups:
            snippet = "\n".join(rows[i] for i in group)
            if used + len(snippet) > limit:
                remaining = limit - used
                # Do not cut a line or table row in the middle of a number.
                kept = []
                for i in group:
                    line = rows[i]
                    if len("\n".join([*kept, line])) > remaining:
                        break
                    kept.append(line)
                snippet = "\n".join(kept)
                truncated = True
            if snippet and {"page": page, "text": snippet} not in result:
                result.append({"page": page, "text": snippet})
                used += len(snippet)
            if truncated:
                return result, True
    return result, truncated


def fallback(url, terms):
    try:
        host = urlsplit(url).hostname or ""
    except ValueError:
        return []
    # Search is deliberately delegated to the agent's existing search tool. Results are leads, never evidence.
    return [f'site:{host} "{term}"' for term in terms]


def research(url, terms, context, limit, fetch=download):
    record = {"url": url, "status": "unreachable", "passages": []}
    try:
        final_url, kind, body = fetch(url)
        record["final_url"] = final_url
        pages = extract(body, kind)
        snippets, truncated = passages(pages, terms, context, limit)
        record.update(status="matches" if snippets else "no_match", passages=snippets,
                      truncated=truncated)
        if not snippets:
            record["detail"] = "No matching readable text; try different terms or inspect the original"
    except (OSError, ValueError, LookupError, http.client.HTTPException, subprocess.SubprocessError) as exc:
        record["detail"] = str(exc)
    if record["status"] != "matches" or record.get("truncated"):
        record["search_queries"] = fallback(url, terms)
    return record


def worker(url, args):
    """A child process bounds the whole request, DNS, redirects and extraction included."""
    command = [sys.executable, "-B", __file__, "--worker", "--context", str(args.context),
               "--limit", str(args.limit), *sum((["--find", term] for term in args.find), []),
               "--", url]
    if args.trusted_proxy:
        command.insert(3, "--trusted-proxy")
    try:
        return json.loads(subprocess.run(command, capture_output=True, text=True,
                                         timeout=TIMEOUT, check=True).stdout)
    except (subprocess.SubprocessError, ValueError) as exc:
        return {"url": url, "status": "unreachable", "passages": [],
                "detail": f"Source worker did not complete: {type(exc).__name__}",
                "search_queries": fallback(url, args.find)}


def run_batch(urls, args):
    # Group www/non-www aliases; one source per host at a time with a short pause.
    groups = {}
    for url in dict.fromkeys(urls):
        try:
            host = (urlsplit(url).hostname or "").lower().removeprefix("www.")
        except ValueError:
            host = ""
        groups.setdefault(host, []).append(url)

    output_lock = threading.Lock()

    def group(items):
        for index, url in enumerate(items):
            if index:
                time.sleep(1)
            record = worker(url, args)
            with output_lock:
                print(json.dumps(record, ensure_ascii=False), flush=True)

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        list(pool.map(group, groups.values()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("urls", nargs="+", metavar="HTTPS_URL")
    parser.add_argument("--find", required=True, action="append", help="Literal phrase (repeat for alternatives)")
    parser.add_argument("--context", type=int, default=2)
    parser.add_argument("--limit", type=int, default=3500, help="Maximum excerpt characters per source")
    parser.add_argument("--jobs", type=int, default=4)
    parser.add_argument("--trusted-proxy", action="store_true",
                        help="Use the configured outbound-filtering HTTPS proxy for government/code-publisher URLs")
    parser.add_argument("--worker", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if not 1 <= args.jobs <= 8 or not 0 <= args.context <= 8 or not 320 <= args.limit <= 12000:
        parser.error("Expected jobs 1-8, context 0-8 and limit 320-12000")
    if any(not term.strip() for term in args.find):
        parser.error("Search phrases must not be empty")
    if args.worker:
        print(json.dumps(research(args.urls[0], args.find, args.context, args.limit,
                                  fetch=lambda url: download(url, args.trusted_proxy)), ensure_ascii=False))
    else:
        run_batch(args.urls, args)


if __name__ == "__main__":
    main()
