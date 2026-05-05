# Compiler Design Visualizer

A full-stack Node.js web application for visualizing all major phases of a compiler.

## Features

### Frontend Improvements (Modular + Smart Editor)
- Modular frontend architecture (separate HTML, CSS, and JavaScript modules)
- Dedicated renderer modules for lexical, syntax, semantic, and ICG panels
- Ace Editor integration with language mode switching (C, Java, Python)
- Auto indentation and bracket behavior from language-specific editor modes
- Basic autocomplete and snippets enabled

### Phase 1 — Lexical Analyzer
- Token stream generation (keywords, identifiers, literals, operators, punctuation)
- Symbol table with type hints and occurrence tracking
- Lexical error detection (invalid characters)
- Token statistics dashboard

### Phase 2 — Syntax Analyzer
- Abstract Syntax Tree (AST) construction (interactive, expandable)
- Grammar rule validation
- Bracket/parenthesis balancing check
- Parse error reporting with line/column info

### Phase 3 — Semantic Analyzer
- Type checking and type inference
- Scope analysis with enter/exit log
- Undeclared variable/function detection
- Redeclaration error detection
- Type mismatch warnings
- Declared symbols table

### Phase 4 — Intermediate Code Generator
- Three Address Code (TAC) generation
- Quadruples representation
- Basic Block identification with successor mapping

## Languages Supported
- C
- Java
- Python

## Setup

```bash
npm install
npm start
```

Then open http://localhost:3000

## Project Structure

```
public/
	index.html
	styles/
		main.css
	js/
		app.js
		constants/
			samples.js
		editor/
			codeEditor.js
		renderers/
			lexical.js
			syntax.js
			semantic.js
			icg.js
		utils/
			dom.js
src/
	lexer.js
	parser.js
	semantic.js
	icg.js
```
