"""Check the M2 submission contract fixtures without using any production code.

Recomputes the canonical text form and SHA-256 hashes with hashlib, checks that the
chunk plans partition the samples, and that the error cases only use codes defined
in the contract constants and the contract document."""
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / 'prototype/map'


def fmt(value, decimals):
    text = f'{value:.{decimals}f}'
    return text[1:] if text.startswith('-') and float(text) == 0 else text


def line(sample):
    seq, seg, lat, lng, acc, ts = sample
    return f'{seq},{seg},{fmt(lat, 7)},{fmt(lng, 7)},{fmt(acc, 1)},{ts}\n'


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


def main():
    walk = json.loads((MAP / 'fixtures/m2/expedition-walk.json').read_text())
    cases = json.loads((MAP / 'fixtures/m2/error-cases.json').read_text())['cases']
    contract = (MAP / 'src/contracts/expedition.ts').read_text()
    doc = (ROOT / 'docs/m2-submission-contract.md').read_text()
    codes = set(re.findall(r'^\s+(\w+): \{ http: \d+, retryable: (?:true|false) \},$', contract, re.M))
    assert len(codes) >= 15, 'Could not read the error table from the contract constants'
    for code in codes:
        assert f'`{code}`' in doc, f'Error code missing from the contract document: {code}'

    samples = walk['samples']
    assert [s[0] for s in samples] == list(range(len(samples))), 'Sequences must be contiguous from 0'
    times = [s[5] for s in samples]
    assert all(a < b for a, b in zip(times, times[1:])), 'Timestamps must strictly increase'
    assert [s[1] for s in samples] == sorted(s[1] for s in samples), 'Segments must not decrease'
    expedition = walk['expedition']
    assert expedition['sampleCount'] == len(samples)
    assert expedition['contentHash'] == sha(''.join(map(line, samples))), 'Content hash differs from the canonical form'
    for name, chunks in walk['chunkPlans'].items():
        position = 0
        for index, chunk in enumerate(chunks):
            part = samples[position:position + chunk['sampleCount']]
            assert chunk['index'] == index and chunk['firstSequence'] == part[0][0], f'Plan {name}: chunk {index} misplaced'
            assert chunk['sha256'] == sha(''.join(map(line, part))), f'Plan {name}: chunk {index} hash differs'
            position += chunk['sampleCount']
        assert position == len(samples), f'Plan {name} does not cover every sample'

    for case in cases:
        expect = case['expect']
        assert ('accepted' in expect) != ('code' in expect), f'{case["name"]}: expect one outcome'
        if 'code' in expect:
            assert expect['code'] in codes, f'{case["name"]}: unknown code {expect["code"]}'
    print('Contract fixtures: canonical hashes, chunk plans and error cases OK.')


if __name__ == '__main__':
    main()
