/** Files picked on the home page, kept in memory until the tool page that opens next takes them. */
let pending: File[] = [];

export function setPendingFiles(files: File[]) {
  pending = files;
}

export function takePendingFiles(): File[] {
  const files = pending;
  pending = [];
  return files;
}
