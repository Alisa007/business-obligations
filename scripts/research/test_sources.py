import argparse
import json
import shutil
import socket
import subprocess
import sys
import unittest
from contextlib import redirect_stdout
from io import StringIO
from threading import Barrier, Lock
from pathlib import Path
from unittest.mock import patch

import sources


def pdf_fixture():
    """Tiny two-page PDF with deterministic page labels; no files on disk."""
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    for text in (b"Other topic", b"Business license fee 50 dollars"):
        stream = b"BT /F1 12 Tf 20 300 Td (" + text + b") Tj ET"
        objects.append(b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream")
    data = b"%PDF-1.4\n"
    offsets = [0]
    for i, obj in enumerate(objects, 1):
        offsets.append(len(data))
        data += f"{i} 0 obj\n".encode() + obj + b"\nendobj\n"
    start = len(data)
    data += f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode()
    data += b"".join(f"{offset:010d} 00000 n \n".encode() for offset in offsets[1:])
    return data + f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n".encode()


class SourceTests(unittest.TestCase):
    def test_html_preserves_scope_table_and_entities(self):
        html = b"""<nav>license fake navigation</nav><script>license false</script>
        <h2>Home businesses</h2><p>Business license &amp; registration</p>
        <table><tr><th>Fee</th><th>Amount</th></tr><tr><td>Application</td><td>$50</td></tr></table>
        <p>Only in city limits.</p>"""
        out = sources.research("https://city.gov/licenses", ["business license"], 3, 3500,
                               fetch=lambda _: ("https://city.gov/licenses", "text/html", html))
        self.assertEqual(out["status"], "matches")
        text = out["passages"][0]["text"]
        self.assertIn("Home businesses", text)
        self.assertIn("Business license & registration", text)
        self.assertIn("Application | $50", text)
        self.assertIn("Only in city limits.", text)
        self.assertNotIn("false", text)
        self.assertNotIn("navigation", text)

    def test_phrase_crosses_line(self):
        excerpts, _ = sources.passages([(None, ["Business", "license fee $20"])], ["business license"], 0, 320)
        self.assertEqual(excerpts[0]["text"], "Business\nlicense fee $20")

    def test_multiple_terms_and_cutoff(self):
        snippets, truncated = sources.passages(
            [(None, ["license fee " + "x" * 200, "penalty " + "y" * 200])],
            ["license", "penalty"], 0, 320
        )
        self.assertTrue(truncated)
        self.assertLessEqual(sum(len(p["text"]) for p in snippets), 320)
        self.assertNotIn("penalty", snippets[0]["text"])

    @unittest.skipUnless(shutil.which("pdftotext"), "install Poppler to test PDF extraction")
    def test_pdf_uses_page_numbers(self):
        result = sources.research("https://city.gov/fees.pdf", ["business license"], 1, 3500,
                                  fetch=lambda _: ("https://city.gov/fees.pdf", "application/pdf", pdf_fixture()))
        self.assertEqual(result["status"], "matches")
        self.assertEqual(result["passages"][0]["page"], 2)
        self.assertIn("50 dollars", result["passages"][0]["text"])

    def test_blocked_or_no_match_never_infers_absence(self):
        url = "https://city.gov/licenses"
        def blocked(_):
            raise ValueError("HTTP 403")
        out = sources.research(url, ["business license"], 2, 3500, fetch=blocked)
        self.assertEqual(out["status"], "unreachable")
        self.assertEqual(out["search_queries"], ['site:city.gov "business license"'])
        out = sources.research(url, ["business license"], 2, 3500,
                               fetch=lambda _: (url, "text/html", b"<h1>Welcome</h1>"))
        self.assertEqual(out["status"], "no_match")
        self.assertEqual(out["passages"], [])
        self.assertEqual(len(out["search_queries"]), 1)

    def test_pdf_signature_required(self):
        with self.assertRaisesRegex(ValueError, "signature"):
            sources.extract(b"<html>blocked</html>", "application/pdf")

    def test_reject_mixed_dns_and_unsafe_urls(self):
        fake = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("8.8.8.8", 443)),
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443))]
        with patch("sources.socket.getaddrinfo", return_value=fake):
            with self.assertRaisesRegex(ValueError, "non-public"):
                sources.public_target("https://city.gov")
        for url in ("http://city.gov", "https://user@city.gov", "https://city.gov:8443"):
            with self.assertRaises(ValueError):
                sources.checked_url(url)

    def test_proxy_only_public_authority_hosts(self):
        for url in ("https://127.0.0.1", "https://city.gov.evil.example", "https://internal", "http://city.gov"):
            with self.assertRaises(ValueError):
                sources.via_proxy(url)

    def test_cross_host_parallel_and_same_host_serial(self):
        barrier = Barrier(2)
        lock = Lock()
        visited = []
        def fake_worker(url, _args):
            with lock:
                visited.append(url)
            if not url.endswith("/two"):
                barrier.wait(timeout=2)
            return {"url": url, "status": "matches"}
        args = argparse.Namespace(jobs=2)
        with patch("sources.worker", side_effect=fake_worker), patch("sources.time.sleep"), redirect_stdout(StringIO()) as out:
            sources.run_batch(["https://a.gov/one", "https://www.a.gov/two", "https://b.gov/one"], args)
        rows = [json.loads(line) for line in out.getvalue().splitlines()]
        self.assertEqual(len(rows), 3)
        self.assertLess(visited.index("https://a.gov/one"), visited.index("https://www.a.gov/two"))

    def test_redirect_revalidates_destination(self):
        class Redirect:
            status = 302
            def getheader(self, name):
                return "https://127.0.0.1/private" if name == "Location" else None
            def close(self):
                pass
        original = sources.via_proxy
        def response(url):
            return Redirect() if url == "https://city.gov/start" else original(url)
        with patch("sources.via_proxy", side_effect=response):
            with self.assertRaisesRegex(ValueError, "government"):
                sources.download("https://city.gov/start", trusted_proxy=True)

    def test_worker_timeout_produces_fallback(self):
        args = argparse.Namespace(context=2, limit=3500, find=["license"], trusted_proxy=False)
        with patch("sources.subprocess.run", side_effect=subprocess.TimeoutExpired("worker", 20)):
            result = sources.worker("https://city.gov/license", args)
        self.assertEqual(result["status"], "unreachable")
        self.assertEqual(result["search_queries"], ['site:city.gov "license"'])

    def test_cli_rejects_invalid_urls_and_deduplicates(self):
        cmd = [sys.executable, "-B", str(Path(sources.__file__)), "--find", "license",
               "http://example.com", "http://example.com", "https://user@city.gov"]
        result = subprocess.run(cmd, capture_output=True, text=True, check=True, timeout=10)
        rows = [json.loads(line) for line in result.stdout.splitlines()]
        self.assertEqual(len(rows), 2)
        self.assertTrue(all(row["status"] == "unreachable" for row in rows))


if __name__ == "__main__":
    unittest.main()
