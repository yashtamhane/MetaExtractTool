# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in MetaExtract, please open a private security advisory on the [GitHub repository](https://github.com/yashtamhane/MetaExtractTool/security/advisories/new).

Do not open a public issue for security vulnerabilities.

## Design Principles

- All processing happens locally. No files are uploaded or sent to external servers.
- External commands (FFmpeg) are executed using `execFile`, not `exec`, to prevent command injection.
- User-supplied file paths are resolved but never interpolated into shell commands.
