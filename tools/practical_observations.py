"""Original schematics for apparatus identification; dimensions are illustrative."""
from html import escape
from math import cos, sin, radians

START = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><defs>
<linearGradient id="steel" x2=".94" y2=".3"><stop stop-color="#425b65"/><stop offset=".24" stop-color="#dbe7e7"/><stop offset=".49" stop-color="#abbcc0"/><stop offset=".76" stop-color="#ebf0ef"/><stop offset="1" stop-color="#667e88"/></linearGradient>
<linearGradient id="red"><stop stop-color="#893638"/><stop offset=".32" stop-color="#eb7963"/><stop offset=".70" stop-color="#c04438"/><stop offset="1" stop-color="#84373b"/></linearGradient>
<pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#b2c0bf"/><path d="M0 0h5v5" stroke="#435a62" fill="none"/></pattern>
</defs><rect width="600" height="400" rx="16" fill="#f4f7f6"/>'''
INK = '#263e49'
METAL = 'url(#steel)'


def path(d, fill='none', stroke=INK, width=2):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>'


def circle(x, y, r, fill, stroke=INK):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="2"/>'


def label(x, y, value, size=22, anchor='middle'):
    return f'<text x="{x}" y="{y}" font-family="sans-serif" font-size="{size}" fill="{INK}" text-anchor="{anchor}">{escape(value)}</text>'


def pointer(x, y, tx, ty, tag):
    side = 1 if tx > x else -1
    return path(f'M{x} {y} L{tx-24*side} {ty-7} H{tx-13*side}',stroke='#9b4339')+circle(x,y,3,'#be4c3e')+label(tx,ty,tag,24)


def gauge(deg=0, test=False):
    art = path('M73 120h15v25H73Z', METAL)+circle(80,76,47,METAL)+circle(80,76,40,'#fcfcf7')
    if not test:
        art += path('M56 50 Q80 32 104 50',stroke='#52906f',width=7)
    for a in range(-100,101,20):
        r=radians(a)
        art+=path(f'M{80+32*sin(r):.1f} {76-32*cos(r):.1f} l{4*sin(r):.1f} {-4*cos(r):.1f}',width=1.6)
    r=radians(deg)
    return art+path(f'M80 76 L{80+32*sin(r):.1f} {76-32*cos(r):.1f}',stroke='#b2463b',width=3)+circle(80,76,4,'#34494f')


def part(code):
    if code=='gauge':return gauge()
    if code=='reference':return gauge(32,True)+label(80,101,'MPa',10)
    if code=='pin':return circle(45,52,19,'none','#a87f21')+circle(45,52,16,'none','#e0ba45')+path('M57 66l67 63 6 -3 -65 -65',METAL)
    if code=='tube':return path('M55 139V82q0-14 13-20l27-13V23h12v34L77 72q-9 3-9 12v56Z',METAL)+path('M90 20h22v9H90Z',METAL)
    if code=='gaspipe':return path('M33 46h72q12 0 12 13v69h-8V62q0-7-8-7H33Z',METAL)+path('M27 42h17v19H27Z',METAL)+path('M105 126h16v10h-16Z',METAL)
    if code=='cap':return path('M27 68q47-34 106-3l-2 39q-53 31-104 0Z',METAL)+path('M28 69q51 27 104-4 M28 96q51 28 103-4')+circle(119,86,5,'#2e4147')
    if code=='hose':return path('M29 119Q15 42 67 41q45 0 46 70',stroke='#33454a',width=14)+path('M22 115l15-2 3 18 -15 2Z M106 104h15v21h-15Z',METAL)
    if code=='nozzle':return path('M21 75l43-1 10-7 35-3 30 10v17l-30 7 -37-7 -8-5H21Z',METAL)+path('M117 69q-7 14 0 25')+path('M136 74q-9 5 0 17', '#465d64')
    if code=='filter':return path('M32 40q-20 42 0 80l75-21 V65Z','url(#mesh)')+path('M32 40q-14 41 0 80q16-36 0-80Z','url(#mesh)')+path('M106 63l28 5v30l-28 3Z',METAL)
    if code=='scale':return path('M22 81l96-10 18 10 -103 14Z',METAL)+path('M31 96l98-10v31l-98 10Z','#526974')+path('M66 99l40-4v15l-40 4Z','#d5ebe1')+label(85,108,'0.00',10)
    if code=='spanner':return path('M22 58q13-23 36-10l-16 5 -6 12 16 7 16-10 61 38q6 8-6 11L57 77q-24 8-35-7Z',METAL)
    if code=='clamp':return path('M24 124l107-6 -8 12 -104 4Z',METAL)+path('M32 121V49h11v71 M112 116V45h10v71',METAL)+path('M38 57q38 23 78-4v16q-40 20-78 3Z','#47555a')+path('M20 85h35 M17 74v21',stroke='#647c83',width=5)
    if code=='lever':return path('M31 72q-4-15 6-17l89-11 9 9 -78 17 -10 10Z',METAL)+path('M33 82l95 15 4-7 -74-18Z','#465562')+circle(45,74,6,'#abb8bc')
    if code=='cartridge':return path('M68 27h25v15q13 6 13 21v61q-4 17-24 17t-25-17V66q0-16 13-24Z',METAL)+path('M65 22h30v12H65Z',METAL)
    if code=='horn':return path('M16 79l46-7 8 15 -48 11Z','#6a7d7f')+path('M64 71l64-35 16 70 -74-18Z','#516771')+path('M127 36q-5 34 17 70',stroke='#bccacc',width=3)
    if code=='seal':return part('pin')+path('M40 39l-11 49 50 13 7-12 -43-10 9-35Z','#e8bd69')
    if code=='body':return path('M45 66q0-15 23-24V31h29v11q23 8 23 27v60q-3 14-38 14t-37-12Z','url(#red)')+path('M66 26h34v9H66Z',METAL)
    raise ValueError(code)


def drawing(title, items, footer='形状を読み取るための模式図。縮尺は一定ではない。'):
    # (component, callout, x, y, scale); components are placed relative to a 160 x 160 panel.
    art=START+label(28,46,title,26,'start')
    for code, tag, x, y, scale in items:
        obj = code if code.startswith('<') else part(code)
        art+=f'<g transform="translate({x} {y}) scale({scale})">{obj}</g>'
        if tag:art+=label(x+80*scale,y+163*scale,tag,24)
    return art+label(26,378,footer,19,'start')+'</svg>'
