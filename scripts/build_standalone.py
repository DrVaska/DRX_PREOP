#!/usr/bin/env python3
"""Rebuild app/todua_preop_questionnaire_standalone.html from source HTML + local assets.

Includes automated v0.65 offline/accessibility/icon/CSS verification checks.
"""
import base64
import json
import io
import re
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'app' / 'todua_preop_questionnaire_source.html'
OUT = ROOT / 'app' / 'todua_preop_questionnaire_standalone.html'

html = SRC.read_text(encoding='utf-8')


def run_offline_and_integrity_checks(doc: str) -> None:
    errors = []

    # 1. Zero external script/stylesheet CDN references
    ext_scripts = re.findall(r'<script[^>]+src=["\']https?://[^"\']+["\']', doc, flags=re.I)
    ext_links = re.findall(r'<link[^>]+href=["\']https?://[^"\']+["\']', doc, flags=re.I)
    if ext_scripts:
        errors.append(f'External <script> CDN found: {ext_scripts}')
    if ext_links:
        errors.append(f'External <link> CDN found: {ext_links}')

    # 2. Accessibility: zoom must NOT be locked
    if re.search(r'user-scalable\s*=\s*no', doc, flags=re.I):
        errors.append('Viewport locks zoom (user-scalable=no)')
    if re.search(r'maximum-scale\s*=\s*1(\.0+)?', doc, flags=re.I):
        errors.append('Viewport locks maximum-scale=1')

    # 3. Every data-lucide="name" must exist in inline ICONS dictionary
    icons_block = re.search(r'const ICONS\s*=\s*\{([\s\S]*?)\n  \};', doc)
    if not icons_block:
        errors.append('Inline ICONS dictionary not found')
    else:
        defined_icons = set(re.findall(r"'([a-z0-9-]+)'\s*:", icons_block.group(1)))
        used_icons = set(re.findall(r'data-lucide="([a-z0-9-]+)"', doc))
        missing_icons = sorted(used_icons - defined_icons)
        if missing_icons:
            errors.append(f'Missing inline SVG icons: {missing_icons}')

    # 4. Every static/dynamic Tailwind-style utility class must be defined in <style>
    style_match = re.search(r'<style>([\s\S]*?)</style>', doc)
    if not style_match:
        errors.append('<style> block not found')
    else:
        style_css = style_match.group(1)
        # Collect all unescaped class names defined in CSS (e.g. .sm\:grid-cols-2 -> sm:grid-cols-2)
        css_classes = set()
        for m in re.finditer(r'\.((?:[a-zA-Z0-9_-]|\\.)+)', style_css):
            raw_cls = m.group(1)
            # Skip decimal numeric tokens (e.g. .25rem, .5s) and pure CSS rule fragments
            if re.match(r'^\d', raw_cls):
                continue
            css_classes.add(re.sub(r'\\(.)', r'\1', raw_cls))

        # Extract static class attributes + ternary class strings inside JS template literals
        used_classes = set()
        for m in re.finditer(r'class="([^"]+)"', doc):
            val = m.group(1)
            # Extract quoted literals inside ${...}, skipping comparison operands (=== 'foo')
            for expr in re.findall(r'\$\{[^}]+\}', val):
                expr_no_cmp = re.sub(r'[!=]==?\s*\'[^\']*\'', '', expr)
                for lit in re.findall(r"'([^']+)'", expr_no_cmp):
                    for tok in lit.split():
                        if re.match(r'^-?(?:sm:|hover:|focus:|disabled:|last:)?[a-z]', tok):
                            used_classes.add(tok)
            # Then remove ${...} and inspect remaining static class tokens
            cleaned = re.sub(r'\$\{[^}]+\}', ' ', val)
            for tok in cleaned.split():
                if tok:
                    used_classes.add(tok)

        # Print/JS hook classes that are intentionally structural or styling-only via @media print
        allow_undefined = {'no-print', 'print-only', 'page-break', 'step-pill', 'yn-btn', 'chip-btn', 'clin-btn', 'sub-block', 'missing-highlight'}
        missing_classes = sorted(c for c in used_classes if c not in css_classes and c not in allow_undefined)
        if missing_classes:
            errors.append(f'Missing CSS utility classes in <style>: {missing_classes}')

        # 5. CSS cascade guard: .hidden MUST appear after base display utilities and before the .w-sm responsive rules
        hidden_pos = style_css.find('.hidden { display: none; }')
        media_pos = style_css.find('.w-sm .sm\\:block {')
        if hidden_pos == -1:
            errors.append('Missing .hidden { display: none; } rule in <style>')
        else:
            for disp in ('.block {', '.inline {', '.inline-block {', '.flex {', '.inline-flex {', '.grid {'):
                disp_pos = style_css.find(disp)
                if disp_pos != -1 and disp_pos > hidden_pos:
                    errors.append(f'CSS cascade bug: .hidden must come AFTER {disp} so hidden elements actually hide')
            if media_pos != -1 and hidden_pos > media_pos:
                errors.append('CSS cascade bug: .hidden must come BEFORE the .w-sm responsive rules so hidden sm:inline works')

    if errors:
        print('BUILD VERIFICATION FAILED:', file=sys.stderr)
        for err in errors:
            print(f'  - {err}', file=sys.stderr)
        sys.exit(1)

    print('Offline, accessibility, icon, and CSS checks PASSED (0 external CDNs, 0 missing icons, 0 missing classes).')


def inline_asset(match):
    prefix, rel_path, suffix = match.group(1), match.group(2), match.group(3)
    if rel_path.startswith(('http://', 'https://', 'data:')):
        return match.group(0)
    asset_path = ROOT / 'app' / rel_path
    if not asset_path.exists():
        raise FileNotFoundError(f'Asset not found: {asset_path}')
    im = Image.open(asset_path).convert('RGB')
    im.thumbnail((600, 600))
    buf = io.BytesIO()
    im.save(buf, format='JPEG', quality=86, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode('ascii')
    return f'{prefix}data:image/jpeg;base64,{b64}{suffix}'


def inline_meds(text):
    # The list of registered medicines (scripts/make_meds.py) becomes a text constant of the script
    meds = (ROOT / 'app' / 'assets' / 'meds_ge.tsv').read_text(encoding='utf-8').strip()
    if '</' in meds or "'__MEDS_GE__'" not in text:
        raise SystemExit('BUILD VERIFICATION FAILED: the list of medicines cannot be embedded')
    return text.replace("'__MEDS_GE__'", json.dumps(meds, ensure_ascii=False))


def inline_font(match):
    b64 = base64.b64encode((ROOT / 'app' / match.group(1)).read_bytes()).decode('ascii')
    return f'url("data:font/woff2;base64,{b64}")'


run_offline_and_integrity_checks(html)
built = re.sub(r'''(src=["'])(assets/[^"']+)(["'])''', inline_asset, html)
built = re.sub(r'url\("(assets/fonts/[^"]+)"\)', inline_font, built)
built = inline_meds(built)
OUT.write_text(built, encoding='utf-8', newline='\n')
print(f'Built {OUT.name} ({round(OUT.stat().st_size / 1024, 1)} KB)')
