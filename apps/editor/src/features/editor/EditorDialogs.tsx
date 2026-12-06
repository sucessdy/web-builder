import type { WorkspaceMember } from "../auth/context/auth-context";
import type { AiMessage } from "../../lib/api-client";
import type { ExportTarget } from "../../lib/code-export";
import { Icon } from "../icons/Icon";

type EditorDialogsProps = {
  aiOpen: boolean;
  aiPrompt: string;
  aiWorking: boolean;
  aiHistory: AiMessage[];
  notice: string;
  exportOpen: boolean;
  exportTarget: ExportTarget;
  membersOpen: boolean;
  members: WorkspaceMember[];
  memberEmail: string;
  memberRole: "editor" | "viewer";
  memberMessage: string;
  publishOpen: boolean;
  onAiClose: () => void;
  onAiPromptChange: (prompt: string) => void;
  onApplyPrompt: () => void;
  onExportClose: () => void;
  onExportTargetChange: (target: ExportTarget) => void;
  onExport: () => void;
  onMembersClose: () => void;
  onMemberEmailChange: (email: string) => void;
  onMemberRoleChange: (role: "editor" | "viewer") => void;
  onSaveMember: () => void;
  onNoticeDismiss: () => void;
  onPublishClose: () => void;
};

export function EditorDialogs({
  aiOpen,
  aiPrompt,
  aiWorking,
  aiHistory,
  notice,
  exportOpen,
  exportTarget,
  membersOpen,
  members,
  memberEmail,
  memberRole,
  memberMessage,
  publishOpen,
  onAiClose,
  onAiPromptChange,
  onApplyPrompt,
  onExportClose,
  onExportTargetChange,
  onExport,
  onMembersClose,
  onMemberEmailChange,
  onMemberRoleChange,
  onSaveMember,
  onNoticeDismiss,
  onPublishClose,
}: EditorDialogsProps) {
  return (
    <>
      {aiOpen && (
        <div
          className="modal-backdrop animate-fade-in"
          onClick={() => !aiWorking && onAiClose()}
        >
          <section
            className="builder-modal ai-builder-modal motion-safe:animate-slide-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-builder-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Close AI builder"
              disabled={aiWorking}
              onClick={onAiClose}
            >
              <Icon name="close" size={17} />
            </button>
            <div className="modal-mark ai-modal-mark">
              <Icon name="sparkles" size={20} />
            </div>
            <h2 id="ai-builder-title">What should we build?</h2>
            <p>
              Describe a complete website or a change to the current design.
              Builder AI will build or update the canvas for you.
            </p>
            <label className="field-label ai-prompt-label">
              What should Builder AI do?
              <textarea
                autoFocus
                rows={4}
                maxLength={4_000}
                disabled={aiWorking}
                placeholder="Build a modern website for a neighborhood coffee shop with a hero, menu highlights, reviews, and contact section."
                value={aiPrompt}
                onChange={(event) => onAiPromptChange(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === "Enter")
                    onApplyPrompt();
                }}
              />
            </label>
            <div className="ai-connection-note">
              AI requests run through the NestJS server. Set AI_API_URL,
              AI_API_KEY, and AI_MODEL in apps/api/.env to enable model
              responses.
            </div>
            <div className="ai-history-log" aria-live="polite">
              {aiHistory.length === 0 && (
                <p className="ai-history-empty">
                  One prompt can build a full page. Follow up with requests like
                  “make the hero darker” or “add a pricing section.”
                </p>
              )}
              {aiHistory.slice(-6).map((message, index) => (
                <div
                  className={`ai-history-message ${message.role}`}
                  key={`${message.role}-${aiHistory.length - 6 + index}`}
                >
                  <b>{message.role === "user" ? "You" : "Builder AI"}</b>
                  <span>{message.content}</span>
                </div>
              ))}
              {aiWorking && (
                <div className="ai-history-empty">Building your design on the canvas…</div>
              )}
            </div>
            {notice && (
              <p className="ai-error" role="status">
                {notice}
              </p>
            )}
            <button
              className="modal-primary ai-primary-button"
              disabled={!aiPrompt.trim() || aiWorking}
              onClick={onApplyPrompt}
            >
              <Icon name="sparkles" size={15} />
              {aiWorking ? "Building…" : "Build / update canvas"}
            </button>
          </section>
        </div>
      )}

      {exportOpen && (
        <div className="modal-backdrop animate-fade-in" onClick={onExportClose}>
          <section
            className="builder-modal export-modal motion-safe:animate-slide-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Close export options"
              onClick={onExportClose}
            >
              <Icon name="close" size={17} />
            </button>
            <div className="eyebrow-label">CODE EXPORT</div>
            <h2 id="export-title">Choose your React setup</h2>
            <p>
              Download a self-contained, typed page component with responsive
              base styles.
            </p>
            <div className="export-options">
              <button
                className={
                  exportTarget === "react"
                    ? "export-option selected"
                    : "export-option"
                }
                onClick={() => onExportTargetChange("react")}
              >
                <b>React</b>
                <span>src/Page.tsx</span>
              </button>
              <button
                className={
                  exportTarget === "next"
                    ? "export-option selected"
                    : "export-option"
                }
                onClick={() => onExportTargetChange("next")}
              >
                <b>Next.js</b>
                <span>app/page.tsx</span>
              </button>
            </div>
            <button className="modal-primary" onClick={onExport}>
              <Icon name="download" size={15} /> Download page source
            </button>
          </section>
        </div>
      )}

      {membersOpen && (
        <div
          className="modal-backdrop animate-fade-in"
          onClick={onMembersClose}
        >
          <section
            className="builder-modal members-modal motion-safe:animate-slide-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="members-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Close workspace access"
              onClick={onMembersClose}
            >
              <Icon name="close" size={17} />
            </button>
            <div className="eyebrow-label">WORKSPACE</div>
            <h2 id="members-title">Manage access</h2>
            <p>
              People need an account before you can add them to this workspace.
            </p>
            <div className="member-list">
              {members.map((member) => (
                <div className="member-row" key={member.id}>
                  <span className="member-avatar">
                    {(member.name?.[0] ?? member.email[0]).toUpperCase()}
                  </span>
                  <span className="member-identity">
                    <b>{member.name}</b>
                    <small>{member.email}</small>
                  </span>
                  <span className="member-role">
                    {member.role}
                    {member.pending ? " · invited" : ""}
                  </span>
                </div>
              ))}
            </div>
            <div className="member-invite">
              <label className="field-label">
                Account email
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(event) => onMemberEmailChange(event.target.value)}
                  placeholder="teammate@example.com"
                />
              </label>
              <label className="field-label">
                Permission
                <select
                  value={memberRole}
                  onChange={(event) =>
                    onMemberRoleChange(
                      event.target.value as "editor" | "viewer",
                    )
                  }
                >
                  <option value="editor">Editor · can change the page</option>
                  <option value="viewer">Viewer · read only</option>
                </select>
              </label>
              <button
                className="modal-primary"
                disabled={!memberEmail.trim()}
                onClick={onSaveMember}
              >
                Add or update access
              </button>
            </div>
            {memberMessage && (
              <p className="member-message" role="status">
                {memberMessage}
              </p>
            )}
          </section>
        </div>
      )}

      {notice && !aiOpen && (
        <div className="builder-toast" role="status">
          <span>{notice}</span>
          <button aria-label="Dismiss message" onClick={onNoticeDismiss}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      {publishOpen && (
        <div
          className="modal-backdrop animate-fade-in"
          onClick={onPublishClose}
        >
          <div
            className="publish-modal motion-safe:animate-slide-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Close publish dialog"
              onClick={onPublishClose}
            >
              <Icon name="close" size={17} />
            </button>
            <div className="modal-mark">
              <Icon name="check" size={20} />
            </div>
            <h2 id="publish-title">Publishing is not configured</h2>
            <p>
              Connect a hosting provider to publish this page. You can export
              the page JSON or React source from the canvas toolbar.
            </p>
            <button className="modal-primary" onClick={onPublishClose}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
