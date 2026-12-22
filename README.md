# TensorChess

A 3D chess board played on the four triangular planes of a tetrahedron.

This first version puts the board on screen. Piece rules come next.

## Board

- Regular tetrahedron with 4 faces
- Each face is subdivided into a triangular grid with 8 divisions per edge
- 64 cells per face, 256 cells total
- Drag to rotate, scroll to zoom, click a cell to select it

## Run

```bash
npm install
npm run dev
```

Then open the local Vite URL shown in the terminal.
