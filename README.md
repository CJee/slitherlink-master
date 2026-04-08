# Slitherlink Master

Slitherlink Master is a high-performance, AI-enhanced web application for solving Slitherlink (also known as Loopy or Fences) logic puzzles. It features a sophisticated logical solver, an interactive SVG-based grid, and advanced image recognition capabilities powered by Gemini 3 Flash.

## 🚀 Key Features

-   **AI Puzzle Recognition**: Upload or paste (Ctrl+V) a screenshot of a puzzle to automatically populate the grid.
-   **Intelligent Solver**: A hybrid solver that combines logical deduction with optimized backtracking to solve puzzles up to 20x20.
-   **Interactive SVG Grid**: Pixel-perfect rendering of dots, lines, and numbers with smooth animations.
-   **Dynamic Zoom & Pan**: Scrollable viewport with 40% to 300% zoom support for large-scale puzzles.
-   **AI Re-check**: A specialized "second pass" recognition mode to fix minor AI transcription errors.

## 📂 Project Structure & Functionality

This project is organized into clear modules for logic, services, and UI. Below is a guide to where specific functions and features are implemented:

### 🧠 Core Logic (`/src/lib/`)
-   **`slitherlink-solver.ts`**: Contains the `SlitherlinkSolver` class.
    -   `solve()`: The entry point for the solving algorithm.
    -   `applyRules()`: Implements core Slitherlink logic (e.g., 0-cell constraints, 3-cell patterns, vertex rules).
    -   `backtrack()`: Handles complex puzzles by exploring valid possibilities.
    -   `checkLoop()`: Ensures the final solution forms a single, continuous, non-intersecting loop.

### 🤖 AI Services (`/src/services/`)
-   **`geminiService.ts`**: Manages communication with the Gemini API.
    -   `recognizeGridFromImage()`: Sends image data to Gemini to extract grid dimensions and cell numbers.
    -   `recheckGrid()`: A specialized prompt that provides the current grid state to Gemini for error correction.

### 🎨 Frontend & UI (`/src/`)
-   **`App.tsx`**: The main application component.
    -   **State Management**: Handles grid data, zoom levels, solving status, and image history.
    -   **Image Handling**: `processImageFile()` and the `paste` event listener manage file uploads and clipboard data.
    -   **Grid Rendering**: Uses a layered approach with an SVG overlay for lines/dots and a CSS Grid for cell interactions.
-   **`index.css`**: Global styles and Tailwind CSS configurations.

### 🛠️ Configuration
-   **`package.json`**: Project dependencies and scripts.
-   **`metadata.json`**: App name, description, and permissions.
-   **`vite.config.ts`**: Build and development server configuration.

## 🛠️ Tech Stack

-   **Framework**: React 19 with TypeScript
-   **Styling**: Tailwind CSS 4
-   **Animations**: Framer Motion (motion/react)
-   **Icons**: Lucide React
-   **AI**: Google Gemini 3 Flash Preview
-   **Build Tool**: Vite 6

## 📖 How to Use

1.  **Input the Puzzle**: 
    -   Manually click cells to cycle through numbers (0-3).
    -   **OR** Paste a screenshot (Ctrl+V).
    -   **OR** Click "Upload or Paste Image" to select a file.
2.  **Verify**: If the AI recognition has minor errors, click **"AI Re-check Grid"** or manually adjust the cells.
3.  **Adjust View**: Use the zoom controls (+/-) in the top-right of the grid for better visibility on large puzzles.
4.  **Solve**: Click **"Solve Puzzle"** to watch the algorithm find the solution in real-time.

## 🚀 Deployment to GitHub Pages

To host this solver on your own GitHub account:

1.  **Export to GitHub**: Click the **Settings** (gear icon) in AI Studio and select **Export to GitHub**.
2.  **Install Dependencies**: Run `npm install` in your local terminal.
3.  **Deploy**: Run `npm run deploy`. This will build the project and push it to a `gh-pages` branch.
4.  **Enable Pages**: In your GitHub repository settings, go to **Pages** and set the source to the `gh-pages` branch.

### 🔑 Note on API Keys
GitHub Pages is a static hosting service. To use the AI image recognition features on your hosted site:
-   The app will automatically prompt you for a **Gemini API Key** the first time you try to upload an image.
-   Your key will be stored securely in your browser's `localStorage` and will never be sent to any server other than Google's Gemini API.

---

*Developed with precision and logic.*
