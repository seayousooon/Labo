#!/usr/bin/env python3
"""Génère le sitemap et le rapport SEO à partir des pages et de l'historique Git."""
import argparse
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / 'seo.json').read_text())
BASE = CONFIG['url_production'].rstrip('/') + '/'
NS = 'http://www.sitemaps.org/schemas/sitemap/0.9'

class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.titles=[]; self.descriptions=[]; self.canonicals=[]; self.headings=[]; self.links=[]
        self.capture=None; self.parts=[]; self.footer=False; self.footer_links=[]
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='title' or re.fullmatch(r'h[1-6]',tag):
            self.capture=tag; self.parts=[]
        if tag=='meta' and attrs.get('name','').lower()=='description': self.descriptions.append(attrs.get('content',''))
        if tag=='link' and 'canonical' in attrs.get('rel','').split(): self.canonicals.append(attrs.get('href',''))
        if tag=='footer': self.footer=True
        if tag=='a' and 'href' in attrs:
            self.links.append(attrs['href'])
            if self.footer: self.footer_links.append(attrs['href'])
    def handle_data(self, data):
        if self.capture: self.parts.append(data)
    def handle_endtag(self, tag):
        if tag==self.capture:
            text=' '.join(''.join(self.parts).split())
            if tag=='title': self.titles.append(text)
            else: self.headings.append((int(tag[1]),text))
            self.capture=None
        if tag=='footer': self.footer=False

def url(path):
    return BASE + ('' if path=='index.html' else path)

def lastmod(path):
    date=subprocess.check_output(['git','log','-1','--format=%cI','--',path],cwd=ROOT,text=True).strip()
    if not date: raise ValueError(f'{path} : aucune date Git ; enregistrer la page dans Git avant la génération.')
    # Conserver le fuseau et l'heure du commit, sans inventer de date.
    return date

def inspect():
    pages={p.name:Page(p.read_text()) for p in sorted(ROOT.glob('*.html'))}
    problems=[]; seen=set(); expected_footer=None
    for name,p in pages.items():
        if len(p.titles)!=1 or not 0<len(p.titles[0])<60: problems.append(f'{name} : title absent, multiple, vide ou trop long')
        elif p.titles[0] in seen: problems.append(f'{name} : title non unique')
        else: seen.add(p.titles[0])
        if len(p.descriptions)!=1 or not 0<len(p.descriptions[0])<160: problems.append(f'{name} : description absente, multiple, vide ou trop longue')
        if p.canonicals!=[url(name)]: problems.append(f'{name} : canonical incorrect')
        if sum(level==1 for level,_ in p.headings)!=1: problems.append(f'{name} : h1 absent ou multiple')
        previous=0
        for level,text in p.headings:
            if not text: problems.append(f'{name} : h{level} vide')
            if level>previous+1: problems.append(f'{name} : niveau sauté h{previous} → h{level}')
            previous=level
        if expected_footer is None: expected_footer=p.footer_links
        elif p.footer_links!=expected_footer: problems.append(f'{name} : liens de pied de page différents')
        source=(ROOT/name).read_text()
        footers=re.findall(r'<footer>.*?</footer>',source,re.S)
        reference=re.findall(r'<footer>.*?</footer>',(ROOT/next(iter(pages))).read_text(),re.S)
        if len(footers)!=1 or footers!=reference: problems.append(f'{name} : composant de pied de page absent, multiple ou différent')
        for required in ('./plan-du-site.html','./conditions-generales.html','./credits.html'):
            if required not in p.footer_links: problems.append(f'{name} : lien obligatoire absent du pied de page {required}')
        for href in p.links:
            if href.startswith('./') and not (ROOT/href[2:].split('#')[0]).exists(): problems.append(f'{name} : lien local absent {href}')
    return pages,problems

def generate(pages,problems):
    ET.register_namespace('',NS)
    tree=ET.Element(f'{{{NS}}}urlset')
    for name in pages:
        entry=ET.SubElement(tree,f'{{{NS}}}url')
        ET.SubElement(entry,f'{{{NS}}}loc').text=url(name)
        ET.SubElement(entry,f'{{{NS}}}lastmod').text=lastmod(name)
    ET.indent(tree)
    (ROOT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(tree,encoding='unicode')+'\n')
    lines=['# Atelier SEO / GEO — rapport des pages','',f'PROJET = "{CONFIG["projet"]}"',f'URL_PAGES = "{BASE.rstrip("/")}"','',
           'Périmètre : pages HTML publiques à la racine. Les API, la console privée, les commentaires et les fichiers techniques sont exclus du sitemap.',
           'Les dates du sitemap proviennent de `git log -1 --format=%cI -- fichier`. Elles concernent les fichiers HTML ; les fiches R2 modifiées hors Git ne changent pas ces dates.',
           '', '## Corrections effectuées', '',
           '- Accueil : ajout du h1 « Bienvenue dans le bac à sable », texte déjà présent dans la page.',
           '- Catalogue : titre de dialogue initialement vide remplacé par « Modifier la fiche » ; le titre est toujours précisé lors de l’ouverture.',
           '- Accueil, aide et info site : liens du catalogue dirigés vers la page publique locale.', '', '## Métadonnées', '',
           '| Page | Title (caractères) | Description (caractères) |', '| --- | --- | --- |']
    for name,p in pages.items(): lines.append(f'| [{name}]({url(name)}) | {p.titles[0]} ({len(p.titles[0])}) | {p.descriptions[0]} ({len(p.descriptions[0])}) |')
    lines += ['', '## Plan des titres de chaque page', '']
    for name,p in pages.items():
        lines += [f'### {name}', '', '```text']+[f'{"  "*(level-1)}h{level} — {text or "[VIDE]"}' for level,text in p.headings]+['```','']
    lines += ['## Anomalies', '']+(['- '+x for x in problems] or ['Aucun niveau sauté, h1 absent ou multiple, ni titre vide dans le HTML contrôlé.'])
    lines += ['', '## Points à vérifier après publication', '',
              '- Confirmer les URL publiques, le canonical, le plan du site, sitemap.xml, robots.txt et llms.txt sur la production.',
              '- Adresse de production confirmée par l’utilisatrice : https://labo.allonsalaplage.workers.dev/. Le contrôle HTTP automatisé a reçu une erreur Cloudflare 403 / 1010 ; l’accessibilité aux visiteurs et aux robots reste à vérifier.',
              '- Vérifier dans Cloudflare que le site public labo publie bien les fichiers statiques du dépôt. Le Worker privé labo-outils embarque les pages d’information et le plan du site ; son déploiement manuel est distinct de la publication statique.',
              '- Format llms.txt consulté : https://llmstxt.org/. Les liens pointent vers les pages HTML utiles existantes.',
              '- Le HTML généré par JavaScript (dialogues et fiches R2) n’est pas un audit visuel du navigateur.',
              '- Les CGU et le tableau des traitements sont documentés ; réserves juridiques et preuves de production dans docs/audit-seance-6.md. Aucune certification de conformité.',
              '- Décision robots du 7 décembre 2026, séance 7 : GPTBot, ClaudeBot, CCBot et Google-Extended bloqués ; recherche maintenue. Portée par hôte et limites dans Readme.md. La console reste protégée par Access.',
              '- Aucun fichier de validation Search Console créé.',
              '- Pour une mise à jour : enregistrer les pages dans Git, puis régénérer avec `python3 scripts/seo.py`. Le contrôle GitHub signale les dates devenues obsolètes.', '']
    (ROOT/'docs/seo-geo.md').write_text('\n'.join(lines))

def check(pages):
    tree=ET.parse(ROOT/'sitemap.xml')
    entries=tree.findall(f'{{{NS}}}url')
    found={e.findtext(f'{{{NS}}}loc'):e.findtext(f'{{{NS}}}lastmod') for e in entries}
    assert len(entries)==len(pages) and set(found)=={url(p) for p in pages},'Couverture sitemap incorrecte'
    for name in pages: assert found[url(name)]==lastmod(name),f'Date Git obsolète : {name}'
    robots=(ROOT/'robots.txt').read_text()
    active=[s.strip() for s in robots.splitlines() if s.strip() and not s.startswith('#')]
    expected=[]
    for agent in ('GPTBot','ClaudeBot','CCBot','Google-Extended'):
        expected += ['User-agent: '+agent,'Disallow: /']
    expected += ['User-agent: *','Allow: /','Sitemap: '+BASE+'sitemap.xml']
    assert active==expected,'Règles robots inattendues'
    conditions=(ROOT/'conditions-generales.html').read_text()
    assert re.search(r'Version du \d{1,2} [^<]+ \d{4}',conditions) and 'Signalement' in conditions and './contact.html' in conditions,'CGU : version ou signalement absent'
    policy=(ROOT/'donnees-personnelles.html').read_text()
    assert '<caption>Traitements, prestataires et conservation</caption>' in policy and 'Dernière mise à jour' in policy,'Tableau ou date de la politique absent'
    assert 'Cloudflare, Inc.' in policy and 'GitHub, Inc.' in policy,'Prestataires non nommés'
    plan=Page((ROOT/'plan-du-site.html').read_text().split('</main>')[0])
    assert all('./'+name in plan.links for name in pages),'Page absente du plan du site'
    readme=(ROOT/'Readme.md').read_text()
    assert '## Robots et IA' in readme and '**Justification :**' in readme,'Décision robots non documentée'
    llms=(ROOT/'llms.txt').read_text()
    assert llms.startswith('# '+CONFIG['projet']+'\n\n> ') and '\n## ' in llms,'Structure llms.txt incorrecte'
    links=re.findall(r'\]\((https://[^)]+)\)',llms)
    for link in links: assert link in found,'Lien llms.txt hors des pages publiques'
    assert set(links)==set(found),'Couverture llms.txt incomplète'

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
    pages,problems=inspect()
    if problems: raise SystemExit('\n'.join(problems))
    if args.check: check(pages)
    else: generate(pages,problems)
    print(f'{len(pages)} pages contrôlées : titres, descriptions, canonical et hiérarchie valides.')
