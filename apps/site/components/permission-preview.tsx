"use client";

import { useMemo, useState } from "react";

type Capability = "messages" | "voice" | "video" | "files";
type ConnectionStatus = "approved" | "paused" | "revoked" | "blocked";

const capabilities: { id: Capability; label: string; hint: string }[] = [
  { id: "messages", label: "Messages", hint: "Text and notes" },
  { id: "voice", label: "Voice", hint: "Call permission" },
  { id: "video", label: "Video", hint: "Video permission" },
  { id: "files", label: "Files", hint: "File transfer" },
];

const defaultPermissions: Record<Capability, boolean> = {
  messages: false,
  voice: false,
  video: false,
  files: false,
};

export function PermissionPreview() {
  const [status, setStatus] = useState<ConnectionStatus>("approved");
  const [permissions, setPermissions] = useState(defaultPermissions);

  const locked = status === "revoked" || status === "blocked";

  const effective = useMemo(() => {
    return capabilities.map((capability) => ({
      ...capability,
      allowed: permissions[capability.id],
      usable: status === "approved" && permissions[capability.id],
    }));
  }, [permissions, status]);

  function toggle(capability: Capability) {
    if (locked || status !== "approved") return;
    setPermissions((current) => ({
      ...current,
      [capability]: !current[capability],
    }));
  }

  function reset() {
    setStatus("approved");
    setPermissions(defaultPermissions);
  }

  return (
    <div className="glass overflow-hidden rounded-[28px]">
      <div className="flex flex-col gap-3 border-b border-white/8 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c4b5fd]">
            Interactive product preview
          </p>
          <p className="mt-1 text-sm text-[#b7abc9]">
            Client-side demonstration of DigiSkye’s deny-by-default permission model.
            This is not a live account.
          </p>
        </div>
        <button type="button" className="btn-secondary text-sm" onClick={reset}>
          Reset preview
        </button>
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-[0.9fr_1.1fr] lg:p-7">
        <div className="rounded-3xl border border-white/8 bg-[#0a0712] p-5">
          <p className="text-xs uppercase tracking-[0.16em] text-[#9d90b3]">Your Digiprint</p>
          <p className="mt-3 font-mono text-2xl tracking-[0.08em] text-white sm:text-[1.7rem]">
            DGP-7K2M-9QPL-4XWH
          </p>
          <p className="mt-2 text-sm text-[#b7abc9]">
            Example identifier. A Digiprint is public and shareable. It is not a
            password or bearer secret.
          </p>

          <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">Connection · Mira Chen</p>
                <p className="mt-1 font-mono text-xs text-[#c4b5fd]">DGP-3N8R-H2KT-6WYP</p>
              </div>
              <StatusPill status={status} />
            </div>
            <p className="mt-4 text-sm leading-6 text-[#b7abc9]">
              Capabilities work only while the connection is approved and the
              matching permission is allowed. Pause, revoke, and block take effect
              immediately in this model.
            </p>
          </div>
        </div>

        <div>
          <div className="grid gap-3 sm:grid-cols-2">
            {effective.map((capability) => (
              <button
                key={capability.id}
                type="button"
                onClick={() => toggle(capability.id)}
                disabled={locked || status !== "approved"}
                aria-pressed={capability.allowed}
                className={`rounded-2xl border p-4 text-left transition ${
                  capability.usable
                    ? "border-violet-400/40 bg-violet-500/15"
                    : "border-white/8 bg-white/[0.03]"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-white">{capability.label}</span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                      capability.usable
                        ? "bg-emerald-400/15 text-emerald-200"
                        : "bg-white/8 text-[#cfc3e4]"
                    }`}
                  >
                    {capability.usable ? "Allowed" : "Denied"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#b7abc9]">{capability.hint}</p>
                <p className="mt-3 text-xs text-[#9d90b3]">
                  {capability.usable
                    ? "Permission granted by you"
                    : capability.allowed
                      ? "Granted, but not usable until the connection is approved"
                      : "Default deny — not granted"}
                </p>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <ActionButton
              label="Pause"
              active={status === "paused"}
              onClick={() => setStatus("paused")}
              disabled={locked}
            />
            <ActionButton
              label="Resume"
              active={status === "approved"}
              onClick={() => setStatus("approved")}
              disabled={locked}
            />
            <ActionButton
              label="Revoke"
              active={status === "revoked"}
              onClick={() => setStatus("revoked")}
            />
            <ActionButton
              label="Block"
              active={status === "blocked"}
              onClick={() => setStatus("blocked")}
            />
          </div>

          <div
            className="mt-4 rounded-2xl border border-white/8 bg-[#0a0712] p-4 text-sm leading-6 text-[#d7ccea]"
            role="status"
          >
            {status === "approved" ? (
              <p>
                Connection approved.{" "}
                {effective.some((item) => item.usable)
                  ? `Currently usable: ${effective
                      .filter((item) => item.usable)
                      .map((item) => item.label)
                      .join(", ")}.`
                  : "Every capability remains denied until you allow it."}
              </p>
            ) : null}
            {status === "paused" ? (
              <p>
                Connection paused. Previously granted permissions are held, but no
                capability is usable until you resume.
              </p>
            ) : null}
            {status === "revoked" ? (
              <p>
                Connection revoked. Access ends immediately. A new invitation and
                approval would be required to reconnect. Reset the preview to try
                again.
              </p>
            ) : null}
            {status === "blocked" ? (
              <p>
                Identity blocked. The peer cannot use this connection, and further
                requests from that identity are refused. Reset the preview to try
                again.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: ConnectionStatus }) {
  const styles: Record<ConnectionStatus, string> = {
    approved: "bg-emerald-400/15 text-emerald-200",
    paused: "bg-amber-400/15 text-amber-100",
    revoked: "bg-rose-400/15 text-rose-100",
    blocked: "bg-rose-500/20 text-rose-100",
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${styles[status]}`}>
      {status}
    </span>
  );
}

function ActionButton({
  label,
  active,
  onClick,
  disabled = false,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        active
          ? "bg-white text-[#1a1028]"
          : "border border-white/10 bg-white/[0.03] text-[#efe8fb] hover:bg-white/8"
      }`}
    >
      {label}
    </button>
  );
}
