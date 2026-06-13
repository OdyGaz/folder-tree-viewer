# Folder Structure Viewer

A minimal, modern Electron-based desktop application designed to visualize local directory structures as formatted text trees.
It allows you to customize the output using filters, limit the scanning depth, copy the tree to your clipboard, or export it as a high-quality PNG image.

## Features

- **Asynchronous Traversal**: Utilizes non-blocking directory scanning (`fs.promises`), keeping the UI responsive even when processing large directories.
- **Customizable Tree Options**:
  - **Ignore Common Folders**: Automatically filters out bulky folders like `node_modules`, `.git`, `dist`, etc.
  - **Folder-Only Mode**: Toggle to hide individual files and display only the directory structure.
  - **Depth Limit**: Set a maximum depth to restrict how deep the scanner traverses.
- **Clean Minimal Design**: Styled with a soft, professional slate-and-blue light theme that is easy on the eyes.
- **Copy to Clipboard**: Quickly copy the tree structure formatted with standard connector symbols (`├──`, `└──`).
- **PNG Export**: Save the entire generated tree as a high-resolution PNG image, preserving CSS styles.

## Preview of the Tree Structure

```text
my-project/
├── src/
│   ├── main.js
│   ├── preload.js
│   └── renderer.js
├── index.html
├── package.json
└── style.css
```

## Setup & Local Development

To run this application on your local machine, ensure you have [Node.js](https://nodejs.org/) installed, and then follow these steps:

1. Clone or download this repository.
2. Open your terminal in the project directory:

   ```bash
   cd folder-structure-viewer
   ```
   
4. Install the dependencies:

   ```bash
   npm install
   ```
   
6. Launch the application:

   ```bash
   npm start
   ```

## Built With

- [Electron](https://www.electronjs.org/) - Desktop application framework
- [html2canvas](https://html2canvas.hertzen.com/) - Used to capture the HTML structure and render it to a PNG image
- HTML5, CSS3, and modern JavaScript (ES6)
