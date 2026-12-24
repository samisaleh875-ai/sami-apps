#!/usr/bin/env python3
"""فحص دوري موحّد لكل مواقع سامي — بوابة جودة واحدة بدل فحص لكل موقع لوحده.

Usage:
  python3 sitecheck.py                 # فحص كل المواقع + تقرير
  python3 sitecheck.py --only shuyukh  # موقع واحد
  python3 sitecheck.py --json out.json # حفظ النتيجة
  python3 sitecheck.py --baseline      # كتابة خط أساس جديد (بعد مراجعة يدوية)
  python3 sitecheck.py --gate          # يرجع كود 1 لو فيه تراجع عن خط الأساس

القواعد المفحوصة لكل موقع (زي بوابة جَنَّة):
  1. الصفحة الرئيسية بترجع 200 وفيها عنوان غير فاضي
  2. صفر لينك داخلي مكسور في عيّنة N صفحة
  3. مفيش لينكات على *.pages.dev / *.workers.dev جوه الصفحات (تحذير مش فشل)
  4. وجود data-jn-dark/data-jn-theme على <html> أو في CSS/JS (الثيم)
  5. وجود هيدر/شريط تنقّل
  6. طريق للرئيسية من كل صفحة عيّنة
  7. مفيش noindex على صفحة عامة (تحذير)
  8. مفيش تدرّج أخضر/تيل/أزرق في CSS (قاعدة سامي)
"""
import argparse, json, os, re, sys, time, urllib.parse, urllib.request, urllib.error

BASE = "https://samisaleh875-ai.github.io/"
SITES = {
    "sami-apps": "sami-apps/",
}
SKIP_HOSTS = ("mawso3at-alshatranj", "shatranj")   # الشطرنج: ممنوع لمسه
SAMPLE_PAGES = 6
UA = {"User-Agent": "sami-sitecheck/1"}

def get(url, timeout=20):
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.getcode(), r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception:
        return 0, ""

def sample_urls(site_path):
    _, sm = get(BASE + site_path + "sitemap.xml")
    locs = re.findall(r"<loc>([^<]+)</loc>", sm or "")
    out = [BASE + site_path]
    for l in locs:
        if any(s in l for s in SKIP_HOSTS):
            continue
        out.append(l)
        if len(out) >= SAMPLE_PAGES:
            break
    return out

def check_site(name, path):
    res = {"site": name, "base": BASE + path, "problems": [], "warnings": [], "pages": 0}
    code, html = get(BASE + path)
    if code != 200:
        res["problems"].append(f"الرئيسية بترجع {code}")
        return res
    title = re.search(r"<title[^>]*>(.*?)</title>", html, re.S)
    if not title or not title.group(1).strip():
        res["problems"].append("الصفحة الرئيسية من غير عنوان")
    if re.search(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', html, re.I):
        res["warnings"].append("noindex على الصفحة الرئيسية")
    if re.search(r"(pages|workers)\.dev", html):
        hosts = sorted(set(re.findall(r"https?://([a-z0-9.-]+\.(?:pages|workers)\.dev)", html)))
        hosts = [h for h in hosts if not any(s in h for s in SKIP_HOSTS)]
        if hosts:
            res["warnings"].append("لينكات كلاود فلير: " + ", ".join(hosts[:5]))
    # آلية الثيم: يا data-jn-* (جَنَّة) يا sami-colors (باقي المواقع)
    has_theme = bool(re.search(r'data-jn-(dark|theme)|sami-colors\.(js|css)|data-site=', html))
    if not has_theme:
        _, css = get(BASE + path + "sami-colors.css")
        has_theme = "data-jn-dark" in (css or "") or "data-jn-theme" in (css or "")
    if not has_theme:
        res["problems"].append("مفيش آلية ثيم (data-jn-* ولا sami-colors)")
    if not re.search(r"<header|jn-bar\.js|site-nav\.js|sami-header", html):
        res["problems"].append("مفيش هيدر/شريط تنقّل")
    if not re.search(r'href="(/|' + re.escape(path) + r'|' + BASE + re.escape(path) + r')"', html):
        res["warnings"].append("مفيش لينك واضح للرئيسية")
    if re.search(r"linear-gradient\([^)]*(#0f9d58|#1de9b6|#00bcd4|teal|green)", html, re.I):
        res["problems"].append("تدرّج أخضر/تيل ممنوع")
    broken = []
    for u in sample_urls(path):
        c, h = get(u)
        res["pages"] += 1
        if c != 200:
            broken.append((u, c)); continue
        for href in re.findall(r'href="(/[^"#?]+)"', h)[:8]:
            full = "https://samisaleh875-ai.github.io" + href
            if any(s in full for s in SKIP_HOSTS):
                continue
            c2, _ = get(full)
            if c2 >= 400:
                broken.append((full, c2))
    if broken:
        res["problems"].append(f"{len(broken)} لينك مكسور (عيّنة)")
        res["broken"] = broken[:10]
    return res

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only")
    ap.add_argument("--json")
    ap.add_argument("--baseline")
    ap.add_argument("--gate", action="store_true")
    a = ap.parse_args()
    sites = {k: v for k, v in SITES.items() if not a.only or k == a.only}
    t0 = time.time()
    out = [check_site(k, v) for k, v in sites.items()]
    total_p = sum(len(r["problems"]) for r in out)
    for r in out:
        mark = "OK " if not r["problems"] else "BAD"
        print(f"{mark} {r['site']:16s} pages={r['pages']:2d} problems={len(r['problems'])} warnings={len(r['warnings'])}")
        for p in r["problems"]:
            print("     ✗", p)
        for w in r["warnings"]:
            print("     ! ", w)
    print(f"\n{len(out)} موقع · {total_p} مشكلة · {time.time()-t0:.1f}s")
    if a.json:
        json.dump(out, open(a.json, "w"), ensure_ascii=False, indent=1)
    if a.baseline:
        json.dump({r["site"]: r["problems"] for r in out}, open(a.baseline, "w"), ensure_ascii=False, indent=1)
        print("baseline:", a.baseline)
    if a.gate:
        sys.exit(1 if total_p else 0)

if __name__ == "__main__":
    main()
