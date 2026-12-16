# Security Policy

contextlint runs entirely locally. It does not make network requests, does not upload files, and has no runtime dependencies.

## Supported versions

| Version | Supported |
|---|---|
| 0.2.x | yes |
| 0.1.x | best-effort |
| < 0.1 | no |

## Reporting a vulnerability

Open a private report via GitHub Security Advisories on this repository ("Report a vulnerability"), or contact the maintainer directly. Please include a minimal reproduction: the instruction file content, the command run, the contextlint version, and the observed impact.

Because the tool reads arbitrary local files and prints matched lines, the main things worth reporting are:
- a rule that causes unbounded memory / CPU on a crafted file
- path handling that reads outside the requested directory
- output that leaks content the user did not ask to print

Given the zero-dependency, no-network design, there is no server-side or credential surface.

## Response

You should get an acknowledgement within a few days. Confirmed issues get a patched patch release and a note in `CHANGELOG.md`.
