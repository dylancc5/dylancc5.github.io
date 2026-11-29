#!/usr/bin/env python3
"""Rebuild demos/bsla-tracker/ (the two public sample pages of the BSLA Workshop Tracker).

    python3 scripts/bsla-demo/build.py [path to the tracker app, default ~/projects/bsla-tracker]

The tracker is a Google Apps Script app that needs a Berkeley login. These pages are the same front end with invented
data and no server. This script never changes the app folder: it copies the app's HTML and Engine.js to a temporary
folder, applies demo.patch there (adds Demo.html, the sample data, and the three lines in each page that load it),
renders the two pages the way the app's page_() would, and writes them here as static files.

What goes in: the app's Admin.html, AdminApp.html, AdminStyles.html, Student.html, Styles.html, Theme.html, Engine.js.
What comes out: demos/bsla-tracker/cohort.html and student.html, marked noindex, with relative links to each other.
"""
import json, pathlib, re, shutil, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'demos' / 'bsla-tracker'
APP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '~/projects/bsla-tracker').expanduser()
BASE = 'http://demo.invalid/'   # stands in for the app's own address; replaced with relative links below

# The pages expect google.script.run to exist. This stand-in records and refuses any call, so a page that tried to
# reach the server would fail loudly instead of silently.
TRAP = """<script>/* harness only */
window.__gsr = [];
window.google = { script: { run: new Proxy({}, { get: (t, k) => { window.__gsr.push(String(k)); throw new Error('google.script.run.' + String(k) + ' used in demo mode'); } }) } };
</script>"""
ENGINE_HEAD = "<script>\n// A copy of Engine.js for the sample-data pages (see Demo.html), so they score progress with the real rules.\n// Don't edit: tests/demo.test.js fails if this differs from Engine.js (it prints the command that rebuilds it).\nvar DemoEngine = (function () {\nvar module = { exports: {} };\n"
ENGINE_TAIL = "\nreturn module.exports;\n})();\n</script>\n"

with tempfile.TemporaryDirectory() as tmp:
    work = pathlib.Path(tmp)
    for f in list(APP.glob('*.html')) + [APP / 'Engine.js']:
        shutil.copy(f, work / f.name)
    subprocess.run(['patch', '-p1', '-s', '-i', str(HERE / 'demo.patch')], cwd=work, check=True)
    (work / 'DemoEngine.html').write_text(ENGINE_HEAD + (work / 'Engine.js').read_text(encoding='utf-8') + ENGINE_TAIL, encoding='utf-8')
    include = lambda name: (work / f'{name}.html').read_text(encoding='utf-8')

    def page(template, model, other):
        html = include(template)
        html = html.replace('<?!= modelJson ?>', json.dumps(model).replace('<', '\\u003c'))
        html = html.replace('<?!= demoHtml ?>', include('DemoEngine') + include('Demo'))
        html = re.sub(r"<\?!= include\('([A-Za-z]+)'\) \?>", lambda m: include(m.group(1)), html)
        assert '<?' not in html, 'unfilled template tag in ' + template
        html = html.replace('<head>', '<head>\n<meta name="robots" content="noindex">\n<title>BSLA Workshop Tracker · sample data</title>\n<link rel="icon" href="data:,">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + TRAP, 1)
        # the page's own address becomes a relative link, so it works from any host or subpath
        html = re.sub(re.escape(BASE) + r'(student|cohort)\.html\?demo=(student|cohort)', lambda m: './' + m.group(1) + '.html', html)
        # any real mailbox in defaults or placeholders becomes a neutral example address
        html = re.sub(r'[A-Za-z0-9._-]+@berkeley\.edu', 'name@example.edu', html)
        for bad in (r'demo\.invalid', r'localhost', r'[A-Za-z0-9._-]+@berkeley\.edu'):
            m = re.search(bad, html)
            assert not m, f'{template}: {m.group(0)!r} left in the page'
        return html

    OUT.mkdir(parents=True, exist_ok=True)
    pages = {
        'cohort.html': page('Admin', {'demo': True, 'url': BASE + 'cohort.html?demo=cohort', 'year': '', 'debug': False}, 'student.html'),
        'student.html': page('Student', {'demo': True, 'boot': True, 'as': '', 'year': '', 'url': BASE + 'student.html?demo=student', 'debug': False}, 'cohort.html'),
    }
    for name, html in pages.items():
        (OUT / name).write_text(html, encoding='utf-8')
        print(name, len(html))
