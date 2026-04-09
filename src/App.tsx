/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Settings2, 
  Play, 
  RotateCcw, 
  Trash2, 
  Info, 
  ChevronRight, 
  ChevronLeft,
  Loader2,
  CheckCircle2,
  XCircle,
  Upload,
  Camera,
  RefreshCw,
  Clipboard,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Move
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { SlitherlinkSolver, SolverState, EdgeState } from '@/src/lib/slitherlink-solver';
import { recognizeGridFromImage, recheckGrid } from '@/src/services/geminiService';
import { cn } from '@/lib/utils';

export default function App() {
  const [rows, setRows] = useState(6);
  const [cols, setCols] = useState(6);
  const [grid, setGrid] = useState<(number | null)[][]>(() => 
    Array.from({ length: 6 }, () => Array(6).fill(null))
  );
  const [solution, setSolution] = useState<SolverState | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [lastImage, setLastImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Base cell size
  const baseCellSize = 40;
  const cellSize = baseCellSize * zoom;

  // Sync grid when rows/cols change
  useEffect(() => {
    setGrid(prev => {
      const newGrid = Array.from({ length: rows }, (_, r) => 
        Array.from({ length: cols }, (_, c) => (prev[r]?.[c] !== undefined ? prev[r][c] : null))
      );
      return newGrid;
    });
    setSolution(null);
    setError(null);
  }, [rows, cols]);

  // Handle Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            processImageFile(blob);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [rows, cols]); // Re-bind if needed, though logic is mostly independent

  const handleCellClick = (r: number, c: number) => {
    if (isSolving) return;
    setGrid(prev => {
      const next = prev.map(row => [...row]);
      const current = next[r][c];
      if (current === null) next[r][c] = 0;
      else if (current === 3) next[r][c] = null;
      else next[r][c] = current + 1;
      return next;
    });
    setSolution(null);
  };

  const handleSolve = useCallback(() => {
    setIsSolving(true);
    setError(null);
    
    // Use a timeout to allow UI to update before heavy calculation
    setTimeout(() => {
      try {
        const solver = new SlitherlinkSolver(rows, cols, grid);
        const result = solver.solve();
        if (result) {
          setSolution(result);
        } else {
          setError("No solution found for this puzzle.");
        }
      } catch (e) {
        setError("An error occurred while solving.");
        console.error(e);
      } finally {
        setIsSolving(false);
      }
    }, 100);
  }, [rows, cols, grid]);

  const handleReset = () => {
    setSolution(null);
    setError(null);
  };

  const handleClear = () => {
    setGrid(Array.from({ length: rows }, () => Array(cols).fill(null)));
    setSolution(null);
    setError(null);
    setLastImage(null);
  };

  const processImageFile = (file: File) => {
    setIsRecognizing(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      const base64Data = base64.split(',')[1];
      const mimeType = base64.split(',')[0].split(':')[1].split(';')[0];
      
      setLastImage({ data: base64Data, mimeType });

      try {
        const result = await recognizeGridFromImage(base64Data, mimeType);
        setRows(result.rows);
        setCols(result.cols);
        setGrid(result.cells);
        setSolution(null);
      } catch (err: any) {
        if (err.message === "MISSING_API_KEY") {
          const key = prompt("Please enter your Gemini API Key to use image recognition:");
          if (key) {
            localStorage.setItem('GEMINI_API_KEY', key);
            window.location.reload(); // Reload to re-initialize AI with new key
          } else {
            setError("Gemini API Key is required for image recognition.");
          }
        } else {
          setError("Failed to recognize puzzle. Please try a clearer image.");
        }
        console.error(err);
      } finally {
        setIsRecognizing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handleRecheck = async () => {
    if (!lastImage) return;

    setIsRecognizing(true);
    setError(null);

      try {
        const result = await recheckGrid(lastImage.data, lastImage.mimeType, grid);
        setRows(result.rows);
        setCols(result.cols);
        setGrid(result.cells);
        setSolution(null);
      } catch (err: any) {
        if (err.message === "MISSING_API_KEY") {
          const key = prompt("Please enter your Gemini API Key to use image recognition:");
          if (key) {
            localStorage.setItem('GEMINI_API_KEY', key);
            window.location.reload();
          } else {
            setError("Gemini API Key is required for image recognition.");
          }
        } else {
          setError("AI re-check failed. Please try again or adjust manually.");
        }
        console.error(err);
      } finally {
        setIsRecognizing(false);
      }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-white rounded-sm rotate-45" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Slitherlink Solver</h1>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="gap-2 text-gray-500 hover:text-black"
            onClick={() => setShowRules(!showRules)}
          >
            <Info className="w-4 h-4" />
            {showRules ? "Hide Rules" : "How to Play"}
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid lg:grid-cols-[1fr_350px] gap-8">
        {/* Left Column: Grid */}
        <div className="flex flex-col bg-white rounded-3xl border border-gray-200 shadow-sm relative overflow-hidden h-[700px]">
          {/* Grid Background Pattern */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
               style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

          {/* Zoom Controls */}
          <div className="absolute top-4 right-4 z-50 flex flex-col gap-2">
            <div className="bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl p-1 shadow-sm flex flex-col gap-1">
              <Button 
                variant="ghost" 
                size="icon" 
                className="w-8 h-8 rounded-lg" 
                onClick={() => setZoom(prev => Math.min(prev + 0.2, 3))}
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="w-8 h-8 rounded-lg" 
                onClick={() => setZoom(prev => Math.max(prev - 0.2, 0.4))}
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </Button>
              <div className="h-px bg-gray-100 mx-1" />
              <Button 
                variant="ghost" 
                size="icon" 
                className="w-8 h-8 rounded-lg" 
                onClick={() => setZoom(1)}
                title="Reset Zoom"
              >
                <Maximize2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl px-2 py-1 shadow-sm text-[10px] font-bold text-gray-400 text-center">
              {Math.round(zoom * 100)}%
            </div>
          </div>

          {/* Scrollable Viewport */}
          <div className="flex-1 overflow-auto p-12 flex items-center justify-center scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
            <div className="relative z-10 flex flex-col items-center gap-6">
              {isRecognizing && (
                <div className="absolute inset-0 z-50 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 rounded-3xl">
                  <Loader2 className="w-10 h-10 animate-spin text-black" />
                  <p className="text-sm font-medium animate-pulse">Analyzing Puzzle Image...</p>
                </div>
              )}
              
              {/* The Grid Container */}
              <div 
                className="relative select-none bg-white shadow-xl rounded-sm ring-1 ring-gray-100"
                style={{ 
                  width: cols * cellSize + cellSize, 
                  height: rows * cellSize + cellSize 
                }}
              >
                {/* Interaction Layer (Cells) */}
                <div className="absolute z-40 grid" style={{ 
                  top: cellSize / 2,
                  left: cellSize / 2,
                  width: cols * cellSize,
                  height: rows * cellSize,
                  gridTemplateColumns: `repeat(${cols}, 1fr)`,
                  gridTemplateRows: `repeat(${rows}, 1fr)`
                }}>
                  {grid.map((row, r) => (
                    row.map((val, c) => (
                      <div 
                        key={`cell-int-${r}-${c}`}
                        onClick={() => handleCellClick(r, c)}
                        className={cn(
                          "flex items-center justify-center font-mono font-bold cursor-pointer transition-all duration-200 hover:bg-black/[0.02]",
                          val !== null ? "text-black" : "text-transparent"
                        )}
                        style={{ fontSize: Math.max(12, cellSize * 0.5) }}
                      >
                        {val !== null ? val : ""}
                      </div>
                    ))
                  ))}
                </div>

                {/* SVG Layer (Dots and Lines) */}
                <svg 
                  className="absolute pointer-events-none overflow-visible z-20"
                  style={{ 
                    top: cellSize / 2,
                    left: cellSize / 2
                  }}
                  width={cols * cellSize}
                  height={rows * cellSize}
                  viewBox={`0 0 ${cols * cellSize} ${rows * cellSize}`}
                >
                  {/* Horizontal Edges */}
                  {Array.from({ length: rows + 1 }).map((_, r) => (
                    Array.from({ length: cols }).map((_, c) => {
                      const state = solution?.hEdges[r][c] ?? 0;
                      if (state === 0) return null;
                      const x1 = c * cellSize;
                      const x2 = (c + 1) * cellSize;
                      const y = r * cellSize;
                      
                      if (state === 1) {
                        return (
                          <motion.line
                            key={`hedge-line-${r}-${c}`}
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            x1={x1 + 2}
                            y1={y}
                            x2={x2 - 2}
                            y2={y}
                            stroke="black"
                            strokeWidth={Math.max(1.5, 3 * zoom)}
                            strokeLinecap="round"
                          />
                        );
                      } else {
                        return (
                          <text
                            key={`hedge-x-${r}-${c}`}
                            x={(x1 + x2) / 2}
                            y={y}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            className="fill-gray-300 font-bold"
                            style={{ fontSize: Math.max(8, 12 * zoom) }}
                          >
                            ×
                          </text>
                        );
                      }
                    })
                  ))}

                  {/* Vertical Edges */}
                  {Array.from({ length: rows }).map((_, r) => (
                    Array.from({ length: cols + 1 }).map((_, c) => {
                      const state = solution?.vEdges[r][c] ?? 0;
                      if (state === 0) return null;
                      const y1 = r * cellSize;
                      const y2 = (r + 1) * cellSize;
                      const x = c * cellSize;

                      if (state === 1) {
                        return (
                          <motion.line
                            key={`vedge-line-${r}-${c}`}
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            x1={x}
                            y1={y1 + 2}
                            x2={x}
                            y2={y2 - 2}
                            stroke="black"
                            strokeWidth={Math.max(1.5, 3 * zoom)}
                            strokeLinecap="round"
                          />
                        );
                      } else {
                        return (
                          <text
                            key={`vedge-x-${r}-${c}`}
                            x={x}
                            y={(y1 + y2) / 2}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            className="fill-gray-300 font-bold"
                            style={{ fontSize: Math.max(8, 12 * zoom) }}
                          >
                            ×
                          </text>
                        );
                      }
                    })
                  ))}

                  {/* Dots */}
                  {Array.from({ length: rows + 1 }).map((_, r) => (
                    Array.from({ length: cols + 1 }).map((_, c) => (
                      <circle
                        key={`dot-${r}-${c}`}
                        cx={c * cellSize}
                        cy={r * cellSize}
                        r={Math.max(1, 2.5 * zoom)}
                        className="fill-gray-600"
                      />
                    ))
                  ))}
                </svg>
              </div>
            </div>
          </div>

          {/* Status Messages Overlay */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50">
            <AnimatePresence mode="wait">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 text-red-500 bg-white px-4 py-2 rounded-full text-sm font-medium border border-red-100 shadow-lg"
                >
                  <XCircle className="w-4 h-4" />
                  {error}
                </motion.div>
              )}
              {solution && !error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 text-green-600 bg-white px-4 py-2 rounded-full text-sm font-medium border border-green-100 shadow-lg"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Puzzle Solved!
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Controls */}
        <div className="space-y-6">
          <Card className="border-gray-200 shadow-sm overflow-hidden">
            <CardHeader className="bg-gray-50/50 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-gray-500" />
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-gray-500">Grid Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <Label className="text-sm font-medium">Rows: {rows}</Label>
                </div>
                <Slider 
                  value={[rows]} 
                  onValueChange={(v) => {
                    if (Array.isArray(v)) setRows(v[0]);
                    else if (typeof v === 'number') setRows(v);
                  }} 
                  min={4} 
                  max={20} 
                  step={1} 
                  disabled={isSolving}
                />
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <Label className="text-sm font-medium">Columns: {cols}</Label>
                </div>
                <Slider 
                  value={[cols]} 
                  onValueChange={(v) => {
                    if (Array.isArray(v)) setCols(v[0]);
                    else if (typeof v === 'number') setCols(v);
                  }} 
                  min={4} 
                  max={20} 
                  step={1} 
                  disabled={isSolving}
                />
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileUpload}
            />
            <Button 
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSolving || isRecognizing}
              className="col-span-2 h-12 border-dashed border-2 border-gray-200 hover:border-black hover:bg-gray-50 rounded-xl transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 leading-none"
            >
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4" />
                <span className="font-semibold">Upload or Paste Image</span>
              </div>
              <span className="text-[10px] text-gray-400 font-normal">Ctrl+V to paste anywhere</span>
            </Button>
            
            {lastImage && (
              <Button 
                variant="secondary"
                onClick={handleRecheck}
                disabled={isSolving || isRecognizing}
                className="col-span-2 h-10 bg-blue-50 text-blue-600 hover:bg-blue-100 border-blue-100 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <RefreshCw className={cn("w-4 h-4", isRecognizing && "animate-spin")} />
                AI Re-check Grid
              </Button>
            )}

            <Button 
              onClick={handleSolve} 
              disabled={isSolving || !!solution || isRecognizing}
              className="col-span-2 h-12 bg-black hover:bg-gray-800 text-white rounded-xl transition-all active:scale-95"
            >
              {isSolving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Solving...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2 fill-current" />
                  Solve Puzzle
                </>
              )}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleReset}
              disabled={isSolving || !solution}
              className="h-12 border-gray-200 hover:bg-gray-50 rounded-xl transition-all active:scale-95"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
            <Button 
              variant="outline" 
              onClick={handleClear}
              disabled={isSolving}
              className="h-12 border-gray-200 hover:bg-gray-50 text-red-500 hover:text-red-600 rounded-xl transition-all active:scale-95"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Clear
            </Button>
          </div>

          <AnimatePresence>
            {showRules && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <Card className="border-blue-100 bg-blue-50/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2 text-blue-900">
                      <Info className="w-4 h-4" />
                      Rules of Slitherlink
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-2 text-blue-800 leading-relaxed">
                    <p>• Connect adjacent dots with lines to form a <strong>single continuous loop</strong>.</p>
                    <p>• Numbers in cells indicate how many of its <strong>four sides</strong> are part of the loop.</p>
                    <p>• The loop cannot intersect itself or branch off.</p>
                    <p>• Every dot must have either <strong>zero or two</strong> lines connected to it.</p>
                    <p className="pt-2 font-semibold italic">Tip: Click cells to cycle through numbers (0, 1, 2, 3, empty).</p>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 text-center text-gray-400 text-xs uppercase tracking-widest">
          Slitherlink Puzzle Solver • Built with Love and Precision
        </div>
      </footer>
    </div>
  );
}
