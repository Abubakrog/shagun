"use client";

import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteGoal, moveGoal } from "@/app/actions/wishlist";
import { formatINR, percent } from "@/lib/format";
import { GoalIcon } from "@/lib/icons";
import { GoalForm } from "./goal-form";
import { ProgressBar } from "./progress-bar";

export type GoalRowData = {
  id: string;
  title: string;
  description: string;
  icon: string;
  targetPaise: number;
  raisedPaise: number;
  contributors: number;
};

export function GoalRow({ goal, isFirst, isLast }: { goal: GoalRowData; isFirst: boolean; isLast: boolean }) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const pct = percent(goal.raisedPaise, goal.targetPaise);

  if (editing) {
    return (
      <li className="card p-5">
        <GoalForm
          submitLabel="Save changes"
          onDone={() => setEditing(false)}
          initial={{
            id: goal.id,
            title: goal.title,
            description: goal.description,
            icon: goal.icon,
            targetRupees: Math.round(goal.targetPaise / 100),
          }}
        />
      </li>
    );
  }

  return (
    <li className={`card p-5 transition-opacity ${pending ? "opacity-50" : ""}`}>
      <div className="flex items-start gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-bg ring-1 ring-line">
          <GoalIcon name={goal.icon} className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-semibold">{goal.title}</h3>
              {goal.description && <p className="mt-0.5 text-sm text-ink-2">{goal.description}</p>}
            </div>
            <div className="flex shrink-0 items-center">
              <IconButton label="Move up" disabled={isFirst || pending} onClick={() => start(() => moveGoal(goal.id, "up"))}>
                <ArrowUp className="size-4" />
              </IconButton>
              <IconButton label="Move down" disabled={isLast || pending} onClick={() => start(() => moveGoal(goal.id, "down"))}>
                <ArrowDown className="size-4" />
              </IconButton>
              <IconButton label="Edit" onClick={() => setEditing(true)}>
                <Pencil className="size-4" />
              </IconButton>
              <IconButton
                label="Delete"
                disabled={pending}
                onClick={() => {
                  const msg =
                    goal.contributors > 0
                      ? `Delete "${goal.title}"? Its ${goal.contributors} gift(s) will stay in your records under the general fund.`
                      : `Delete "${goal.title}"?`;
                  if (confirm(msg)) start(() => deleteGoal(goal.id));
                }}
              >
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          </div>
          <div className="mt-4">
            <ProgressBar value={pct} label={goal.title} />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm text-muted tabular-nums">
            <span>
              <span className="font-medium text-ink">{formatINR(goal.raisedPaise)}</span> of {formatINR(goal.targetPaise)}
            </span>
            <span>
              {pct}% · {goal.contributors} {goal.contributors === 1 ? "gift" : "gifts"}
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}

function IconButton({
  label,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-bg hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
      {...props}
    >
      {children}
    </button>
  );
}
