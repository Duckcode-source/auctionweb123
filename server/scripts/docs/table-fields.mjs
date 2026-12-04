/** Đọc vai trò của từng trường để Markdown và Word dùng cùng một mô tả khóa. */
export function fieldKey(table, name) {
  const labels = [];
  if (table.constraints.some((c) => c.contype === "p" && c.columns.includes(name)))
    labels.push("PK");
  for (const c of table.constraints.filter((c) => c.contype === "f" && c.columns.includes(name))) {
    labels.push("FK → " + c.referenced_table + "." + c.referenced_columns[c.columns.indexOf(name)]);
  }
  if (
    table.constraints.some(
      (c) => c.contype === "u" && c.columns.length === 1 && c.columns[0] === name,
    )
  )
    labels.push("UNIQUE");
  return labels.join("; ") || "—";
}
