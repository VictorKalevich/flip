/** На столько файл остаётся доступен для скачивания. */
const DOWNLOAD_MS = 60_000;

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_MS);
}

/** Отдаёт файл через «Поделиться»; где файлом делиться нельзя — скачивает. */
export async function shareFile(name: string, text: string): Promise<void> {
  const file = new File([text], name, { type: 'application/json' });
  if (!navigator.canShare?.({ files: [file] })) return download(file);
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    // Игрок закрыл меню «Поделиться» — это не ошибка.
    if (!(error instanceof DOMException && error.name === 'AbortError')) download(file);
  }
}
