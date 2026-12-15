# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

- The upstream app lives in the `upstream-project` submodule (pinned to a `nod-v*` release tag); the three Dockerfiles at the root build from it with the package root as context, so every `COPY` is prefixed `upstream-project/`. Bumping upstream means moving the submodule pin, not editing files in it.
- `Dockerfile.workspace` installs `rtk` via `install-rtk.sh prebuilt`, which is an x86_64-only musl binary — an aarch64 build must switch that stage back to the cargo path (the upstream `Dockerfile.workspace` does) or it fails on `uname -m`.
- Every `apt-get` in these Dockerfiles carries `-o APT::Sandbox::User=root`; without it rootless podman builds (s9b) die with `E: setgroups 65534 failed`. Docker/buildkit do not need it.
- Keep `docker-shim/agent.mjs` refusing anything Nod does not send. It runs as root, and the AI controls what runs behind it. Anything run as root there needs a full path: `PATH` includes a folder the AI can write to.
- Do not give the workspace or browser group 1500, or open `/run/nod-exec` wider: that group is what separates Nod from the commands it runs.
- `nod` and `browser` both mount `main/browser-data` at `/data`; upstream hardcodes the socket path, so do not move either mount.
- Keep `data-ownership`'s root step to the mountpoints, and never recursive: the AI can plant links inside them, and bots own files in the workspaces. Repair tool paths in `workspace-tools`, as uid 1000, where links resolve as Nod's tools see them.
- Keep `connect` from replacing an existing token; rotation belongs to `reset-auth-token` only. Upstream's sign-in cookie holds the token itself, so a rotating `connect` would sign out every other browser each time someone fetches the link.
