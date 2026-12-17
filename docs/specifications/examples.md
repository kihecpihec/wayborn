# Executable arithmetic fixtures

Run with `python3 -m doctest docs/specifications/examples.md`. These small independent checks clarify open proposals. They never substitute for the catalog's real-behavior adapters or generate their expected values.

SCOREBOARD-01. The local sum overstates national points. Deduplicate first.

    >>> a, b = set(range(150)), set(range(150, 250))
    >>> n = len(a | b | {0})
    >>> n, 200 + (n - 200) // 4, len(a) + len(b)
    (250, 212, 250)

LEAGUES-01 and 05. Removing a player before review can move both cutoffs.

    >>> [(m, m // 5, m - m // 5 + 1) for m in (30, 29)]
    [(30, 6, 25), (29, 5, 25)]

STREAK-01 and PARTY_LAND-02. Count common time only once and allocate the odd cell in locked order.

    >>> 180 + 150 - 30
    300
    >>> q, r = divmod(101, 2)
    >>> q + r, q
    (51, 50)

PET_USES-01. Compare the maximum spend under two policies against the seasonal fixture.

    >>> [sum(costs) for costs in ([0, 0, 5, 10, 20], [0, 0, 5, 8, 12])]
    [35, 25]
    >>> [8 * (price // 100) for price in (100, 300, 900)]
    [8, 24, 72]

GEMS-01 and BILLING-03. Earned funds go first. A refund after spend leaves a dispute, never a negative spendable amount.

    >>> 30 - (50 - 40)
    20
    >>> 100 - 70, 100 - 30
    (30, 70)
