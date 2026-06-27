import { LogEntry } from "./types";

interface ConsolePanelProps {
  entries: LogEntry[];
}

const LOG_TYPE_CLASS: Record<LogEntry["type"], string> = {
  success: "console-log-type--success",
  error: "console-log-type--error",
  info: "console-log-type--info",
  warn: "console-log-type--warn",
};

const LOG_ROW_CLASS: Record<LogEntry["type"], string> = {
  success: "",
  error: "console-log--error",
  info: "",
  warn: "console-log--warn",
};

export function ConsolePanel({ entries }: ConsolePanelProps) {
  return (
    <section className="console-panel">
      <div className="console-header">
        <div className="console-tabs">
          <button className="console-tab console-tab--active">MESSAGES</button>
          <button className="console-tab console-tab--disabled" disabled>OUTPUT</button>
          <button className="console-tab console-tab--disabled" disabled>PROBLEMS</button>
        </div>
        <span className="console-count">
          {entries.length} message{entries.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="console-body">
        {entries.map((entry, i) => (
          <div key={i} className={`console-log ${LOG_ROW_CLASS[entry.type]}`}>
            <span className={`console-log-type ${LOG_TYPE_CLASS[entry.type]}`}>
              [{entry.type.toUpperCase()}]
            </span>
            <span className={entry.type === "error" ? "console-log-message--error" : "console-log-message"}>
              {entry.message}
            </span>
            {entry.timestamp && (
              <span className="console-timestamp">{entry.timestamp}</span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
