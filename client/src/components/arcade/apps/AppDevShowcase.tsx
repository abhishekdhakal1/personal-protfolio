import { useId, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import * as Switch from "@radix-ui/react-switch";
import * as Tabs from "@radix-ui/react-tabs";
import { Cpu, Fan, House, Lightbulb, ListChecks, Plus, Settings } from "lucide-react";
import { repositories } from "@/content/portfolio-data";

/* ---------- Info panel content ---------- */

interface Stack {
  id: string;
  name: string;
  description: string;
  badges: string[];
  file: string;
  code: string;
  repositoryIds: string[];
}

const STACKS: Stack[] = [
  {
    id: "react-native",
    name: "React Native",
    description:
      "One React codebase for Android and iOS, drawn with native views. State and hooks work the same way as on the web.",
    badges: ["React Native", "TypeScript", "Hooks", "REST"],
    file: "LampToggle.tsx",
    code: `import { useState } from "react";
import { Switch, Text, View } from "react-native";

export function LampToggle() {
  const [on, setOn] = useState(false);

  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Text>Lamp {on ? "on" : "off"}</Text>
      <Switch
        accessibilityLabel="Lamp"
        value={on}
        onValueChange={setOn}
      />
    </View>
  );
}`,
    repositoryIds: [],
  },
  {
    id: "flutter",
    name: "Flutter",
    description:
      "Dart widgets drawn by Flutter's own engine, so the interface stays consistent across devices.",
    badges: ["Flutter", "Dart", "Material", "REST"],
    file: "lamp_toggle.dart",
    code: `import 'package:flutter/material.dart';

class LampToggle extends StatefulWidget {
  const LampToggle({super.key});

  @override
  State<LampToggle> createState() => _LampToggleState();
}

class _LampToggleState extends State<LampToggle> {
  bool _on = false;

  @override
  Widget build(BuildContext context) {
    return SwitchListTile(
      title: Text(_on ? 'Lamp on' : 'Lamp off'),
      value: _on,
      onChanged: (value) => setState(() => _on = value),
    );
  }
}`,
    repositoryIds: [],
  },
  {
    id: "react-node",
    name: "React + Node.js APIs",
    description:
      "A React interface backed by a small Express API. The server checks each request before it changes anything.",
    badges: ["React", "Node.js", "Express", "REST"],
    file: "server.js + LampToggle.jsx",
    code: `// server.js
import express from "express";

const app = express();
app.use(express.json());

app.put("/api/lamp", (req, res) => {
  const on = req.body?.on;
  if (typeof on !== "boolean") {
    return res.status(400).json({ error: "on must be a boolean" });
  }
  res.json({ on });
});

app.listen(3000);

// LampToggle.jsx
export function LampToggle({ on, onChange }) {
  async function toggle() {
    const res = await fetch("/api/lamp", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: !on }),
    });
    if (res.ok) onChange((await res.json()).on);
  }

  return (
    <button role="switch" aria-checked={on} onClick={toggle}>
      Lamp
    </button>
  );
}`,
    repositoryIds: ["issue-resolver-api", "devpulse"],
  },
];

/* ---------- Phone state ---------- */

interface Task {
  id: number;
  title: string;
  done: boolean;
}

type Filter = "all" | "open" | "done";
type Screen = "home" | "tasks" | "device" | "settings";

const SAMPLE_TASKS: Task[] = [
  { id: 1, title: "Flash the sensor board", done: true },
  { id: 2, title: "Test the relay endpoint", done: false },
  { id: 3, title: "Review the settings screen", done: false },
];

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "done", label: "Done" },
];

const SCREENS = [
  { id: "home", label: "Home", Icon: House },
  { id: "tasks", label: "Tasks", Icon: ListChecks },
  { id: "device", label: "Device", Icon: Cpu },
  { id: "settings", label: "Settings", Icon: Settings },
] as const;

/* ---------- Phone pieces ---------- */

function SwitchRow({
  label,
  detail,
  checked,
  onChange,
  compact,
}: {
  label: string;
  detail: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  compact: boolean;
}) {
  const id = useId();
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl bg-surface px-3 ${
        compact ? "py-0.5" : "py-2"
      }`}
    >
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-[13px] font-medium leading-tight">{label}</span>
        <span className="block text-[11px] leading-snug text-muted-foreground">{detail}</span>
      </label>
      <Switch.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="group flex h-10 w-11 shrink-0 cursor-pointer items-center"
      >
        <span className="flex h-6 w-11 items-center rounded-full bg-muted-foreground p-0.5 transition-colors duration-200 group-data-[state=checked]:bg-primary">
          <Switch.Thumb className="block h-5 w-5 rounded-full bg-background transition-transform duration-200 data-[state=checked]:translate-x-5" />
        </span>
      </Switch.Root>
    </div>
  );
}

function PhoneScreen({
  id,
  title,
  compact,
  children,
}: {
  id: Screen;
  title: string;
  compact: boolean;
  children: ReactNode;
}) {
  return (
    <Tabs.Content
      value={id}
      className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-3 focus-visible:-outline-offset-2 data-[state=active]:flex data-[state=active]:flex-col ${
        compact ? "gap-1.5" : "gap-3"
      }`}
    >
      <h4 className="font-display text-xl font-semibold leading-tight">{title}</h4>
      {children}
    </Tabs.Content>
  );
}

function PhoneDemo() {
  const [screen, setScreen] = useState<Screen>("home");
  const [tasks, setTasks] = useState(SAMPLE_TASKS);
  const [filter, setFilter] = useState<Filter>("all");
  const [draft, setDraft] = useState("");
  const [lampOn, setLampOn] = useState(true);
  const [brightness, setBrightness] = useState(60);
  const [fanOn, setFanOn] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [compact, setCompact] = useState(false);
  const draftId = useId();
  const brightnessId = useId();
  const tabRefs = useRef<Partial<Record<Screen, HTMLButtonElement | null>>>({});

  // The Home shortcuts disappear when they are used, so focus moves to the matching tab.
  const openScreen = (next: Screen) => {
    setScreen(next);
    tabRefs.current[next]?.focus({ preventScroll: true });
  };

  const openCount = tasks.filter((task) => !task.done).length;
  const openLabel = `${openCount} open ${openCount === 1 ? "task" : "tasks"}`;
  const visibleTasks = tasks.filter(
    (task) => filter === "all" || task.done === (filter === "done"),
  );
  const showAlert = notifications && openCount > 0;
  const tile = `flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl bg-surface px-3 text-left transition-colors duration-200 hover:bg-surface-raised focus-visible:-outline-offset-2 ${
    compact ? "min-h-10" : "min-h-14"
  }`;

  const addTask = (event: FormEvent) => {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setTasks((current) => [
      ...current,
      { id: Math.max(0, ...current.map((task) => task.id)) + 1, title, done: false },
    ]);
    setDraft("");
    // A new task is open, so it would be hidden by the Done filter.
    if (filter === "done") setFilter("all");
  };

  const toggleTask = (id: number) => {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    );
  };

  return (
    <div
      role="group"
      aria-label="Interactive phone demo with sample data"
      className="mx-auto w-full max-w-[256px] rounded-[36px] bg-foreground p-2"
    >
      <Tabs.Root
        value={screen}
        onValueChange={(value) => setScreen(value as Screen)}
        className="flex h-[488px] flex-col overflow-hidden rounded-[28px] bg-background text-foreground"
      >
        <div aria-hidden="true" className="flex h-8 shrink-0 items-center justify-center">
          <span className="h-1.5 w-14 rounded-full bg-foreground" />
        </div>

        <PhoneScreen id="home" title="Overview" compact={compact}>
          {showAlert && (
            <p className="rounded-xl bg-accent px-3 py-2 text-[12px] font-medium text-accent-foreground">
              Reminder: {openLabel}
            </p>
          )}
          <button type="button" onClick={() => openScreen("tasks")} className={tile}>
            <span className="text-[13px] font-medium">Tasks</span>
            <span className="text-[12px] text-muted-foreground">
              {tasks.length - openCount} of {tasks.length} done
            </span>
          </button>
          <button type="button" onClick={() => openScreen("device")} className={tile}>
            <span className="text-[13px] font-medium">Lamp</span>
            <span className="text-[12px] text-muted-foreground">
              {lampOn ? `On, ${brightness}%` : "Off"}
            </span>
          </button>
          <button type="button" onClick={() => openScreen("device")} className={tile}>
            <span className="text-[13px] font-medium">Fan relay</span>
            <span className="text-[12px] text-muted-foreground">{fanOn ? "On" : "Off"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !(lampOn || fanOn);
              setLampOn(next);
              setFanOn(next);
            }}
            className="min-h-10 shrink-0 cursor-pointer rounded-xl bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors duration-200 hover:bg-accent-foreground focus-visible:-outline-offset-2"
          >
            {lampOn || fanOn ? "Turn everything off" : "Turn everything on"}
          </button>
        </PhoneScreen>

        <PhoneScreen id="tasks" title="Tasks" compact={compact}>
          <form onSubmit={addTask} className="flex shrink-0 gap-1.5">
            <label htmlFor={draftId} className="sr-only">
              New task
            </label>
            {/* 16px text stops iOS from zooming in when the field is focused. */}
            <input
              id={draftId}
              value={draft}
              maxLength={40}
              autoComplete="off"
              placeholder="New task"
              onChange={(event) => setDraft(event.target.value)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-[16px] text-foreground placeholder:text-muted-foreground focus-visible:-outline-offset-2 sm:text-[13px]"
            />
            <button
              type="submit"
              aria-label="Add task"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors duration-200 hover:bg-accent-foreground focus-visible:-outline-offset-2"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </form>
          <div role="group" aria-label="Filter tasks" className="grid shrink-0 grid-cols-3 gap-1">
            {FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`min-h-10 cursor-pointer rounded-lg text-[12px] font-medium transition-colors duration-200 focus-visible:-outline-offset-2 ${
                  filter === id ? "bg-surface-raised" : "text-muted-foreground hover:bg-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <ul className={`m-0 flex list-none flex-col p-0 ${compact ? "gap-0.5" : "gap-2"}`}>
            {visibleTasks.map((task) => (
              <li key={task.id}>
                <label
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl bg-surface px-3 text-[13px] leading-snug ${
                    compact ? "min-h-10" : "min-h-12 py-1.5"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task.id)}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                  />
                  <span
                    className={`min-w-0 break-words ${
                      task.done ? "text-muted-foreground line-through" : ""
                    }`}
                  >
                    {task.title}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {visibleTasks.length === 0 && (
            <p className="py-4 text-center text-[12px] text-muted-foreground">Nothing here.</p>
          )}
        </PhoneScreen>

        <PhoneScreen id="device" title="Device" compact={compact}>
          <div
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center gap-6 rounded-xl bg-surface ${
              compact ? "h-16" : "h-20"
            }`}
          >
            <span className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-border bg-background">
              <span
                className="absolute inset-0 bg-clay transition-opacity duration-200"
                style={{ opacity: lampOn ? brightness / 100 : 0 }}
              />
              <Lightbulb size={24} strokeWidth={1.75} className="relative" />
            </span>
            <span
              className={`flex h-14 w-14 items-center justify-center rounded-full border border-border transition-colors duration-200 ${
                fanOn ? "bg-clay" : "bg-background"
              }`}
            >
              <Fan
                size={24}
                strokeWidth={1.75}
                className={fanOn ? "animate-spin motion-reduce:animate-none" : ""}
              />
            </span>
          </div>
          <SwitchRow
            label="Lamp"
            detail={lampOn ? "On" : "Off"}
            checked={lampOn}
            onChange={setLampOn}
            compact={compact}
          />
          <div className="rounded-xl bg-surface px-3 py-1.5">
            <div className="flex justify-between text-[12px]">
              <label htmlFor={brightnessId} className="font-medium">
                Brightness
              </label>
              <span className="tabular-nums text-muted-foreground">{brightness}%</span>
            </div>
            <input
              id={brightnessId}
              type="range"
              min={5}
              max={100}
              step={5}
              value={brightness}
              aria-valuetext={`${brightness}%`}
              onChange={(event) => {
                setBrightness(Number(event.target.value));
                setLampOn(true);
              }}
              className="block h-10 w-full cursor-pointer accent-primary"
            />
          </div>
          <SwitchRow
            label="Fan relay"
            detail={fanOn ? "Closed, fan running" : "Open, fan stopped"}
            checked={fanOn}
            onChange={setFanOn}
            compact={compact}
          />
          <p className="text-[11px] leading-snug text-muted-foreground">
            Simulated. No hardware is connected.
          </p>
        </PhoneScreen>

        <PhoneScreen id="settings" title="Settings" compact={compact}>
          <SwitchRow
            label="Notifications"
            detail={notifications ? "Reminder and badge shown" : "Reminder and badge hidden"}
            checked={notifications}
            onChange={setNotifications}
            compact={compact}
          />
          <SwitchRow
            label="Compact layout"
            detail={compact ? "Tighter rows" : "Comfortable rows"}
            checked={compact}
            onChange={setCompact}
            compact={compact}
          />
          <button
            type="button"
            onClick={() => {
              setTasks(SAMPLE_TASKS);
              setFilter("all");
              setDraft("");
              setLampOn(true);
              setBrightness(60);
              setFanOn(false);
              setNotifications(true);
              setCompact(false);
            }}
            className="min-h-10 shrink-0 cursor-pointer rounded-xl border border-border px-3 text-[13px] font-medium transition-colors duration-200 hover:bg-surface focus-visible:-outline-offset-2"
          >
            Reset demo
          </button>
        </PhoneScreen>

        <Tabs.List
          aria-label="Phone screens"
          className="grid shrink-0 grid-cols-4 border-t border-border bg-surface px-1.5 pb-2 pt-1"
        >
          {SCREENS.map(({ id, label, Icon }) => (
            <Tabs.Trigger
              key={id}
              ref={(element) => {
                tabRefs.current[id] = element;
              }}
              value={id}
              className="relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium text-muted-foreground transition-colors duration-200 focus-visible:-outline-offset-2 data-[state=active]:text-accent-foreground"
            >
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              {label}
              {id === "tasks" && showAlert && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none text-primary-foreground"
                  >
                    {openCount}
                  </span>
                  <span className="sr-only">, {openLabel}</span>
                </>
              )}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs.Root>
    </div>
  );
}

/* ---------- Info panel ---------- */

function StackDetails({ stack }: { stack: Stack }) {
  const related = repositories.filter(({ id }) => stack.repositoryIds.includes(id));
  return (
    <Tabs.Content value={stack.id} className="mt-3 min-w-0">
      <p className="text-[13px] leading-relaxed text-muted-foreground">{stack.description}</p>
      <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-1.5 p-0">
        {stack.badges.map((badge) => (
          <li
            key={badge}
            className="rounded-lg bg-surface px-2 py-1 font-mono text-[11px] leading-tight text-foreground"
          >
            {badge}
          </li>
        ))}
      </ul>
      <p className="mt-3 font-mono text-[11px] text-muted-foreground">{stack.file}</p>
      <pre
        tabIndex={0}
        role="region"
        aria-label={`${stack.name} example code`}
        className={`m-0 mt-1 max-w-full overflow-auto rounded-xl bg-surface p-3 font-mono text-[11px] leading-[1.55] text-foreground ${
          related.length > 0 ? "max-h-[190px]" : "max-h-[300px]"
        }`}
      >
        <code>{stack.code}</code>
      </pre>
      {related.length > 0 && (
        <div className="mt-3">
          <p className="text-[12px] font-medium text-foreground">Related public repositories</p>
          <ul className="m-0 mt-1 list-none p-0">
            {related.map((repository) => (
              <li key={repository.id} className="border-b border-border last:border-b-0">
                <a
                  href={repository.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 py-1 text-[12px] hover:text-accent-foreground"
                >
                  <span className="font-medium underline underline-offset-2">
                    {repository.title}
                    <span className="sr-only"> on GitHub, opens in a new tab</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {repository.stack.join(", ")}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Tabs.Content>
  );
}

export default function AppDevShowcase() {
  return (
    <div className="grid w-full min-w-0 gap-6 sm:grid-cols-[256px_minmax(0,1fr)]">
      <div className="min-w-0">
        <PhoneDemo />
        <p className="mt-2 text-center font-mono text-[11px] text-muted-foreground">
          Interactive UI demo, sample data
        </p>
      </div>

      <div className="min-w-0">
        <h3 className="font-display text-lg font-semibold leading-tight text-foreground">
          Mobile and API development
        </h3>
        <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
          Pick a stack to see a lamp switch like the one on the Device screen.
        </p>
        <Tabs.Root defaultValue={STACKS[0].id} className="mt-3 min-w-0">
          <Tabs.List aria-label="Stack" className="grid grid-cols-3 gap-1.5">
            {STACKS.map(({ id, name }) => (
              <Tabs.Trigger
                key={id}
                value={id}
                className="min-h-11 min-w-0 cursor-pointer rounded-xl bg-surface px-1.5 py-1 text-[12px] font-medium leading-tight text-foreground transition-colors duration-200 hover:bg-surface-raised data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                {name}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {STACKS.map((stack) => (
            <StackDetails key={stack.id} stack={stack} />
          ))}
        </Tabs.Root>
      </div>
    </div>
  );
}
