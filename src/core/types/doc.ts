/** Core data structures for the grid: the Document and everything attached to it. */

export type RowId = string;
/** 'name', the day slots 'day-1'…'day-N', and the product-defined columns. Columns are frozen by the product; users cannot insert any. */
export type ColumnId = string;
/** category = container row (may have children, shows an aggregate); item = leaf. A "group" is a nested category. */
export type RowType = 'category' | 'item';

/** A row in the grid. */
export interface DocRow {
  id: RowId;
  type: RowType;
  /** null = top level. Items always sit under a category; groups are categories with another category as a parent; categories are categories with a null parent. Only categories can be parents. */
  parent: RowId | null;
}

export type CellValue = number | string | null;
export type MarkId = string;
/** Mark types are open; features register theirs ('highlight', 'travel', …). */
export type MarkType = string;
/** One mark stacked on one cell. The value's meaning is owned by the mark kind — highlight carries color and name, travel has none. Entries have their own ids so undo restores exactly one entry without touching the others on the same cell. */
export interface MarkEntry {
  id: MarkId;
  type: MarkType;
  value: string;
}

export type RecordId = string;
export type UserId = string;
/** Record types are open ('comment', 'email-share', …). */
export type RecordType = string;
/** A record hangs on a cell: comments for now, mentions and contents live in the content. */
export interface DocRecord {
  id: RecordId;
  type: RecordType;
  userId: UserId;
  /** Timestamp of creation. */
  createdAt: number;
  updatedAt: number;
}

export interface Doc {
  /** Every live row in the document. */
  rows: Map<RowId, DocRow>;
  /** Display position = walking rootOrder + children; never a stored index. */
  rootOrder: RowId[];
  children: Map<RowId, RowId[]>;
  /** Sparse (row, column) → value; missing key = empty cell. */
  cells: Map<RowId, Map<ColumnId, CellValue>>;
  /** Sparse (row, column) → stacked marks; missing key = none. Several marks can share one cell. */
  marks: Map<RowId, Map<ColumnId, MarkEntry[]>>;
  /** Live records per row, ordered by creation. Deleted records leave the Doc; the log keeps them and undo re-adds by id. */
  records: Map<RowId, DocRecord[]>;
}
