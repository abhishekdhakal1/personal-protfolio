import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ComponentType, FormEvent, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { profile, repositories, skillGroups } from "@/content/portfolio-data";
import type { Repository } from "@/content/portfolio-data";
import { PALETTE } from "../palette";

const MAX_ENTRIES = 200;
const MAX_HISTORY = 100;
const QUICK_COMMANDS = ["help", "skills", "github", "hire", "clear"];

/** Re-points the window's light tokens at a charcoal screen, so token utilities work inside it. */
const SCREEN_THEME = {
  colorScheme: "dark",
  "--background": PALETTE.charcoal,
  "--foreground": PALETTE.cream,
  "--foreground-strong": PALETTE.cream,
  "--muted-foreground": "rgba(245, 239, 234, 0.7)",
  "--accent-foreground": PALETTE.clay,
  "--primary": PALETTE.clay,
  "--ring": PALETTE.clay,
  "--border": "rgba(245, 239, 234, 0.18)",
} as CSSProperties;

interface Entry {
  id: number;
  /** The echoed input, or null for output that no command produced. */
  command: string | null;
  output: ReactNode;
}

interface Command {
  name: string;
  summary: string;
  /** Null means the command clears the screen. */
  Output: ComponentType | null;
}

function displayUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

function ExternalLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent-foreground underline underline-offset-4 hover:text-foreground"
    >
      {displayUrl(href)}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <p className="font-semibold text-foreground">{children}</p>;
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground">{children}</p>;
}

function FileName({ children }: { children: ReactNode }) {
  return <span className="text-accent-foreground">{children}</span>;
}

/** Label and value pairs. `stacked` puts long labels above their values on narrow screens. */
function Rows({ rows, stacked = false }: { rows: [string, ReactNode][]; stacked?: boolean }) {
  const layout = stacked
    ? "sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-3"
    : "grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3";
  return (
    <dl className={stacked ? "space-y-2 sm:space-y-1" : "space-y-1"}>
      {rows.map(([label, value]) => (
        <div key={label} className={layout}>
          <dt className="text-accent-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function RepoSummary({ repo, detailed = false }: { repo: Repository; detailed?: boolean }) {
  return (
    <div>
      <Heading>{repo.title}</Heading>
      <Note>
        {repo.category} · {repo.year}
      </Note>
      {detailed && <p className="my-1">{repo.description}</p>}
      <p>{repo.stack.join(", ")}</p>
      <p>
        <ExternalLink href={repo.githubUrl} />
      </p>
      {detailed && repo.demoUrl && (
        <p>
          <ExternalLink href={repo.demoUrl} />
        </p>
      )}
    </div>
  );
}

function Welcome() {
  return (
    <>
      <Heading>{profile.name}</Heading>
      <Note>{profile.title}</Note>
      <p className="mt-2">
        Type <FileName>help</FileName> to list the commands. Tab completes, ↑ and ↓ recall history.
      </p>
    </>
  );
}

function HelpOutput() {
  return <Rows rows={COMMANDS.map(({ name, summary }) => [name, summary])} />;
}

function WhoamiOutput() {
  return (
    <div className="space-y-2">
      <div>
        <Heading>{profile.name}</Heading>
        <p>{profile.title}</p>
        <Note>{profile.location}</Note>
      </div>
      <p>{profile.bio}</p>
      <p className="text-accent-foreground">{profile.motto}</p>
    </div>
  );
}

function SkillsOutput() {
  return (
    <Rows
      stacked
      rows={skillGroups.map(({ category, items }) => [category, items.join(", ")])}
    />
  );
}

function HardwareOutput() {
  const group = skillGroups.find(({ category }) => category === "Electronics & IoT");
  const roadScan = repositories.find(({ id }) => id === "roadscanai");
  return (
    <div className="space-y-3">
      {group && (
        <div>
          <Heading>{group.category}</Heading>
          <p>{group.items.join(", ")}</p>
        </div>
      )}
      {roadScan && <RepoSummary repo={roadScan} detailed />}
    </div>
  );
}

function CadOutput() {
  return (
    <div className="space-y-3">
      <p>I work with SolidWorks and Onshape. The workflow:</p>
      <Rows
        rows={[
          ["sketch", "Draw a 2D profile, then constrain and dimension it."],
          ["part", "Extrude, cut and fillet the sketch into a solid."],
          ["assembly", "Mate the parts and check that they fit."],
          ["export", "Save STEP for exchange or STL for 3D printing."],
        ]}
      />
      <div>
        <p>
          Open <FileName>cad_viewer.app</FileName> in this folder to view:
        </p>
        <ul>
          <li>- ESP32-CAM Enclosure</li>
          <li>- Custom PCB Bracket</li>
          <li>- Robotic Rover Chassis</li>
        </ul>
      </div>
    </div>
  );
}

function MobileOutput() {
  return (
    <div className="space-y-3">
      <p>I work with:</p>
      <ul>
        <li>- React Native</li>
        <li>- Flutter</li>
        <li>- React + Node.js APIs</li>
      </ul>
      <p>
        Open <FileName>mobile_dev.app</FileName> in this folder for more.
      </p>
    </div>
  );
}

const ALGORITHMS = [
  { name: "BFS", time: "O(V + E)", space: "O(V)" },
  { name: "DFS", time: "O(V + E)", space: "O(V)" },
  { name: "A*", time: "O(E log V)", space: "O(V)" },
  { name: "Bubble", time: "O(n²)", space: "O(1)" },
  { name: "Quick", time: "O(n log n)", space: "O(log n)" },
  { name: "Merge", time: "O(n log n)", space: "O(n)" },
];

function DsaOutput() {
  return (
    <div className="space-y-3">
      <table className="border-collapse text-left">
        <caption className="sr-only">Algorithm complexities</caption>
        <thead>
          <tr className="text-muted-foreground">
            <th scope="col" className="pr-3 font-normal sm:pr-8">
              name
            </th>
            <th scope="col" className="pr-3 font-normal sm:pr-8">
              time
            </th>
            <th scope="col" className="font-normal">
              space
            </th>
          </tr>
        </thead>
        <tbody>
          {ALGORITHMS.map(({ name, time, space }) => (
            <tr key={name} className="whitespace-nowrap">
              <th scope="row" className="pr-3 font-normal text-accent-foreground sm:pr-8">
                {name}
              </th>
              <td className="pr-3 sm:pr-8">{time}</td>
              <td>{space}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Note>
        Quick is the average case; its worst case is O(n²) time. A* assumes a binary heap and a
        consistent heuristic.
      </Note>
      <p>
        Open <FileName>dsa_solver.app</FileName> in this folder to see them run.
      </p>
    </div>
  );
}

function GithubOutput() {
  return (
    <div className="space-y-3">
      <p>
        <ExternalLink href={profile.socialLinks.github} />
      </p>
      {repositories
        .filter(({ featured }) => featured)
        .map((repo) => (
          <RepoSummary key={repo.id} repo={repo} />
        ))}
    </div>
  );
}

function HireOutput() {
  return (
    <div className="space-y-3 rounded-lg border border-border p-3 sm:p-4">
      <div>
        <Heading>{profile.name}</Heading>
        <Note>{profile.title}</Note>
      </div>
      <p>Open to internships, freelance work and collaborations.</p>
      <Rows
        stacked
        rows={[
          [
            "Email",
            <a
              href={profile.socialLinks.email}
              className="text-accent-foreground underline underline-offset-4 hover:text-foreground"
            >
              {profile.email}
            </a>,
          ],
          ["LinkedIn", <ExternalLink href={profile.socialLinks.linkedin} />],
          ["GitHub", <ExternalLink href={profile.socialLinks.github} />],
          ["Website", <ExternalLink href={profile.website} />],
          ["Location", profile.location],
        ]}
      />
    </div>
  );
}

const COMMANDS: Command[] = [
  { name: "help", summary: "list the commands", Output: HelpOutput },
  { name: "whoami", summary: "who I am", Output: WhoamiOutput },
  { name: "skills", summary: "languages, tools, stacks", Output: SkillsOutput },
  { name: "hardware", summary: "electronics and IoT", Output: HardwareOutput },
  { name: "cad", summary: "CAD workflow, models", Output: CadOutput },
  { name: "mobile", summary: "mobile development", Output: MobileOutput },
  { name: "dsa", summary: "algorithm complexities", Output: DsaOutput },
  { name: "github", summary: "profile and repositories", Output: GithubOutput },
  { name: "hire", summary: "contact details", Output: HireOutput },
  { name: "clear", summary: "clear the screen", Output: null },
];

function editDistance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current.push(Math.min(substitution, previous[j] + 1, current[j - 1] + 1));
    }
    previous = current;
  }
  return previous[b.length];
}

function nearestCommand(word: string) {
  // Short words are within two edits of almost anything, so hold them to one.
  let limit = word.length < 4 ? 1 : 2;
  let nearest: string | null = null;
  for (const { name } of COMMANDS) {
    const distance = editDistance(word, name);
    if (distance <= limit) {
      nearest = name;
      limit = distance - 1;
    }
  }
  return nearest;
}

function NotFound({ word }: { word: string }) {
  const suggestion = nearestCommand(word.toLowerCase());
  return (
    <>
      <p>command not found: {word}</p>
      <Note>
        {suggestion && (
          <>
            Did you mean <FileName>{suggestion}</FileName>?{" "}
          </>
        )}
        Run <FileName>help</FileName> to list the commands.
      </Note>
    </>
  );
}

function commonPrefix(words: string[]) {
  let prefix = words[0] ?? "";
  for (const word of words) {
    while (!word.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix;
}

function Prompt() {
  return (
    <>
      <span className="text-accent-foreground">abhishek@arcade</span>
      <span className="text-muted-foreground">:~$</span>
    </>
  );
}

export default function InteractiveTerminal() {
  const inputId = useId();
  const screenRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  // `lines` is the history plus the unsent draft. Edits are kept per line until the next submit.
  const recall = useRef({ history: [] as string[], lines: [""], index: 0 });

  const [value, setValue] = useState("");
  const [entries, setEntries] = useState<Entry[]>([
    { id: 0, command: null, output: <Welcome /> },
  ]);

  // Passive, not layout: the window focuses its own container in a layout effect, and on a
  // cached open that parent effect runs after this component's layout effects.
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const screen = screenRef.current;
    if (screen) screen.scrollTop = screen.scrollHeight;
  }, [entries]);

  const append = (command: string, output: ReactNode) => {
    const entry: Entry = { id: nextId.current++, command, output };
    setEntries((current) => [...current, entry].slice(-MAX_ENTRIES));
  };

  const updateValue = (next: string) => {
    recall.current.lines[recall.current.index] = next;
    setValue(next);
  };

  const remember = (line: string, draft: string) => {
    let { history } = recall.current;
    if (line && line !== history[history.length - 1]) {
      history = [...history, line].slice(-MAX_HISTORY);
    }
    recall.current = { history, lines: [...history, draft], index: history.length };
  };

  const run = (input: string, draft: string) => {
    const line = input.trim();
    remember(line, draft);
    setValue(draft);

    if (!line) {
      append("", null);
      return;
    }

    const word = line.split(/\s+/)[0];
    const command = COMMANDS.find(({ name }) => name === word.toLowerCase());
    if (!command) {
      append(line, <NotFound word={word} />);
    } else if (command.Output) {
      append(line, <command.Output />);
    } else {
      setEntries([]);
    }
  };

  const moveThroughHistory = (step: number) => {
    const { lines, index } = recall.current;
    const next = index + step;
    if (next < 0 || next >= lines.length) return;
    recall.current.index = next;
    setValue(lines[next]);
  };

  const complete = () => {
    const typed = value.trim().toLowerCase();
    const matches = COMMANDS.map(({ name }) => name).filter((name) => name.startsWith(typed));
    if (matches.length === 0) return;
    updateValue(commonPrefix(matches));
    if (matches.length > 1) {
      append(value, <p className="whitespace-pre-wrap">{matches.join("  ")}</p>);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Safari reports the key that ends a composition as 229 with isComposing already false.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.altKey || event.metaKey || event.shiftKey) return;

    if (event.ctrlKey) {
      if (event.key.toLowerCase() === "l") {
        event.preventDefault();
        setEntries([]);
      }
      return;
    }

    switch (event.key) {
      case "ArrowUp":
        event.preventDefault();
        moveThroughHistory(-1);
        break;
      case "ArrowDown":
        event.preventDefault();
        moveThroughHistory(1);
        break;
      case "Tab":
        // An empty prompt lets Tab move focus, so the keyboard is never trapped here.
        if (!value.trim()) return;
        event.preventDefault();
        if (!event.repeat) complete();
        break;
      case "PageUp":
      case "PageDown": {
        const screen = screenRef.current;
        if (!screen) return;
        event.preventDefault();
        const page = screen.clientHeight * 0.8;
        screen.scrollBy({ top: event.key === "PageUp" ? -page : page });
        break;
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(value, "");
  };

  const handleScreenClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a, input")) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="flex h-[min(540px,68dvh)] w-full min-w-0 flex-col gap-3 font-mono">
      <div
        ref={screenRef}
        style={SCREEN_THEME}
        onClick={handleScreenClick}
        className="relative min-h-0 flex-1 cursor-text overflow-y-auto overscroll-contain rounded-xl border border-border bg-background p-3 text-[13px] leading-relaxed text-foreground [overflow-wrap:anywhere] sm:p-4"
      >
        <div role="log" aria-live="polite" aria-label="Terminal output">
          {entries.map(({ id, command, output }) => (
            <div key={id} className="mb-3">
              {command !== null && (
                <p className="text-xs sm:text-[13px]">
                  <Prompt /> <span className="whitespace-pre-wrap">{command}</span>
                </p>
              )}
              {output}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <span aria-hidden="true" className="shrink-0 text-xs sm:text-[13px]">
            <Prompt />
          </span>
          <label htmlFor={inputId} className="sr-only">
            Terminal command
          </label>
          {/* 16px on touch devices: iOS zooms the page when a smaller input is focused. */}
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={value}
            onChange={(event) => updateValue(event.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={200}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            className="min-h-8 min-w-0 flex-1 border-0 bg-transparent p-0 font-mono text-base text-foreground caret-accent-foreground outline-none [@media(pointer:fine)]:text-[13px]"
          />
        </form>
      </div>

      <div role="group" aria-label="Quick commands" className="flex shrink-0 flex-wrap gap-2">
        {QUICK_COMMANDS.map((name) => (
          <button
            key={name}
            type="button"
            // Keeps focus, and any open touch keyboard, where it already is.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => run(name, value)}
            className="inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-border px-3 text-xs text-foreground transition-colors duration-200 hover:bg-surface"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
