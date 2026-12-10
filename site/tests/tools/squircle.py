"""Apple's continuous-corner rounded square (the app icon shape), as an SVG path, by the figma-squircle
construction: corner radius R with smoothing s. Default: macOS's 824-unit body at 100,100 in a 1024 canvas."""
import math, sys
def squircle(x, y, w, h, R, s):
    p = min((1 + s) * R, min(w, h) / 2)
    am = 90 * (1 - s)
    arc = math.sin(math.radians(am / 2)) * R * math.sqrt(2)
    alpha = (90 - am) / 2
    p34 = R * math.tan(math.radians(alpha / 2))
    beta = 45 * s
    c = p34 * math.cos(math.radians(beta)); d = c * math.tan(math.radians(beta))
    b = (p - arc - c - d) / 3; a = 2 * b
    f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    P = [f"M{f(x + w - p)} {f(y)}",
         f"c{f(a)} 0 {f(a + b)} 0 {f(a + b + c)} {f(d)}", f"a{f(R)} {f(R)} 0 0 1 {f(arc)} {f(arc)}", f"c{f(d)} {f(c)} {f(d)} {f(b + c)} {f(d)} {f(a + b + c)}",
         f"L{f(x + w)} {f(y + h - p)}",
         f"c0 {f(a)} 0 {f(a + b)} {f(-d)} {f(a + b + c)}", f"a{f(R)} {f(R)} 0 0 1 {f(-arc)} {f(arc)}", f"c{f(-c)} {f(d)} {f(-(b + c))} {f(d)} {f(-(a + b + c))} {f(d)}",
         f"L{f(x + p)} {f(y + h)}",
         f"c{f(-a)} 0 {f(-(a + b))} 0 {f(-(a + b + c))} {f(-d)}", f"a{f(R)} {f(R)} 0 0 1 {f(-arc)} {f(-arc)}", f"c{f(-d)} {f(-c)} {f(-d)} {f(-(b + c))} {f(-d)} {f(-(a + b + c))}",
         f"L{f(x)} {f(y + p)}",
         f"c0 {f(-a)} 0 {f(-(a + b))} {f(d)} {f(-(a + b + c))}", f"a{f(R)} {f(R)} 0 0 1 {f(arc)} {f(-arc)}", f"c{f(c)} {f(-d)} {f(b + c)} {f(-d)} {f(a + b + c)} {f(-d)}", "z"]
    return "".join(P)
if __name__ == "__main__":
    a = [float(v) for v in sys.argv[1:]] or [100, 100, 824, 824, 185.4, .6]
    print(squircle(*a))
