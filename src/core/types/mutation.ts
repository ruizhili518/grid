/**
 * One gesture = one mutation. The log is append-only: undo and redo are new
 * mutations, never rewrites. See docs/decisions.md (命令 / 撤销 / 多人下的撤销)
 * and docs/operation-classes.md.
 */
import type {
  ActorId,
  CellValue,
  ColumnId,
  DocRecord,
  DocRow,
  MarkEntry,
  MarkId,
  RecordId,
  RowId,
} from './doc';

export type MutationId = string; // uuid, generated at dispatch, written to IndexedDB immediately
export type SessionId = string; // one editing session on one device; the undo stack is scoped to it

/** The eight mutations. Columns are frozen by the product, so there are no column mutations. */
export type MutationKind =
  | 'insertRows'
  | 'deleteRows'
  | 'reorderRows'
  | 'setCells'
  | 'setMarks'
  | 'appendRecord'
  | 'editRecord'
  | 'deleteRecord';

/** Where rows sit: under which parent, at which index among that parent's children. Only categories can be parents; items never sit at top level. */
export interface RowPlacement {
  parent: RowId | null;
  index: number;
}

export interface CellPatch {
  rowId: RowId;
  columnId: ColumnId;
  /** null = clear the cell (remove the sparse key). */
  value: CellValue;
}

export interface MarkAdd {
  rowId: RowId;
  columnId: ColumnId;
  entry: MarkEntry;
}

export interface MarkRemove {
  rowId: RowId;
  columnId: ColumnId;
  markId: MarkId;
}

/**
 * insertRows doubles as the reverse of deleteRows: deleting a row takes its cells,
 * marks and records with it, and undoing the delete must put all of it back as ONE
 * appended mutation. A user-initiated insert leaves cells/marks/records empty unless
 * it copies fields (backlog pick).
 */
export type MutationPayload =
  | {
      kind: 'insertRows';
      placement: RowPlacement;
      rows: DocRow[];
      cells: CellPatch[];
      marks: MarkAdd[];
      records: DocRecord[];
    }
  | { kind: 'deleteRows'; rowIds: RowId[] } // one gesture may delete several rows (multi-select)
  /** Item → another category or group; a group carries its items but never leaves to top level; a category carries its whole subtree; a top-level category dropped into another category becomes a group (kind never changes). */
  | { kind: 'reorderRows'; rowId: RowId; placement: RowPlacement }
  /** One gesture (type, paste, fill) = one mutation, however many cells it touched. */
  | { kind: 'setCells'; cells: CellPatch[] }
  /** Entry-level add/remove: undoing one highlight never touches other marks on the same cell. */
  | { kind: 'setMarks'; add: MarkAdd[]; remove: MarkRemove[] }
  | { kind: 'appendRecord'; record: DocRecord }
  /** An edit is a new version of the record; the log keeps every version. */
  | { kind: 'editRecord'; recordId: RecordId; content: string }
  /** Removes the record from the Doc; the log keeps the tombstone and undo re-adds it by id. */
  | { kind: 'deleteRecord'; recordId: RecordId };

export interface Mutation {
  /** Schema version; the server migrates older mutations on read. */
  v: 1;
  id: MutationId;
  /** Who did it: attribution on cells, notifications, and the insertRows-undo skip rule. */
  actor: ActorId;
  /** Which editing session: undo stacks are per session; the insertRows-undo skip rule checks "not from this session". */
  session: SessionId;
  /** Client clock at dispatch. Display only — log order (server seq) is the truth. */
  ts: number;
  /** Must agree with payload.kind; lets the server filter and index without parsing payloads. */
  kind: MutationKind;
  payload: MutationPayload;
  /**
   * Every row this mutation touches, denormalized (insert → the new rows, delete →
   * the whole deleted subtree, else the rows named in the payload). The insertRows-undo
   * scan, permission checks and notifications read this instead of payloads.
   */
  targets: RowId[];
  /** Assigned by the server on append; clients use it to detect SSE gaps. Never sent by clients. */
  seq?: number;
}
