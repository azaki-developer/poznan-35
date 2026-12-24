"""Packs the city (ground.json) so that a phone loads it faster: about 1.3 MB -> 0.6 MB on the way, and nothing is lost.
export.py uses pack() by itself. For a file that is not packed yet:  python pipeline/pack.py docs/data
Neighbouring triangles of the ground follow each other, points are numbered in that order, and only the differences are stored.
Every byte becomes one letter (some hosts refuse binary files). The way back is unpack() in docs/js/field.js."""
import base64, json, os, sys
import numpy as np

def order(I, n):
    """the same triangles, but each one follows a neighbour if possible (then the numbers stay small)"""
    T = I.reshape(-1, 3).tolist(); edge = {}; left = [0] * n; done = [False] * len(T); out = []; todo = []; start = 0
    sides = lambda t: [(min(p, q), max(p, q)) for p, q in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))]
    for k, t in enumerate(T):
        for e in sides(t): edge.setdefault(e, []).append(k)
        for v in t: left[v] += 1
    while len(out) < len(T):
        while done[start]: start += 1
        cur = start
        while cur is not None:
            done[cur] = True; t = T[cur]
            if out: last = set(out[-1]); t = min(((t[0], t[1], t[2]), (t[1], t[2], t[0]), (t[2], t[0], t[1])), key=lambda q: (q[2] in last) - 2 * (q[0] in last) - 2 * (q[1] in last))   # turned, so that the new corner comes last
            out.append(t); near = [k for e in sides(T[cur]) for k in edge[e] if not done[k]]; todo += near
            for v in t: left[v] -= 1
            if near: cur = min(near, key=lambda k: sum(left[v] for v in T[k]))
            else:
                cur = None
                while todo and cur is None:
                    k = todo.pop(); cur = None if done[k] else k
    return np.array(out).ravel()

def fold(d, bits): h = 1 << bits - 1; d = ((d + h) & (2 * h - 1)) - h; return np.where(d < 0, -2 * d - 1, 2 * d)      # 0, -1, 1, -2, 2 ... -> 0, 1, 2, 3, 4 ...
def two(v): return np.concatenate([v & 255, v >> 8])
def text(v): c = v + 35; return ''.join(map(chr, (c + (c >= 92)).tolist()))       # letters from # on, without the backslash

def pack(b, W):
    """b: the plain bytes as export.py lays them out, W: world.json"""
    S = {k: [] for k in 'IXZYABM'}; near = lambda v: np.diff(v, prepend=0)
    for off, n, ni in W['ground']['chunks']:
        o = off; a = {}
        for k, t, m in (('X', '<u2', n), ('Z', '<u2', n), ('Y', '<u2', n), ('I', '<u2', ni), ('A', 'i1', n), ('B', 'i1', n), ('M', 'u1', n)): a[k] = np.frombuffer(b, t, m, o).astype(np.int64); o += m * (2 if t == '<u2' else 1)
        new, first, code = {}, [], []                       # code: 0 = a new point, else how many points ago
        for v in order(a['I'], n).tolist():
            code.append(len(new) - new[v] if v in new else 0)
            if v not in new: new[v] = len(new); first.append(v)
        assert len(new) == n, 'a point without a triangle'
        S['I'].append(np.array(code)); S['M'].append(a['M'][first])
        for k in 'XZY': S[k].append(fold(near(a[k][first]), 16))
        for k in 'AB': S[k].append(fold(near(a[k][first]), 8))
    S = {k: np.concatenate(v) for k, v in S.items()}; g, t = W['grid'], W['top']; n = g['w'] * g['h']
    H = np.zeros((g['h'] + 1, g['w'] + 1), np.int64); H[1:, 1:] = np.frombuffer(b, '<u2', n, g['at']).reshape(g['h'], g['w']); C = np.frombuffer(b, 'u1', n, g['at'] + 2 * n).astype(np.int64); P = np.frombuffer(b, 'u1', t['w'] * t['h'], t['at']).reshape(t['h'], t['w']).astype(np.int64)
    parts = [two(S[k]) for k in 'IXZY'] + [S[k] for k in 'ABM'] + [two(fold(H[1:, 1:] - H[:-1, 1:] - H[1:, :-1] + H[:-1, :-1], 16).ravel()), C, fold(np.diff(P, axis=0, prepend=0), 8).ravel()]
    return '{"s":"' + text(np.concatenate(parts)) + '"}\n'

if __name__ == '__main__':
    D = sys.argv[1]; f = os.path.join(D, 'ground.json'); g = json.load(open(f, encoding='utf-8'))
    if 'b64' not in g: sys.exit('already packed')
    s = pack(base64.b64decode(g['b64']), json.load(open(os.path.join(D, 'world.json'), encoding='utf-8'))); open(f, 'w', encoding='utf-8', newline='\n').write(s)
    import gzip; print(len(s.encode()), 'bytes, on the way', len(gzip.compress(s.encode())) // 1000, 'KB')
