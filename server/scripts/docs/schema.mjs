/**
 * Đọc cấu trúc PostgreSQL để tài liệu và ERD phản ánh đúng các bảng đang tồn tại.
 */
export async function readSchema(pool) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const names = (
      await db.query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name<>'_prisma_migrations' ORDER BY table_name",
      )
    ).rows;
    const tables = [];
    for (const { table_name: name } of names) {
      const columns = (
        await db.query(
          `SELECT column_name,data_type,udt_name,is_nullable,column_default,character_maximum_length,numeric_precision,numeric_scale FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position`,
          [name],
        )
      ).rows;
      const constraints = (
        await db.query(
          `SELECT c.conname,c.contype,pg_get_constraintdef(c.oid) AS definition,
        ARRAY(SELECT a.attname::text FROM unnest(c.conkey) WITH ORDINALITY k(num,pos) JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=k.num ORDER BY k.pos) AS columns,
        CASE WHEN c.contype='f' THEN c.confrelid::regclass::text END AS referenced_table,
        CASE WHEN c.contype='f' THEN ARRAY(SELECT a.attname::text FROM unnest(c.confkey) WITH ORDINALITY k(num,pos) JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=k.num ORDER BY k.pos) END AS referenced_columns
        FROM pg_constraint c WHERE c.conrelid=('public.'||$1)::regclass ORDER BY c.contype,c.conname`,
          [name],
        )
      ).rows;
      const indexes = (
        await db.query(
          "SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename=$1 ORDER BY indexname",
          [name],
        )
      ).rows;
      tables.push({ name, columns, constraints, indexes });
    }
    const enums = (
      await db.query(
        "SELECT t.typname,array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS values FROM pg_type t JOIN pg_enum e ON e.enumtypid=t.oid GROUP BY t.typname ORDER BY t.typname",
      )
    ).rows;
    await db.query("COMMIT");
    return { tables, enums };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

/**
 * Giữ tên kiểu dữ liệu gốc, bao gồm độ dài chuỗi và độ chính xác của số tiền.
 */
export function columnType(column) {
  if (column.data_type === "USER-DEFINED") return column.udt_name;
  if (column.data_type === "numeric")
    return `numeric(${column.numeric_precision},${column.numeric_scale})`;
  if (column.character_maximum_length)
    return `${column.data_type}(${column.character_maximum_length})`;
  return column.data_type;
}
