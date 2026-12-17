import { useRef } from 'react';
import { backupName, createBackup, parseBackup } from '../../domain/backup';
import { localDate } from '../../domain/daily';
import type { Strings } from '../../i18n/i18n';
import { readAll, replaceAll } from '../../storage/local';
import { shareFile } from '../shareFile';

/** Секция «Резервная копия» экрана настроек (design.md «Настройки», фича 017). */
export function Backup({ s }: { s: Strings }) {
  const input = useRef<HTMLInputElement>(null);

  const save = () => {
    const now = new Date();
    void shareFile(backupName(localDate(now)), createBackup(readAll(), now.toISOString()));
  };

  const restore = async (file: File) => {
    const backup = parseBackup(await file.text());
    if (!backup) {
      window.alert(s.notBackup);
      return;
    }
    if (!window.confirm(s.restoreConfirm(s.date(backup.created)))) return;
    if (replaceAll(backup.entries)) window.location.reload();
    else window.alert(s.restoreFailed);
  };

  return (
    <section className="section" aria-labelledby="backup-title">
      <h2 className="section-title" id="backup-title">
        {s.backup}
      </h2>
      <div className="panel backup">
        <p className="row__text">{s.backupText}</p>
        <button type="button" className="btn" onClick={save}>
          {s.saveBackup}
        </button>
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          {s.restoreBackup}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Тот же файл можно выбрать ещё раз.
            event.target.value = '';
            if (file) void restore(file);
          }}
        />
      </div>
    </section>
  );
}
