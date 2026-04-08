
export type EdgeState = 0 | 1 | -1; // 0: unknown, 1: line, -1: empty

export interface SolverState {
  rows: number;
  cols: number;
  cells: (number | null)[][];
  hEdges: EdgeState[][]; // (rows + 1) x cols
  vEdges: EdgeState[][]; // rows x (cols + 1)
}

export class SlitherlinkSolver {
  private rows: number;
  private cols: number;
  private cells: (number | null)[][];
  private hEdges: EdgeState[][];
  private vEdges: EdgeState[][];

  constructor(rows: number, cols: number, cells: (number | null)[][]) {
    this.rows = rows;
    this.cols = cols;
    this.cells = cells;
    this.hEdges = Array.from({ length: rows + 1 }, () => Array(cols).fill(0));
    this.vEdges = Array.from({ length: rows }, () => Array(cols + 1).fill(0));
  }

  public solve(): SolverState | null {
    if (this.backtrack()) {
      return {
        rows: this.rows,
        cols: this.cols,
        cells: this.cells,
        hEdges: this.hEdges,
        vEdges: this.vEdges,
      };
    }
    return null;
  }

  private backtrack(): boolean {
    // 1. Apply logical deductions
    if (!this.applyLogic()) return false;

    // 2. Check if solved
    if (this.isSolved()) {
      return this.isSingleLoop();
    }

    // 3. Find an unknown edge and guess
    const nextEdge = this.findNextUnknown();
    if (!nextEdge) return this.isSolved() && this.isSingleLoop();

    const { type, r, c } = nextEdge;
    const backupH = this.hEdges.map(row => [...row]);
    const backupV = this.vEdges.map(row => [...row]);

    // Try LINE
    if (type === 'h') this.hEdges[r][c] = 1;
    else this.vEdges[r][c] = 1;

    if (this.backtrack()) return true;

    // Try EMPTY
    this.hEdges = backupH;
    this.vEdges = backupV;
    if (type === 'h') this.hEdges[r][c] = -1;
    else this.vEdges[r][c] = -1;

    if (this.backtrack()) return true;

    // Backtrack
    this.hEdges = backupH;
    this.vEdges = backupV;
    return false;
  }

  private applyLogic(): boolean {
    let changed = true;
    while (changed) {
      changed = false;

      // Rule: Cell constraints
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const val = this.cells[r][c];
          if (val === null) continue;

          const edges = this.getCellEdges(r, c);
          const lines = edges.filter(e => this.getEdge(e) === 1).length;
          const empties = edges.filter(e => this.getEdge(e) === -1).length;

          if (lines > val || empties > 4 - val) return false;

          if (lines === val) {
            for (const e of edges) {
              if (this.getEdge(e) === 0) {
                this.setEdge(e, -1);
                changed = true;
              }
            }
          } else if (empties === 4 - val) {
            for (const e of edges) {
              if (this.getEdge(e) === 0) {
                this.setEdge(e, 1);
                changed = true;
              }
            }
          }
        }
      }

      // Rule: Vertex constraints (0 or 2 lines)
      for (let r = 0; r <= this.rows; r++) {
        for (let c = 0; c <= this.cols; c++) {
          const edges = this.getVertexEdges(r, c);
          const lines = edges.filter(e => this.getEdge(e) === 1).length;
          const empties = edges.filter(e => this.getEdge(e) === -1).length;
          const total = edges.length;

          if (lines > 2) return false;
          if (lines === 1 && empties === total - 1) return false;

          if (lines === 2) {
            for (const e of edges) {
              if (this.getEdge(e) === 0) {
                this.setEdge(e, -1);
                changed = true;
              }
            }
          } else if (empties === total - 1 && lines === 0) {
            // If 3 are empty, the 4th must be empty (no loose ends)
            for (const e of edges) {
              if (this.getEdge(e) === 0) {
                this.setEdge(e, -1);
                changed = true;
              }
            }
          } else if (empties === total - 2 && lines === 1) {
            // If 2 are empty and 1 is line, the 4th must be line
            for (const e of edges) {
              if (this.getEdge(e) === 0) {
                this.setEdge(e, 1);
                changed = true;
              }
            }
          }
        }
      }
      
      // Rule: No small loops
      if (!this.checkPartialLoops()) return false;
    }
    return true;
  }

  private checkPartialLoops(): boolean {
    // If a closed loop is formed, it must contain all lines.
    // If we have a closed loop and there are other lines or unknown edges that MUST be lines, it's invalid.
    const visited = new Set<string>();
    const lines = this.getAllLines();
    if (lines.length === 0) return true;

    for (const start of lines) {
      const key = `${start.type}-${start.r}-${start.c}`;
      if (visited.has(key)) continue;

      const loop = this.traceLoop(start);
      if (loop.isClosed) {
        if (loop.edges.length < lines.length) {
          // Found a small loop
          return false;
        }
        // If it's closed and contains all lines, but there are unknown edges that could be lines?
        // Actually, if it's closed and contains all CURRENT lines, we need to be careful.
        // For now, small loop detection is enough.
      }
      for (const e of loop.edges) {
        visited.add(`${e.type}-${e.r}-${e.c}`);
      }
    }
    return true;
  }

  private traceLoop(start: { type: 'h' | 'v', r: number, c: number }) {
    const edges: { type: 'h' | 'v', r: number, c: number }[] = [start];
    let current = start;
    let prevVertex = { r: start.r, c: start.c };
    let currentVertex = start.type === 'h' ? { r: start.r, c: start.c + 1 } : { r: start.r + 1, c: start.c };

    while (true) {
      const nextEdges = this.getVertexEdges(currentVertex.r, currentVertex.c)
        .filter(e => this.getEdge(e) === 1 && !(e.type === current.type && e.r === current.r && e.c === current.c));

      if (nextEdges.length === 0) return { edges, isClosed: false };
      if (nextEdges.length > 1) return { edges, isClosed: false }; // Branching (shouldn't happen with logic)

      const next = nextEdges[0];
      edges.push(next);
      if (next.type === 'h' && next.r === start.r && next.c === start.c) return { edges, isClosed: true };
      if (next.type === 'v' && next.r === start.r && next.c === start.c) return { edges, isClosed: true };

      // Update vertex
      const v1 = next.type === 'h' ? { r: next.r, c: next.c } : { r: next.r, c: next.c };
      const v2 = next.type === 'h' ? { r: next.r, c: next.c + 1 } : { r: next.r + 1, c: next.c };
      
      const nextVertex = (v1.r === currentVertex.r && v1.c === currentVertex.c) ? v2 : v1;
      
      if (nextVertex.r === start.r && nextVertex.c === start.c) return { edges, isClosed: true };
      
      current = next;
      currentVertex = nextVertex;

      if (edges.length > (this.rows + 1) * (this.cols + 1)) break; // Safety
    }
    return { edges, isClosed: false };
  }

  private getAllLines() {
    const res: { type: 'h' | 'v', r: number, c: number }[] = [];
    for (let r = 0; r <= this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.hEdges[r][c] === 1) res.push({ type: 'h', r, c });
      }
    }
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c <= this.cols; c++) {
        if (this.vEdges[r][c] === 1) res.push({ type: 'v', r, c });
      }
    }
    return res;
  }

  private isSolved(): boolean {
    for (let r = 0; r <= this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.hEdges[r][c] === 0) return false;
      }
    }
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c <= this.cols; c++) {
        if (this.vEdges[r][c] === 0) return false;
      }
    }
    return true;
  }

  private isSingleLoop(): boolean {
    const lines = this.getAllLines();
    if (lines.length === 0) return false;
    const loop = this.traceLoop(lines[0]);
    return loop.isClosed && loop.edges.length === lines.length;
  }

  private findNextUnknown() {
    // Heuristic: pick edge near a constraint
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.cells[r][c] !== null) {
          const edges = this.getCellEdges(r, c);
          for (const e of edges) {
            if (this.getEdge(e) === 0) return e;
          }
        }
      }
    }
    // Fallback
    for (let r = 0; r <= this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.hEdges[r][c] === 0) return { type: 'h' as const, r, c };
      }
    }
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c <= this.cols; c++) {
        if (this.vEdges[r][c] === 0) return { type: 'v' as const, r, c };
      }
    }
    return null;
  }

  private getCellEdges(r: number, c: number) {
    return [
      { type: 'h' as const, r, c },         // top
      { type: 'h' as const, r: r + 1, c }, // bottom
      { type: 'v' as const, r, c },         // left
      { type: 'v' as const, r, c: c + 1 }, // right
    ];
  }

  private getVertexEdges(r: number, c: number) {
    const res: { type: 'h' | 'v', r: number, c: number }[] = [];
    if (c > 0) res.push({ type: 'h', r, c: c - 1 }); // left
    if (c < this.cols) res.push({ type: 'h', r, c }); // right
    if (r > 0) res.push({ type: 'v', r: r - 1, c }); // top
    if (r < this.rows) res.push({ type: 'v', r, c }); // bottom
    return res;
  }

  private getEdge(e: { type: 'h' | 'v', r: number, c: number }): EdgeState {
    return e.type === 'h' ? this.hEdges[e.r][e.c] : this.vEdges[e.r][e.c];
  }

  private setEdge(e: { type: 'h' | 'v', r: number, c: number }, val: EdgeState) {
    if (e.type === 'h') this.hEdges[e.r][e.c] = val;
    else this.vEdges[e.r][e.c] = val;
  }
}
