"""JSON writer that matches the hand-kept style of content/levels/*.json.

1-space indent; lists of scalars (and lists of lists of scalars) stay on one
line; lists of objects break one item per line. Round-trips the existing files
byte-for-byte, so content edits produce readable diffs.
"""
import json


def _dump(v, indent, out):
    pad = ' ' * indent
    if isinstance(v, dict):
        if not v:
            out.append('{}')
            return
        out.append('{\n')
        items = list(v.items())
        for i, (k, val) in enumerate(items):
            out.append(pad + ' ' + json.dumps(k, ensure_ascii=False) + ': ')
            _dump(val, indent + 1, out)
            if i < len(items) - 1:
                out.append(',')
            out.append('\n')
        out.append(pad + '}')
    elif isinstance(v, list):
        if not v:
            out.append('[]')
            return
        if all(isinstance(x, (str, int, float, bool)) or x is None for x in v):
            out.append('[' + ', '.join(json.dumps(x, ensure_ascii=False) for x in v) + ']')
        elif all(isinstance(x, list) and all(isinstance(y, (str, int, float, bool)) or y is None for y in x) for x in v):
            out.append('[' + ', '.join('[' + ', '.join(json.dumps(y, ensure_ascii=False) for y in x) + ']' for x in v) + ']')
        else:
            out.append('[\n')
            for i, item in enumerate(v):
                out.append(pad + ' ')
                _dump(item, indent + 1, out)
                if i < len(v) - 1:
                    out.append(',')
                out.append('\n')
            out.append(pad + ']')
    else:
        out.append(json.dumps(v, ensure_ascii=False))


def dumps(obj):
    out = []
    _dump(obj, 0, out)
    return ''.join(out) + '\n'


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def save(path, obj):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(dumps(obj))
