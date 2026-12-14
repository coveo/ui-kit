/**
 * Formats JSON the way the scenario files are written: a value stays on one line when it fits in
 * the print width, else its members go one per line. oxfmt keeps that layout.
 */
export function formatJson(value: unknown, width = 100): string {
  return `${format(value, '', 0, width)}\n`;
}

function inline(value: unknown): string {
  return JSON.stringify(value, null, 1)
    .replace(/\n\s*/g, ' ')
    .replace(/([[{]) /g, '$1')
    .replace(/ ([\]}])/g, '$1');
}

// `column` is where the value starts on its line; `indent` is the indentation of that line.
function format(value: unknown, indent: string, column: number, width: number): string {
  const oneLine = inline(value);
  // The trailing comma or bracket takes one more column.
  if (column + oneLine.length + 1 <= width || typeof value !== 'object' || value === null) {
    return oneLine;
  }
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    const items = value.map((item) => `${inner}${format(item, inner, inner.length, width)}`);
    return `[\n${items.join(',\n')}\n${indent}]`;
  }
  const members = Object.entries(value as Record<string, unknown>)
    .filter(([, member]) => member !== undefined)
    .map(([key, member]) => {
      const prefix = `${inner}${JSON.stringify(key)}: `;
      return `${prefix}${format(member, inner, prefix.length, width)}`;
    });
  return `{\n${members.join(',\n')}\n${indent}}`;
}
