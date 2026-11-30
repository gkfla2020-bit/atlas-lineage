# Design: 01 Terminal Resurrection

## Overview
The terminal is a byte-stream system. Keystrokes go in, ANSI/VT100 bytes come out. The
engine never touches the DOM or a socket, so the browser, the SSH server and the telnet
server are thin adapters around the same `TerminalSession`.

```mermaid
flowchart LR
  subgraph Engine["lib/terminal (isomorphic)"]
    P[parser.ts] --> C[commands.ts]
    C --> R[ansi.ts renderer]
    S[session.ts\nline discipline + history + pacing] --> P
    R --> S
  end
  A[(data/groups/*.json)] --> C
  L[lib/lineage] --> C
  Q[lib/archivist] --> C
  W[Browser: xterm.js] <-- keys / bytes --> S
  H[SSH: ssh2 shell channel] <-- keys / bytes --> S
  T[Telnet: net socket + IAC filter] <-- keys / bytes --> S
```

## Decision record

### D1. Resurrect the access path, not just the look (SSH + telnet + web)
*Problem:* a retro skin in a browser reads as a costume. Kiroween's Resurrection category
asks for dead technology brought back to life.
*Decision:* run a real BBS server. Telnet is the authentic 1990s path (PC communication moved
from modem dial-up to telnet in the late 1990s). SSH is the path a judge can use today with
the client already installed on Windows, macOS and Linux. Both transports, and the browser,
share one engine.
*Why not telnet only:* Windows no longer ships a telnet client by default (on this
development PC only `ssh.exe` is installed), so a telnet-only demo would fail for most judges.
*Why not WebSocket from the browser to the BBS server:* the web app must keep working on a
static host when no long-running server exists. The browser therefore runs the engine
locally and renders it through xterm.js. The byte stream is identical by construction, and
Property 6 tests it.
*Scope:* local demo on loopback. Public exposure of port 1998 is a deployment decision that
needs the product owner's approval (see tasks).

### D2. xterm.js for the browser
A real VT100 emulator proves the output is genuine ANSI, handles double-width Hangul, and has
a screen-reader mode. The CRT look (scanlines, glow) is a CSS overlay above the emulator, so
the bytes stay standard.

### D3. Guest login without credentials
1990s BBSes had guest accounts. SSH `none` and keyboard-interactive authentication are
accepted for any user name. There is nothing to protect behind the login: the archive is
public and the server exposes only the command engine.

### D4. ASCII trees by default
Box-drawing characters are "ambiguous width" in East Asian terminals and render at one or two
columns depending on client settings. `+--` and `|` render the same everywhere.

### D5. Server-side echo and line editing
Both transports put the client in character mode (telnet WILL ECHO + WILL SGA; SSH pty), so
the session owns echo, history and completion. This is what lets the three transports behave
identically.

## Components and interfaces

```ts
// lib/terminal/parser.ts
type ParseResult =
  | { ok: true; command: CommandName; args: string[]; raw: string }
  | { ok: false; error: 'empty' | 'unknown' | 'too-long'; raw: string; suggestion?: CommandName };
function parseCommand(input: string): ParseResult;          // total: never throws

// lib/terminal/commands.ts
interface CommandContext { archive: Archive; state: SessionState; transport: 'web'|'ssh'|'telnet' }
function executeCommand(p: ParseResult, ctx: CommandContext): CommandOutput; // total
type CommandOutput = { blocks: Block[]; effects: Effect[] };   // effects: clear, disconnect, mode, lang…

// lib/terminal/ansi.ts
function renderBlocks(blocks: Block[], opts: { cols: number; color: boolean; theme: 'amber'|'green' }): string;

// lib/terminal/session.ts
class TerminalSession {
  constructor(opts: { archive: Archive; transport: Transport; cols?: number; lang?: Lang;
                      write: (bytes: string) => void; onEffect?: (e: Effect) => void });
  start(): void;                 // banner + prompt
  feed(input: string): void;     // raw keystrokes (may contain escape sequences, CR/LF, UTF-8)
  resize(cols: number, rows?: number): void;
  dispose(): void;
}
```

Adapters:
- `components/terminal/WebTerminal.tsx`: creates xterm, `term.onData(d => session.feed(d))`,
  `write: s => term.write(s)`.
- `backend/bbs/ssh.ts`: `ssh2.Server`, accepts `none`/`password`/`keyboard-interactive`, accepts
  `pty` and `shell`, rejects `exec`, `subsystem`, `env` mutation, forwarding.
- `backend/bbs/telnet.ts`: `net.Server`; sends `IAC WILL ECHO`, `IAC WILL SGA`, `IAC DO NAWS`;
  a small state machine strips `IAC` commands, parses `SB NAWS`, and maps `CR LF`/`CR NUL` to Enter.

## Data flow for one command
1. Keystrokes arrive (`feed`). The line discipline echoes printable characters, handles
   Backspace (display-width aware), arrows (history), Tab (completion) and control keys.
2. On Enter, `parseCommand(line)` → `executeCommand(result, ctx)` → blocks.
3. `renderBlocks` wraps to `cols` using `displayWidth()` and adds SGR colour when enabled.
4. The session writes the bytes, optionally paced by `BAUD`, then prints the prompt.

## Error handling
- Parser and executor are total functions; any unexpected exception inside a command is
  caught at the session boundary and reported as `?SYSTEM ERROR` plus a reference code,
  and the session continues.
- Invalid UTF-8 from telnet is decoded with replacement characters.
- Transport errors (reset, timeout) dispose the session; no state is shared between sessions.

## Correctness properties

**Property 4 (directive PBT 4): the command parser is total.**
*For any* string, including control characters, unpaired surrogates and strings longer than
10,000 characters, `parseCommand` returns a `ParseResult` without throwing, and executing the
result produces at least one output block.
**Validates: Requirements 2.4, 2.5**

**Property 4b: the session never crashes on arbitrary keystrokes.**
*For any* sequence of input chunks (random bytes, escape sequences, CR/LF/NUL), `feed` never
throws, the session keeps a prompt on screen, and no rendered line exceeds the configured
column width.
**Validates: Requirements 2.4, 3.3, 4.4**

**Property 6: transport parity.**
*For any* script of commands, the bytes produced through the SSH adapter and through the
telnet adapter (after removing telnet negotiation and IAC escaping) equal the bytes produced
by a web-transport session fed the same keystrokes.
**Validates: Requirement 4.3**

## Testing strategy
- Property tests (fast-check) for Properties 4, 4b and 6.
- Integration tests that start the BBS server on random ports, connect with the `ssh2`
  client and a raw TCP telnet client, run `HELP`, `TRACE daewoo` and `BYE`.
- Manual demo: `npm run bbs`, then `ssh -p 1998 guest@127.0.0.1` from Windows Terminal.
