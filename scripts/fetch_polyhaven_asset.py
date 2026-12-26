#!/usr/bin/env python3
"""Retired build hook: the Persian city is procedural and ships no unused external model."""

def main() -> int:
    print("No downloaded geometry assets are required; the city is fully procedural.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
